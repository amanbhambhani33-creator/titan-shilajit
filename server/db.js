import mysql from "mysql2/promise";
import "dotenv/config";

export const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  connectionLimit: 10,
  waitForConnections: true,
  queueLimit: 0,
  connectTimeout: 2500,
  charset: "utf8mb4",
});

const DB_CONN_ERROR_CODES = new Set([
  "ECONNREFUSED",
  "ETIMEDOUT",
  "ENOTFOUND",
  "ECONNRESET",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "PROTOCOL_CONNECTION_LOST",
]);

let lastDbUnreachableAt = 0;
const DB_UNREACHABLE_COOLDOWN_MS = 15_000;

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

export function markDbUnreachable() {
  lastDbUnreachableAt = Date.now();
}

export function markDbReachable() {
  lastDbUnreachableAt = 0;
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
    process.env.DB_HOST &&
      process.env.DB_USER &&
      process.env.DB_NAME &&
      process.env.DB_PASSWORD !== undefined
  );
}

export async function pingDb() {
  if (!isDbConfigured()) {
    return { ok: false, configured: false, reason: "Database environment variables are not configured." };
  }
  try {
    const conn = await db.getConnection();
    try {
      await conn.ping();
      markDbReachable();
      return { ok: true, configured: true };
    } finally {
      conn.release();
    }
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable();
    }
    return {
      ok: false,
      configured: true,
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
