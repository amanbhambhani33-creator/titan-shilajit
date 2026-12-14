import express from "express";
import crypto from "crypto";
import {
  db,
  isDbConfigured,
  isDbConnectionError,
  isDbInCooldown,
  markDbReachable,
  markDbUnreachable,
} from "../db.js";
import { requireAdmin, rateLimit } from "../middleware/auth.js";

const router = express.Router();

// Runtime memory fallback when Hostinger MariaDB is not connected locally
const memorySubscribers = new Map();
const memoryCampaigns = [];
let pushTablesEnsured = false;

async function ensurePushTables() {
  if (!isDbConfigured() || isDbInCooldown()) return false;
  if (pushTablesEnsured) return true;
  try {
    await db.execute(`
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
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await db.execute(`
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
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    markDbReachable();
    pushTablesEnsured = true;
    return true;
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable(err);
    }
    return false;
  }
}

function parseCookies(cookieHeader = "") {
  const result = {};
  for (const part of String(cookieHeader || "").split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

function sanitizeSafeTargetUrl(url) {
  const s = String(url || "/new-year-sale").trim();
  if (s.startsWith("/") && !s.startsWith("//")) return s.slice(0, 480);
  return "/new-year-sale";
}

function sanitizeSafeImageUrl(url) {
  const s = String(url || "").trim();
  if (!s) return "";
  if (s.startsWith("/") && !s.startsWith("//")) return s.slice(0, 480);
  try {
    const parsed = new URL(s);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString().slice(0, 480);
    }
  } catch {
    return "";
  }
  return "";
}

async function getPushStatsSummary() {
  if (isDbConfigured() && !isDbInCooldown() && (await ensurePushTables())) {
    try {
      const [subRows] = await db.execute(
        `SELECT COUNT(*) AS totalVisitors,
                SUM(CASE WHEN notification_permission = 'granted' THEN 1 ELSE 0 END) AS pushEnabled
         FROM push_subscribers
         WHERE cookie_consent = 1`
      );
      const [campRows] = await db.execute(
        `SELECT id, title, message, target_url AS targetUrl, product_id AS productId,
                image_url AS imageUrl, cta_label AS ctaLabel, recipient_count AS recipientCount,
                created_at AS createdAt
         FROM push_campaigns
         ORDER BY created_at DESC
         LIMIT 25`
      );
      markDbReachable();
      const s = Array.isArray(subRows) && subRows[0] ? subRows[0] : {};
      const campaigns = (Array.isArray(campRows) ? campRows : []).map((c) => ({
        ...c,
        recipientCount: Number(c.recipientCount || 0),
        createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : String(c.createdAt),
      }));
      return {
        stats: {
          totalCookieVisitors: Number(s.totalVisitors || 0),
          browserPushEnabled: Number(s.pushEnabled || 0),
          totalCampaigns: campaigns.length,
        },
        campaigns,
      };
    } catch (err) {
      if (isDbConnectionError(err)) {
        markDbUnreachable(err);
      }
    }
  }

  const allSubs = Array.from(memorySubscribers.values()).filter((s) => s.cookieConsent);
  const pushEnabled = allSubs.filter((s) => s.notificationPermission === "granted").length;
  return {
    stats: {
      totalCookieVisitors: allSubs.length,
      browserPushEnabled: pushEnabled,
      totalCampaigns: memoryCampaigns.length,
    },
    campaigns: memoryCampaigns.slice(0, 25),
  };
}

// POST /api/push/subscribe -> Capture visitor cookie consent & browser notification status
router.post(
  "/subscribe",
  rateLimit({ windowMs: 60_000, max: 40, keyPrefix: "push_sub" }),
  async (req, res) => {
    const cookies = parseCookies(req.headers.cookie || "");
    const rawVisitorId = String(
      req.body?.visitorId || cookies.titan_visitor_id || ""
    )
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .slice(0, 64);

    const visitorId = rawVisitorId || `tv_${crypto.randomUUID()}`;
    const cookieConsent = req.body?.cookieConsent === false ? false : true;
    const rawPerm = String(req.body?.notificationPermission || "default").toLowerCase();
    const notificationPermission = ["granted", "denied", "default"].includes(rawPerm)
      ? rawPerm
      : "default";
    const landingPath = sanitizeSafeTargetUrl(req.body?.landingPath || "/new-year-sale");
    const userAgent = String(req.headers["user-agent"] || "").slice(0, 480);
    const subObj =
      req.body?.subscription && typeof req.body.subscription === "object"
        ? req.body.subscription
        : null;
    const endpoint = subObj?.endpoint ? String(subObj.endpoint).slice(0, 500) : "";

    const isHttps =
      req.secure ||
      String(req.headers["x-forwarded-proto"] || "")
        .toLowerCase()
        .includes("https");

    const cookieOpts = {
      maxAge: 365 * 24 * 60 * 60 * 1000,
      path: "/",
      httpOnly: false,
      sameSite: isHttps ? "none" : "lax",
      secure: isHttps,
    };

    res.cookie("titan_visitor_id", visitorId, cookieOpts);
    res.cookie("titan_cookie_consent", cookieConsent ? "accepted" : "declined", cookieOpts);

    const subId = `sub-${visitorId}`.slice(0, 120);

    memorySubscribers.set(visitorId, {
      id: subId,
      visitorCookieId: visitorId,
      cookieConsent,
      notificationPermission,
      endpoint,
      landingPath,
      userAgent,
      updatedAt: new Date().toISOString(),
    });

    if (isDbConfigured() && !isDbInCooldown() && (await ensurePushTables())) {
      try {
        await db.execute(
          `INSERT INTO push_subscribers (
            id, visitor_cookie_id, cookie_consent, notification_permission, endpoint, subscription_json, user_agent, landing_path
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          ON DUPLICATE KEY UPDATE
            cookie_consent = VALUES(cookie_consent),
            notification_permission = VALUES(notification_permission),
            endpoint = VALUES(endpoint),
            subscription_json = VALUES(subscription_json),
            user_agent = VALUES(user_agent),
            landing_path = VALUES(landing_path)`,
          [
            subId,
            visitorId,
            cookieConsent ? 1 : 0,
            notificationPermission,
            endpoint,
            subObj ? JSON.stringify(subObj) : "",
            userAgent,
            landingPath,
          ]
        );
        markDbReachable();
      } catch (err) {
        if (isDbConnectionError(err)) markDbUnreachable(err);
      }
    }

    return res.json({
      success: true,
      visitorId,
      cookieConsent,
      notificationPermission,
    });
  }
);

// GET /api/push/latest -> Public latest festive push campaign for storefront visitors
router.get(
  "/latest",
  rateLimit({ windowMs: 60_000, max: 120, keyPrefix: "push_latest" }),
  async (_req, res) => {
    if (isDbConfigured() && !isDbInCooldown() && (await ensurePushTables())) {
      try {
        const [rows] = await db.execute(
          `SELECT id, title, message, target_url AS targetUrl, product_id AS productId,
                  image_url AS imageUrl, cta_label AS ctaLabel, recipient_count AS recipientCount,
                  created_at AS createdAt
           FROM push_campaigns
           ORDER BY created_at DESC
           LIMIT 1`
        );
        markDbReachable();
        if (Array.isArray(rows) && rows[0]) {
          const c = rows[0];
          return res.json({
            success: true,
            campaign: {
              ...c,
              recipientCount: Number(c.recipientCount || 0),
              createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : String(c.createdAt),
            },
          });
        }
        return res.json({ success: true, campaign: null });
      } catch (err) {
        if (isDbConnectionError(err)) markDbUnreachable(err);
      }
    }

    return res.json({
      success: true,
      campaign: memoryCampaigns[0] || null,
    });
  }
);

// GET /api/push/stats -> Admin subscriber analytics & sent campaigns
router.get("/stats", requireAdmin(), async (_req, res) => {
  const summary = await getPushStatsSummary();
  return res.json({
    success: true,
    ...summary,
  });
});

// POST /api/push/send -> Admin broadcast push notification to website visitors
router.post("/send", requireAdmin("canEditContent"), async (req, res) => {
  const title = String(req.body?.title || "").trim().slice(0, 160);
  const message = String(req.body?.message || "").trim().slice(0, 500);
  if (!title || !message) {
    return res.status(400).json({
      success: false,
      error: "Notification title and message are required.",
    });
  }

  const targetUrl = sanitizeSafeTargetUrl(req.body?.targetUrl || "/new-year-sale");
  const productId = String(req.body?.productId || "").trim().slice(0, 120);
  const imageUrl = sanitizeSafeImageUrl(req.body?.imageUrl || "");
  const ctaLabel = String(req.body?.ctaLabel || "Shop New Year Sale").trim().slice(0, 80);

  const summaryBefore = await getPushStatsSummary();
  const recipientCount = Math.max(0, Number(summaryBefore.stats.totalCookieVisitors || 0));

  const campaign = {
    id: `push-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
    title,
    message,
    targetUrl,
    productId,
    imageUrl,
    ctaLabel,
    recipientCount,
    createdAt: new Date().toISOString(),
  };

  memoryCampaigns.unshift(campaign);
  if (memoryCampaigns.length > 50) memoryCampaigns.length = 50;

  if (isDbConfigured() && !isDbInCooldown() && (await ensurePushTables())) {
    try {
      await db.execute(
        `INSERT INTO push_campaigns (
          id, title, message, target_url, product_id, image_url, cta_label, sent_by, recipient_count
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          campaign.id,
          campaign.title,
          campaign.message,
          campaign.targetUrl,
          campaign.productId,
          campaign.imageUrl,
          campaign.ctaLabel,
          req.adminAuth?.user?.email || "admin",
          campaign.recipientCount,
        ]
      );
      markDbReachable();
    } catch (err) {
      if (isDbConnectionError(err)) markDbUnreachable(err);
    }
  }

  const summaryAfter = await getPushStatsSummary();
  return res.json({
    success: true,
    campaign,
    ...summaryAfter,
  });
});

export default router;
