import crypto from "crypto";
import path from "path";
import net from "net";
import dns from "dns/promises";
import { db, isDbConfigured } from "../db.js";

export const SESSION_COOKIE_NAME = "titan_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const SESSION_SIGNING_SECRET =
  process.env.SESSION_SECRET ||
  crypto
    .createHash("sha256")
    .update(
      `titan-session:${process.env.API_KEY || ""}:${process.env.DB_PASSWORD || ""}:${process.env.DB_NAME || "titan"}`
    )
    .digest("hex");

export const ROOT_ADMIN_EMAIL = String(process.env.ADMIN_EMAIL || "amanbhambhani33@gmail.com")
  .trim()
  .toLowerCase();

export const DEFAULT_ROLE_PERMISSIONS = {
  super_admin: {
    canEditProducts: true,
    canEditBanners: true,
    canEditContent: true,
    canManageUsers: true,
    canSyncCloud: true,
    canExportData: true,
  },
  store_manager: {
    canEditProducts: true,
    canEditBanners: true,
    canEditContent: true,
    canManageUsers: false,
    canSyncCloud: true,
    canExportData: true,
  },
  content_editor: {
    canEditProducts: false,
    canEditBanners: true,
    canEditContent: true,
    canManageUsers: false,
    canSyncCloud: false,
    canExportData: false,
  },
  inventory_associate: {
    canEditProducts: true,
    canEditBanners: false,
    canEditContent: false,
    canManageUsers: false,
    canSyncCloud: false,
    canExportData: false,
  },
  viewer: {
    canEditProducts: false,
    canEditBanners: false,
    canEditContent: false,
    canManageUsers: false,
    canSyncCloud: false,
    canExportData: false,
  },
};

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!password || !storedHash || typeof storedHash !== "string") return false;
  if (!storedHash.startsWith("scrypt$")) return false;
  const parts = storedHash.split("$");
  if (parts.length !== 3) return false;
  const [, salt, originalHex] = parts;
  try {
    const derived = crypto.scryptSync(String(password), salt, 64);
    const original = Buffer.from(originalHex, "hex");
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

export function hashSessionToken(rawToken) {
  return crypto
    .createHmac("sha256", SESSION_SIGNING_SECRET)
    .update(String(rawToken))
    .digest("hex");
}

export function generateSessionToken() {
  return crypto.randomBytes(32).toString("hex");
}

export function timingSafeEqualStr(a, b) {
  if (!a || !b) return false;
  const bufA = Buffer.from(String(a), "utf8");
  const bufB = Buffer.from(String(b), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function parseCookies(req) {
  const header = req.headers.cookie || "";
  const map = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    if (key) map[key] = val;
  }
  return map;
}

function isHttpsRequest(req) {
  if (!req) return true;
  if (req.secure) return true;
  const proto = String(req.headers?.["x-forwarded-proto"] || "").split(",")[0].trim().toLowerCase();
  if (proto === "https") return true;
  if (proto === "http") return false;
  const host = String(req.headers?.host || "").toLowerCase();
  if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) return false;
  return process.env.NODE_ENV === "production";
}

export function setSessionCookie(res, token, req = null) {
  const isHttps = isHttpsRequest(req);
  const opts = {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? "none" : "lax",
    maxAge: SESSION_TTL_MS,
    path: "/",
  };
  if (isHttps) opts.partitioned = true;
  res.cookie(SESSION_COOKIE_NAME, token, opts);
}

export function clearSessionCookie(res, req = null) {
  const isHttps = isHttpsRequest(req);
  const opts = {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? "none" : "lax",
    maxAge: 0,
    path: "/",
  };
  if (isHttps) opts.partitioned = true;
  res.cookie(SESSION_COOKIE_NAME, "", opts);
}

export function blockSensitivePathsMiddleware(req, res, next) {
  const isProd = process.env.NODE_ENV === "production";
  const reqPath = String(req.path || "").toLowerCase();
  if (
    !isProd &&
    reqPath === "/firebase-applet-config.json" &&
    Object.prototype.hasOwnProperty.call(req.query || {}, "import")
  ) {
    return next();
  }
  const segments = reqPath.split("/").filter(Boolean);
  const isViteDevCache =
    !isProd && reqPath.startsWith("/node_modules/.vite/");
  const hasDotfileSegment =
    !isViteDevCache &&
    segments.some((seg) => seg.startsWith(".") && seg !== ".well-known");
  const blockedPrefixes = isProd
    ? ["/server/", "/database/", "/node_modules/", "/src/"]
    : ["/server/", "/database/"];
  const blockedExact = new Set([
    "/package.json",
    "/package-lock.json",
    "/bun.lock",
    "/firebase-applet-config.json",
    "/firebase-blueprint.json",
    "/firestore.rules",
    "/metadata.json",
    "/tsconfig.json",
    "/vite.config.ts",
    "/server.js",
    "/server.ts",
    "/walkthrough.md",
    "/security_fix_report.md",
    "/hostinger_deployment.md",
  ]);

  if (
    hasDotfileSegment ||
    blockedPrefixes.some((p) => reqPath.startsWith(p)) ||
    blockedExact.has(reqPath)
  ) {
    return res.status(404).json({ success: false, error: "Not found." });
  }
  return next();
}

export function buildProductionLoggerMiddleware() {
  return (req, res, next) => {
    if (process.env.NODE_ENV === "test" || process.env.DISABLE_REQUEST_LOGS === "true") {
      return next();
    }
    const start = Date.now();
    res.on("finish", () => {
      const durationMs = Date.now() - start;
      const ip = String(
        req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown"
      )
        .split(",")[0]
        .trim();
      const safePath = String(req.path || "/");
      if (process.env.NODE_ENV === "production") {
        console.log(
          JSON.stringify({
            ts: new Date().toISOString(),
            method: req.method,
            path: safePath,
            status: res.statusCode,
            durationMs,
            ip,
          })
        );
      }
    });
    return next();
  };
}

export function buildCorsMiddleware() {
  const configured = (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  configured.push("https://srtwellbeing.com", "https://www.srtwellbeing.com");
  if (process.env.APP_URL) {
    try {
      configured.push(new URL(process.env.APP_URL).origin);
    } catch {
      // ignore invalid APP_URL
    }
  }

  const normalizeHostname = (h) => String(h || "").toLowerCase().replace(/^www\./, "");

  return (req, res, next) => {
    const origin = req.headers.origin;
    const host = String(req.headers["x-forwarded-host"] || req.headers.host || "")
      .split(",")[0]
      .trim();
    let isAllowed = false;

    if (origin) {
      try {
        const originUrl = new URL(origin);
        const hostOnly = host.split(":")[0];
        if (
          configured.includes(originUrl.origin) ||
          normalizeHostname(originUrl.hostname) === "srtwellbeing.com" ||
          originUrl.hostname.toLowerCase().endsWith(".srtwellbeing.com")
        ) {
          isAllowed = true;
        } else if (
          host &&
          (originUrl.host === host ||
            (hostOnly && normalizeHostname(originUrl.hostname) === normalizeHostname(hostOnly)))
        ) {
          isAllowed = true;
        } else if (
          process.env.NODE_ENV !== "production" &&
          ["localhost", "127.0.0.1"].includes(originUrl.hostname)
        ) {
          isAllowed = true;
        }
      } catch {
        isAllowed = false;
      }
    }

    if (isAllowed && origin) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
      res.setHeader(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization, X-API-Key, X-Requested-With"
      );
    }

    if (req.method === "OPTIONS") {
      if (origin && !isAllowed) {
        return res.status(403).json({ success: false, error: "CORS origin denied" });
      }
      return res.sendStatus(204);
    }

    if (origin && !isAllowed && String(req.path || "").startsWith("/api")) {
      return res.status(403).json({ success: false, error: "CORS origin denied" });
    }

    return next();
  };
}

// Simple fixed-window in-memory rate limiter for auth & checkout endpoints
const rateBuckets = new Map();
export function rateLimit({ windowMs = 60_000, max = 30, keyPrefix = "rl" } = {}) {
  return (req, res, next) => {
    const rawIp =
      req.ip ||
      String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown")
        .split(",")[0]
        .trim();
    const ip = String(rawIp || "unknown").trim();
    const key = `${keyPrefix}:${ip}`;
    const now = Date.now();
    let entry = rateBuckets.get(key);
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      rateBuckets.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      return res.status(429).json({
        success: false,
        error: "Too many requests. Please wait a moment and try again.",
      });
    }
    if (rateBuckets.size > 5000) {
      for (const [k, v] of rateBuckets.entries()) {
        if (now > v.resetAt) rateBuckets.delete(k);
      }
    }
    return next();
  };
}

export function createEnvRootSessionToken() {
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const expMs = expiresAt.getTime();
  const payload = `envroot:${ROOT_ADMIN_EMAIL}:${expMs}`;
  const sigHex = crypto
    .createHmac("sha256", SESSION_SIGNING_SECRET)
    .update(payload)
    .digest("hex");
  return {
    token: `envroot.${expMs}.${sigHex}`,
    expiresAt,
  };
}

export function verifyEnvRootSessionToken(rawToken) {
  if (!rawToken || typeof rawToken !== "string" || !rawToken.startsWith("envroot.")) {
    return false;
  }
  const hasBootstrap = Boolean(String(process.env.ADMIN_BOOTSTRAP_PASSWORD || "").trim());
  if (!hasBootstrap) return false;
  const parts = rawToken.split(".");
  if (parts.length !== 3) return false;
  const expMs = Number(parts[1]);
  const sigHex = parts[2];
  if (!Number.isFinite(expMs) || expMs <= Date.now() || !sigHex) return false;
  const payload = `envroot:${ROOT_ADMIN_EMAIL}:${expMs}`;
  const expectedSigHex = crypto
    .createHmac("sha256", SESSION_SIGNING_SECRET)
    .update(payload)
    .digest("hex");
  return timingSafeEqualStr(sigHex, expectedSigHex);
}

export async function createAdminSession(adminUserId, req) {
  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const id = `sess-${crypto.randomUUID()}`;
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").slice(0, 64);
  const ua = String(req.headers["user-agent"] || "").slice(0, 500);

  await db.execute(
    `INSERT INTO admin_sessions (id, admin_user_id, token_hash, ip_address, user_agent, expires_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, adminUserId, tokenHash, ip, ua, expiresAt]
  );

  return { token: rawToken, expiresAt };
}

export async function resolveAdminAuth(req) {
  // 1. Check server-to-server X-API-Key header
  const apiKeyHeader = req.headers["x-api-key"];
  const serverApiKey = process.env.API_KEY;
  if (
    typeof apiKeyHeader === "string" &&
    serverApiKey &&
    serverApiKey.trim().length >= 8 &&
    timingSafeEqualStr(apiKeyHeader.trim(), serverApiKey.trim())
  ) {
    return {
      authenticated: true,
      via: "api_key",
      user: {
        id: "system-api-key",
        email: ROOT_ADMIN_EMAIL,
        name: "Hostinger API Key",
        role: "super_admin",
        isPermanent: true,
        permissions: DEFAULT_ROLE_PERMISSIONS.super_admin,
      },
    };
  }

  // 2. Check Authorization: Bearer <token> or HttpOnly cookie
  const authHeader = String(req.headers.authorization || "");
  let rawToken = "";
  let fromCookie = false;
  if (authHeader.startsWith("Bearer ")) {
    rawToken = authHeader.slice(7).trim();
  } else {
    const cookies = parseCookies(req);
    if (cookies[SESSION_COOKIE_NAME]) {
      rawToken = cookies[SESSION_COOKIE_NAME];
      fromCookie = true;
    }
  }

  if (!rawToken) {
    return { authenticated: false };
  }

  // CSRF check for cookie-authenticated mutations
  if (
    fromCookie &&
    ["POST", "PUT", "PATCH", "DELETE"].includes(req.method.toUpperCase())
  ) {
    const hasCustomHeader = req.headers["x-requested-with"] === "XMLHttpRequest";
    const origin = req.headers.origin;
    const host = String(req.headers["x-forwarded-host"] || req.headers.host || "")
      .split(",")[0]
      .trim();
    let sameOrigin = false;
    if (origin && host) {
      try {
        sameOrigin = new URL(origin).host === host;
      } catch {
        sameOrigin = false;
      }
    }
    if (!hasCustomHeader && !sameOrigin) {
      return { authenticated: false, csrfRejected: true };
    }
  }

  // Stateless HMAC-signed root session (used when MariaDB is unreachable in preview/maintenance)
  if (rawToken.startsWith("envroot.")) {
    if (!verifyEnvRootSessionToken(rawToken)) {
      return { authenticated: false };
    }
    return {
      authenticated: true,
      via: fromCookie ? "cookie_env_root" : "bearer_env_root",
      user: {
        id: "admin-root-titan",
        email: ROOT_ADMIN_EMAIL,
        name: "Titan Super Admin",
        role: "super_admin",
        isPermanent: true,
        permissions: DEFAULT_ROLE_PERMISSIONS.super_admin,
      },
    };
  }

  if (!isDbConfigured()) {
    return { authenticated: false };
  }

  try {
    const tokenHash = hashSessionToken(rawToken);
    const [rows] = await db.execute(
      `SELECT s.id AS session_id, s.expires_at, u.id, u.email, u.name, u.role, u.is_permanent, u.status, u.permissions_json
       FROM admin_sessions s
       INNER JOIN admin_users u ON u.id = s.admin_user_id
       WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > NOW()
       LIMIT 1`,
      [tokenHash]
    );
    if (!Array.isArray(rows) || rows.length === 0) {
      return { authenticated: false };
    }
    const row = rows[0];
    if (row.status !== "active") {
      return { authenticated: false };
    }
    let permissions = DEFAULT_ROLE_PERMISSIONS[row.role] || DEFAULT_ROLE_PERMISSIONS.viewer;
    try {
      if (row.permissions_json) permissions = JSON.parse(row.permissions_json);
    } catch {
      // fallback to role default
    }
    return {
      authenticated: true,
      via: fromCookie ? "cookie" : "bearer",
      sessionId: row.session_id,
      user: {
        id: row.id,
        email: row.email,
        name: row.name,
        role: row.role,
        isPermanent: Boolean(row.is_permanent),
        permissions,
      },
    };
  } catch {
    return { authenticated: false };
  }
}

export function requireAdmin(permissionKey = null) {
  return async (req, res, next) => {
    const auth = await resolveAdminAuth(req);
    if (!auth.authenticated || !auth.user) {
      return res.status(401).json({
        success: false,
        error: "Admin authentication required.",
      });
    }
    if (
      permissionKey &&
      auth.user.role !== "super_admin" &&
      !auth.user.permissions?.[permissionKey]
    ) {
      return res.status(403).json({
        success: false,
        error: "Insufficient permissions for this operation.",
      });
    }
    req.adminAuth = auth;
    return next();
  };
}

/**
 * Confinement helper for safe file writes inside uploads root
 */
export function resolveSafeUploadPath(uploadsRoot, relativeOrSubPath) {
  const root = path.resolve(uploadsRoot);
  const cleaned = String(relativeOrSubPath || "")
    .replace(/^\/+/, "")
    .replace(/\0/g, "");
  const resolved = path.resolve(root, cleaned);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    throw new Error("Invalid file path outside upload directory.");
  }
  return resolved;
}

/**
 * Checks whether an IP address (v4 or v6) is loopback, link-local, or private.
 */
export function isPrivateOrLoopbackIp(ip) {
  if (!ip) return true;
  const clean = String(ip).trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (clean === "::1" || clean === "::") return true;
  // Handle IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1)
  const ipv4Candidate = clean.startsWith("::ffff:") ? clean.slice(7) : clean;
  if (net.isIPv4(ipv4Candidate)) {
    const parts = ipv4Candidate.split(".").map(Number);
    if (
      parts[0] === 0 ||
      parts[0] === 10 ||
      parts[0] === 127 ||
      (parts[0] === 169 && parts[1] === 254) ||
      (parts[0] === 192 && parts[1] === 168) ||
      (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
      (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127)
    ) {
      return true;
    }
    return false;
  }
  if (net.isIPv6(clean)) {
    if (
      clean.startsWith("fc") ||
      clean.startsWith("fd") ||
      clean.startsWith("fe80") ||
      clean === "::1"
    ) {
      return true;
    }
    return false;
  }
  return true;
}

/**
 * SSRF validation for admin-provided / proxied image URLs
 */
export function validateSafeImageUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl));
  } catch {
    throw new Error("Invalid URL format.");
  }
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Only HTTP/HTTPS image URLs are allowed.");
  }
  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname === "0.0.0.0" ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".localhost")
  ) {
    throw new Error("Internal or loopback hosts are blocked.");
  }
  if (net.isIP(hostname) && isPrivateOrLoopbackIp(hostname)) {
    throw new Error("Private network IP addresses are blocked.");
  }
  return parsed.toString();
}

/**
 * DNS-resolving SSRF guard + safe manual redirect follower (max 5 hops).
 */
export async function fetchWithSsrfGuard(rawUrl, options = {}) {
  let currentUrl = validateSafeImageUrl(rawUrl);
  const maxRedirects = 5;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const parsed = new URL(currentUrl);
    if (!net.isIP(parsed.hostname)) {
      const records = await dns.lookup(parsed.hostname, { all: true });
      if (!Array.isArray(records) || records.length === 0) {
        throw new Error("Could not resolve image hostname.");
      }
      for (const rec of records) {
        if (isPrivateOrLoopbackIp(rec.address)) {
          throw new Error("Private or loopback destination IP is blocked.");
        }
      }
    }

    const response = await fetch(currentUrl, {
      ...options,
      redirect: "manual",
    });

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const loc = response.headers.get("location");
      if (!loc || hop === maxRedirects) {
        throw new Error("Too many or invalid redirects while fetching image.");
      }
      currentUrl = validateSafeImageUrl(new URL(loc, currentUrl).toString());
      continue;
    }

    return response;
  }

  throw new Error("Failed to fetch remote image safely.");
}
