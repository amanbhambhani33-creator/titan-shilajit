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

      if (
        Array.isArray(tables) &&
        tables.length > 0 &&
        Array.isArray(prodTables) &&
        prodTables.length > 0
      ) {
        schemaConfirmedReady = true;
        return true;
      }

      const schemaPath = path.resolve(process.cwd(), "database", "schema.sql");
      if (!fs.existsSync(schemaPath)) {
        return false;
      }
      const sql = fs.readFileSync(schemaPath, "utf8");
      const statements = splitSqlStatements(sql);
      const conn = await db.getConnection();
      try {
        for (const stmt of statements) {
          await conn.query(stmt);
        }
        schemaConfirmedReady = true;
        console.log("[MariaDB] Schema & master data verified/initialized automatically.");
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
