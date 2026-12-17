import mysql from "mysql2/promise";
import fs from "fs";
import path from "path";
import "dotenv/config";

export const db = mysql.createPool({
  host: (process.env.DB_HOST || "127.0.0.1").trim(),
  port: Number(process.env.DB_PORT || 3306),
  socketPath: process.env.DB_SOCKET_PATH ? process.env.DB_SOCKET_PATH.trim() : undefined,
  user: process.env.DB_USER ? process.env.DB_USER.trim() : undefined,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME ? process.env.DB_NAME.trim() : undefined,
  connectionLimit: 10,
  waitForConnections: true,
  queueLimit: 0,
  connectTimeout: 4000,
  charset: "utf8mb4_unicode_ci",
});

const DB_CONN_ERROR_CODES = new Set([
  "ECONNREFUSED",
  "ETIMEDOUT",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ECONNRESET",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "PROTOCOL_CONNECTION_LOST",
]);

let lastDbUnreachableAt = 0;
const DB_UNREACHABLE_COOLDOWN_MS = 15_000;
let schemaEnsurePromise = null;
let schemaConfirmedReady = false;
let lastDbErrorCode = null;

export function getLastDbErrorCode() {
  return lastDbErrorCode;
}

export function getDbMissingEnvVars() {
  const missing = [];
  if (!String(process.env.DB_NAME || "").trim()) missing.push("DB_NAME");
  if (!String(process.env.DB_USER || "").trim()) missing.push("DB_USER");
  if (process.env.DB_PASSWORD === undefined) missing.push("DB_PASSWORD");
  return missing;
}

export function isDbConnectionError(err) {
  if (!err) return false;
  const code = String(err.code || err.errno || "");
  if (DB_CONN_ERROR_CODES.has(code)) return true;
  const msg = String(err.message || "");
  return (
    msg.includes("ECONNREFUSED") ||
    msg.includes("ETIMEDOUT") ||
    msg.includes("ENOTFOUND") ||
    msg.includes("PROTOCOL_CONNECTION_LOST")
  );
}

export function markDbUnreachable(err = null) {
  lastDbUnreachableAt = Date.now();
  if (err?.code) lastDbErrorCode = String(err.code);
}

export function markDbReachable() {
  lastDbUnreachableAt = 0;
  lastDbErrorCode = null;
}

export function isDbInCooldown() {
  if (!lastDbUnreachableAt) return false;
  if (Date.now() - lastDbUnreachableAt > DB_UNREACHABLE_COOLDOWN_MS) {
    lastDbUnreachableAt = 0;
    return false;
  }
  return true;
}

export function isDbConfigured() {
  return Boolean(
    String(process.env.DB_USER || "").trim() &&
      String(process.env.DB_NAME || "").trim() &&
      process.env.DB_PASSWORD !== undefined
  );
}

/**
 * Splits SQL script into individual statements while respecting single-quoted literals & -- comments.
 */
function splitSqlStatements(sql) {
  const statements = [];
  let current = "";
  let inSingleQuote = false;
  let inLineComment = false;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    const next = sql[i + 1];

    if (inLineComment) {
      if (ch === "\n") inLineComment = false;
      continue;
    }

    if (!inSingleQuote && ch === "-" && next === "-") {
      inLineComment = true;
      i++;
      continue;
    }

    if (ch === "'" && sql[i - 1] !== "\\") {
      if (inSingleQuote && next === "'") {
        current += "''";
        i++;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      current += ch;
      continue;
    }

    if (!inSingleQuote && ch === ";") {
      const trimmed = current.trim();
      if (trimmed) statements.push(trimmed);
      current = "";
      continue;
    }

    current += ch;
  }

  const tail = current.trim();
  if (tail) statements.push(tail);
  return statements;
}

/**
 * Idempotently ensures core MariaDB schema tables & master product seed exist.
 * Prevents fresh Hostinger deployments from failing if schema.sql wasn't manually imported in phpMyAdmin.
 */
export async function ensureDatabaseSchema() {
  if (!isDbConfigured() || isDbInCooldown()) return false;
  if (schemaConfirmedReady) return true;
  if (schemaEnsurePromise) return schemaEnsurePromise;

  schemaEnsurePromise = (async () => {
    try {
      const [tables] = await db.execute("SHOW TABLES LIKE 'admin_users'");
      const [prodTables] = await db.execute("SHOW TABLES LIKE 'products'");
      markDbReachable();

      const conn = await db.getConnection();
      try {
        if (
          !Array.isArray(tables) ||
          tables.length === 0 ||
          !Array.isArray(prodTables) ||
          prodTables.length === 0
        ) {
          const schemaPath = path.resolve(process.cwd(), "database", "schema.sql");
          if (!fs.existsSync(schemaPath)) {
            return false;
          }
          const sql = fs.readFileSync(schemaPath, "utf8");
          const statements = splitSqlStatements(sql);
          for (const stmt of statements) {
            await conn.query(stmt);
          }
          console.log("[MariaDB] Schema & master data initialized automatically.");
        }

        // Always idempotently verify incremental tables & columns on pre-existing Hostinger DBs
        await conn.query(`
          CREATE TABLE IF NOT EXISTS uploaded_media (
            relative_path VARCHAR(512) NOT NULL PRIMARY KEY,
            mime_type VARCHAR(100) NOT NULL,
            size_bytes INT UNSIGNED NOT NULL,
            sha256 CHAR(64) NOT NULL,
            data_blob LONGBLOB NOT NULL,
            uploaded_by VARCHAR(191) DEFAULT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_uploaded_media_updated (updated_at)
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);

        await conn.query(`
          CREATE TABLE IF NOT EXISTS push_subscribers (
            id VARCHAR(120) NOT NULL PRIMARY KEY,
            visitor_cookie_id VARCHAR(120) NOT NULL UNIQUE,
            cookie_consent TINYINT(1) NOT NULL DEFAULT 1,
            notification_permission VARCHAR(32) NOT NULL DEFAULT 'default',
            endpoint VARCHAR(512) DEFAULT '',
            subscription_json LONGTEXT,
            user_agent VARCHAR(500) DEFAULT '',
            landing_path VARCHAR(255) DEFAULT '/',
            last_seen_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_push_sub_perm (notification_permission),
            INDEX idx_push_sub_seen (last_seen_at)
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);

        await conn.query(`
          CREATE TABLE IF NOT EXISTS push_campaigns (
            id VARCHAR(120) NOT NULL PRIMARY KEY,
            title VARCHAR(200) NOT NULL,
            message TEXT NOT NULL,
            target_url VARCHAR(500) NOT NULL DEFAULT '/new-year-sale',
            product_id VARCHAR(120) DEFAULT '',
            image_url VARCHAR(500) DEFAULT '',
            cta_label VARCHAR(80) DEFAULT 'Shop New Year Sale',
            sent_by VARCHAR(191) DEFAULT 'admin',
            recipient_count INT NOT NULL DEFAULT 0,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_push_camp_created (created_at)
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);

        const [cols] = await conn.query("SHOW COLUMNS FROM products");
        const existingCols = new Set(
          (Array.isArray(cols) ? cols : []).map((c) => String(c.Field || "").toLowerCase())
        );
        const requiredProductColumns = [
          ["badge_tag", "VARCHAR(64) DEFAULT ''"],
          ["origin", "VARCHAR(255) DEFAULT ''"],
          ["elevation", "VARCHAR(120) DEFAULT ''"],
          ["fulvic_acid_content", "VARCHAR(255) DEFAULT ''"],
          ["return_policy", "TEXT"],
          ["safety_notes", "TEXT"],
          ["ingredients_json", "LONGTEXT"],
          ["benefits_json", "LONGTEXT"],
          ["usage_json", "LONGTEXT"],
          ["quality_notes_json", "LONGTEXT"],
          ["homepage_images_json", "LONGTEXT"],
        ];
        for (const [colName, colDef] of requiredProductColumns) {
          if (!existingCols.has(colName)) {
            await conn.query(`ALTER TABLE products ADD COLUMN ${colName} ${colDef}`);
          }
        }

        schemaConfirmedReady = true;
        return true;
      } finally {
        conn.release();
      }
    } catch (err) {
      if (err?.code) lastDbErrorCode = String(err.code);
      if (isDbConnectionError(err)) {
        markDbUnreachable(err);
      } else {
        console.warn("[MariaDB] ensureDatabaseSchema notice:", err?.message || err);
      }
      return false;
    } finally {
      schemaEnsurePromise = null;
    }
  })();

  return schemaEnsurePromise;
}

export async function pingDb() {
  if (!isDbConfigured()) {
    return {
      ok: false,
      configured: false,
      missingVars: getDbMissingEnvVars(),
      errorCode: "ENV_NOT_CONFIGURED",
      reason: "Database environment variables are not configured.",
    };
  }
  try {
    const conn = await db.getConnection();
    try {
      await conn.ping();
      markDbReachable();
    } finally {
      conn.release();
    }
    await ensureDatabaseSchema();
    return { ok: true, configured: true, schemaReady: schemaConfirmedReady };
  } catch (err) {
    if (err?.code) lastDbErrorCode = String(err.code);
    if (isDbConnectionError(err)) {
      markDbUnreachable(err);
    }
    return {
      ok: false,
      configured: true,
      errorCode: err?.code ? String(err.code) : "DB_ERROR",
      reason: err instanceof Error ? err.message : "Unable to reach MariaDB/MySQL server.",
    };
  }
}

export async function withTransaction(fn) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    markDbReachable();
    return result;
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable();
    }
    try {
      await conn.rollback();
    } catch {
      // ignore rollback failure
    }
    throw err;
  } finally {
    conn.release();
  }
}
