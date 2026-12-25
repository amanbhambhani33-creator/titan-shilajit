import express from "express";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import Razorpay from "razorpay";
import { GoogleGenAI, Type } from "@google/genai";
import {
  db,
  isDbConfigured,
  pingDb,
  ensureDatabaseSchema,
  withTransaction,
  isDbConnectionError,
  isDbInCooldown,
  markDbUnreachable,
  markDbReachable,
} from "../db.js";
import {
  requireAdmin,
  resolveAdminAuth,
  rateLimit,
  resolveSafeUploadPath,
  fetchWithSsrfGuard,
} from "../middleware/auth.js";
import { MASTER_STORE_SETTINGS } from "../masterData.js";
import { VERIFIED_COA_RECORDS } from "../data/coaRecords.js";
import {
  fetchAllProductsFromDb,
  upsertSingleProductTx,
  resolveCanonicalProductIdAlias,
} from "./products.js";
import {
  sanitizeSingleProductForStore,
  sanitizeSaleConfigForStore,
  getRuntimeContentBundle,
  saveRuntimeContentBundle,
  getRuntimeProducts,
  saveRuntimeProducts,
  deleteRuntimeProduct,
  saveRuntimeReviews,
  getRuntimeStoreOffers,
  saveRuntimeStoreOffers,
  getRuntimeSale,
  saveRuntimeSale,
  stripImageUrlQuery,
  scrubImageUrlFromCmsObject,
  scrubImageUrlFromProduct,
  purgeImageUrlFromRuntimeStore,
} from "../runtimeStore.js";
import {
  computeOrderPricing,
  countCustomerActiveOrders,
  fetchFormattedOrders,
  verifyRazorpaySignature,
} from "./orders.js";
import { migrateFirestoreToMariaDb } from "../migrate-firestore.js";
import {
  DELHIVERY_CONFIG,
  updateDelhiveryRuntimeConfig,
  checkDelhiveryPincodeServiceability,
  createDelhiveryShipment,
  testDelhiveryToken,
  registerDelhiveryWarehouse,
} from "../services/delhivery.js";

const router = express.Router();

let cachedSharpMod = undefined;
async function getSharp() {
  if (cachedSharpMod !== undefined) return cachedSharpMod;
  try {
    const mod = await import("sharp");
    cachedSharpMod = mod?.default || mod;
  } catch {
    cachedSharpMod = null;
  }
  return cachedSharpMod;
}

export function detectImageFormatFromBytes(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 4) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "png";
  // GIF: GIF87a / GIF89a
  if (buf.subarray(0, 3).toString("ascii") === "GIF") return "gif";
  // WEBP: RIFF....WEBP
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  // AVIF / HEIF: ....ftypavif / ftypmif1+avif / ftypheic
  if (buf.length >= 12 && buf.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buf.subarray(8, 12).toString("ascii").toLowerCase();
    const ftypWindow = buf.subarray(8, Math.min(buf.length, 32)).toString("ascii").toLowerCase();
    if (brand === "avif" || brand === "avis" || (brand === "mif1" && ftypWindow.includes("avif"))) {
      return "avif";
    }
    if (["heic", "heix", "hevc", "hevx", "mif1", "msf1"].includes(brand)) {
      return "heif";
    }
  }
  return null;
}

export async function detectImageMetadata(buf) {
  const sharpFn = await getSharp();
  if (sharpFn) {
    try {
      const meta = await sharpFn(buf).metadata();
      if (meta?.format) {
        let normalizedFormat = String(meta.format).toLowerCase();
        if (normalizedFormat === "heif") {
          const isAvif =
            meta.mediaType === "image/avif" ||
            meta.compression === "av1" ||
            detectImageFormatFromBytes(buf) === "avif";
          normalizedFormat = isAvif ? "avif" : "heif";
        }
        return { format: normalizedFormat };
      }
    } catch {
      // fall through to byte inspection
    }
  }
  const format = detectImageFormatFromBytes(buf);
  return format ? { format } : null;
}

function getUploadsDir() {
  const dir = path.resolve(process.cwd(), process.env.UPLOADS_DIR || "public/uploads");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

async function getSetting(key, fallback = null) {
  if (!isDbConfigured() || isDbInCooldown()) return fallback;
  try {
    const [rows] = await db.execute(
      "SELECT setting_value FROM store_settings WHERE setting_key = ? LIMIT 1",
      [key]
    );
    markDbReachable();
    if (Array.isArray(rows) && rows[0]?.setting_value) {
      return JSON.parse(rows[0].setting_value);
    }
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable();
    }
  }
  return fallback;
}

async function setSetting(key, value, updatedBy = "admin") {
  if (!isDbConfigured()) {
    throw new Error("Database connection not available.");
  }
  await db.execute(
    `INSERT INTO store_settings (setting_key, setting_value, updated_by)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)`,
    [key, JSON.stringify(value), updatedBy]
  );
}

// ============================================================================
// STORE CONTENT & SETTINGS (MariaDB Primary)
// ============================================================================

export function normalizeReviewDateSql(rawDate) {
  const str = String(rawDate || "").trim();
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const yearNum = Number(y);
    const monthNum = Number(m);
    const dayNum = Number(d);
    if (yearNum >= 1970 && yearNum <= 2100 && monthNum >= 1 && monthNum <= 12 && dayNum >= 1 && dayNum <= 31) {
      return `${y}-${m}-${d}`;
    }
  }
  if (str && !/^recently$/i.test(str)) {
    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) {
      const year = parsed.getUTCFullYear();
      if (year >= 1970 && year <= 2100) {
        return parsed.toISOString().split("T")[0];
      }
    }
  }
  return new Date().toISOString().split("T")[0];
}

export function resolveReviewProductId(validProductLookup, rawProductId) {
  const clean = String(rawProductId || "").trim();
  if (!clean) return null;
  const canonical = resolveCanonicalProductIdAlias(clean);
  if (validProductLookup instanceof Map) {
    return (
      validProductLookup.get(canonical.toLowerCase()) ||
      validProductLookup.get(clean.toLowerCase()) ||
      null
    );
  }
  if (validProductLookup instanceof Set) {
    if (validProductLookup.has(canonical)) return canonical;
    if (validProductLookup.has(clean)) return clean;
    return null;
  }
  return null;
}

async function buildDbProductLookup(conn) {
  const [rows] = await conn.execute("SELECT id, slug FROM products");
  const lookup = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    if (row?.id) lookup.set(String(row.id).toLowerCase(), String(row.id));
    if (row?.slug) lookup.set(String(row.slug).toLowerCase(), String(row.id));
  }
  return lookup;
}

function buildRuntimeProductLookup() {
  const lookup = new Map();
  for (const p of getRuntimeProducts({ includeInactive: true })) {
    if (p?.id) lookup.set(String(p.id).toLowerCase(), String(p.id));
    if (p?.slug) lookup.set(String(p.slug).toLowerCase(), String(p.id));
  }
  return lookup;
}

function sanitizeReviewsList(reviews, productLookup) {
  const byId = new Map();
  for (const r of Array.isArray(reviews) ? reviews : []) {
    if (!r || typeof r !== "object") continue;
    const revId = String(r.id || `rev-${crypto.randomUUID()}`).trim().slice(0, 120);
    if (!revId) continue;
    const resolvedProductId = resolveReviewProductId(productLookup, r.productId);
    const normalizedDate = normalizeReviewDateSql(r.date);
    const normalizedRating = Math.min(5, Math.max(1, Math.round(Number(r.rating || 5)) || 5));
    byId.set(revId, {
      id: revId,
      productId: resolvedProductId || undefined,
      productIdDb: resolvedProductId,
      productName: String(r.productName || "Titan Shilajit").trim().slice(0, 255) || "Titan Shilajit",
      name: String(r.name || "Customer").trim().slice(0, 120) || "Customer",
      location: String(r.location || "India").trim().slice(0, 120) || "India",
      rating: normalizedRating,
      review: String(r.review || "").trim(),
      verifiedPurchase: r.verifiedPurchase === false ? false : true,
      date: normalizedDate,
    });
  }
  return Array.from(byId.values());
}

async function persistReviewsTx(conn, reviews, { replaceAll = false } = {}) {
  const productLookup = await buildDbProductLookup(conn);
  const sanitized = sanitizeReviewsList(reviews, productLookup);
  if (replaceAll) {
    await conn.execute("DELETE FROM product_reviews");
  }
  for (const r of sanitized) {
    await conn.execute(
      `INSERT INTO product_reviews (
        id, product_id, product_name, reviewer_name, location, rating, review_text, verified_purchase, review_date, is_approved
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
      ON DUPLICATE KEY UPDATE
        product_id = VALUES(product_id),
        product_name = VALUES(product_name),
        reviewer_name = VALUES(reviewer_name),
        location = VALUES(location),
        rating = VALUES(rating),
        review_text = VALUES(review_text),
        verified_purchase = VALUES(verified_purchase),
        review_date = VALUES(review_date)`,
      [
        r.id,
        r.productIdDb,
        r.productName,
        r.name,
        r.location,
        r.rating,
        r.review,
        r.verifiedPurchase ? 1 : 0,
        r.date,
      ]
    );
  }
  return sanitized.map(({ productIdDb: _unused, ...publicRev }) => publicRev);
}

router.get("/store-content", async (_req, res) => {
  res.set("Cache-Control", "no-store, max-age=0");
  if (!isDbConfigured() || isDbInCooldown()) {
    const bundle = getRuntimeContentBundle();
    return res.json({
      success: true,
      source: "runtime_store",
      database: isDbConfigured() ? "unreachable" : "not_configured",
      products: bundle.products,
      reviews: bundle.reviews,
      storeOffers: bundle.storeOffers,
      content: {
        ...bundle.cmsContent,
        products: bundle.products,
        reviews: bundle.reviews,
        storeOffers: bundle.storeOffers,
      },
    });
  }
  try {
    await ensureDatabaseSchema();
    const products = (await fetchAllProductsFromDb()).map((p) => sanitizeSingleProductForStore(p));
    const [revRows] = await db.execute(
      `SELECT id, product_id AS productId, product_name AS productName,
              reviewer_name AS name, location, rating, review_text AS review,
              verified_purchase AS verifiedPurchase, review_date AS date
       FROM product_reviews
       WHERE is_approved = 1
       ORDER BY review_date DESC`
    );
    markDbReachable();
    const reviews = (Array.isArray(revRows) ? revRows : []).map((r) => ({
      ...r,
      rating: Number(r.rating),
      verifiedPurchase: Boolean(r.verifiedPurchase),
      date: r.date instanceof Date ? r.date.toISOString().split("T")[0] : String(r.date),
    }));
    const cms = (await getSetting("cms_page_content", {})) || {};
    const storeOffers = { ...MASTER_STORE_SETTINGS, ...(await getSetting("store_offers", {})) };
    const savedSale = (await getSetting("new_year_sale", null)) || cms.newYearSale;
    const sanitizedSale = savedSale ? sanitizeSaleConfigForStore(savedSale, products) : undefined;
    return res.json({
      success: true,
      products,
      reviews,
      storeOffers,
      content: {
        ...cms,
        ...(sanitizedSale ? { newYearSale: sanitizedSale } : {}),
        products,
        reviews,
        storeOffers,
      },
    });
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable(err);
      const bundle = getRuntimeContentBundle();
      return res.json({
        success: true,
        source: "runtime_store",
        database: "unreachable",
        products: bundle.products,
        reviews: bundle.reviews,
        storeOffers: bundle.storeOffers,
        content: {
          ...bundle.cmsContent,
          products: bundle.products,
          reviews: bundle.reviews,
          storeOffers: bundle.storeOffers,
        },
      });
    }
    console.error("[GET /api/store-content] Error:", err);
    return res.status(503).json({ success: false, error: "Unable to load store content from database." });
  }
});

router.post("/store-content/save", requireAdmin("canEditContent"), async (req, res) => {
  const rawBody = req.body && typeof req.body === "object" ? req.body : {};
  const payload =
    rawBody.content && typeof rawBody.content === "object"
      ? rawBody.content
      : rawBody;
  const { products: _nestedProducts, reviews: _nestedReviews, storeOffers: nestedOffers, ...cmsRest } = payload;
  const explicitProducts = Array.isArray(rawBody.products) ? rawBody.products : undefined;
  const explicitReviews = Array.isArray(rawBody.reviews) ? rawBody.reviews : undefined;
  const explicitOffers =
    rawBody.storeOffers && typeof rawBody.storeOffers === "object"
      ? rawBody.storeOffers
      : nestedOffers;
  const products = explicitProducts;
  const reviews = explicitReviews;
  const storeOffers = explicitOffers;

  if (!isDbConfigured() || isDbInCooldown()) {
    saveRuntimeContentBundle({ cmsContent: cmsRest, storeOffers, products, reviews });
    return res.json({ success: true, source: "runtime_store" });
  }
  try {
    await ensureDatabaseSchema();
    const cleanSale = cmsRest.newYearSale
      ? sanitizeSaleConfigForStore(cmsRest.newYearSale, Array.isArray(products) ? products : undefined)
      : undefined;
    const cmsToSave = cleanSale ? { ...cmsRest, newYearSale: cleanSale } : cmsRest;

    await setSetting("cms_page_content", cmsToSave, req.adminAuth.user.email);
    if (cleanSale) {
      await setSetting("new_year_sale", cleanSale, req.adminAuth.user.email);
    }
    if (storeOffers) {
      await setSetting(
        "store_offers",
        { ...MASTER_STORE_SETTINGS, ...storeOffers },
        req.adminAuth.user.email
      );
    }
    if (Array.isArray(products) && products.length > 0) {
      await withTransaction(async (conn) => {
        for (let i = 0; i < products.length; i++) {
          await upsertSingleProductTx(conn, products[i], i + 1);
        }
      });
    }
    let persistedReviews = reviews;
    if (Array.isArray(reviews)) {
      persistedReviews = await withTransaction(async (conn) =>
        persistReviewsTx(conn, reviews, { replaceAll: false })
      );
    }
    saveRuntimeContentBundle({
      cmsContent: cmsToSave,
      storeOffers,
      products,
      reviews: persistedReviews,
    });
    return res.json({ success: true });
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable(err);
      saveRuntimeContentBundle({ cmsContent: cmsRest, storeOffers, products, reviews });
      return res.json({ success: true, source: "runtime_store" });
    }
    console.error("[POST /api/store-content/save] Error:", err);
    return res.status(500).json({ success: false, error: "Failed to save store content." });
  }
});

router.post("/store-content/products", requireAdmin("canEditProducts"), async (req, res) => {
  const products = Array.isArray(req.body?.products) ? req.body.products : null;
  if (!products) {
    return res.status(400).json({ success: false, error: "products array is required." });
  }
  if (!isDbConfigured() || isDbInCooldown()) {
    const saved = saveRuntimeProducts(products);
    return res.json({ success: true, products: saved, source: "runtime_store" });
  }
  try {
    await ensureDatabaseSchema();
    await withTransaction(async (conn) => {
      for (let i = 0; i < products.length; i++) {
        await upsertSingleProductTx(conn, products[i], i + 1);
      }
    });
    const refreshed = (await fetchAllProductsFromDb({ includeInactive: true })).map((p) =>
      sanitizeSingleProductForStore(p)
    );
    saveRuntimeProducts(refreshed);
    return res.json({ success: true, products: refreshed });
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable(err);
      const saved = saveRuntimeProducts(products);
      return res.json({ success: true, products: saved, source: "runtime_store" });
    }
    console.error("[POST /api/store-content/products] Error:", err);
    return res.status(500).json({ success: false, error: "Failed to persist products." });
  }
});

router.delete("/store-content/products/:id", requireAdmin("canEditProducts"), async (req, res) => {
  if (!isDbConfigured() || isDbInCooldown()) {
    deleteRuntimeProduct(req.params.id);
    return res.json({ success: true, source: "runtime_store" });
  }
  try {
    await db.execute("DELETE FROM products WHERE id = ? OR slug = ?", [
      req.params.id,
      req.params.id,
    ]);
    deleteRuntimeProduct(req.params.id);
    return res.json({ success: true });
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable(err);
      deleteRuntimeProduct(req.params.id);
      return res.json({ success: true, source: "runtime_store" });
    }
    return res.status(500).json({ success: false, error: "Failed to delete product." });
  }
});

router.post("/store-content/reviews", requireAdmin("canEditContent"), async (req, res) => {
  const reviews = Array.isArray(req.body?.reviews) ? req.body.reviews : [];
  const runtimeNormalized = sanitizeReviewsList(reviews, buildRuntimeProductLookup()).map(
    ({ productIdDb: _unused, ...r }) => r
  );
  if (!isDbConfigured() || isDbInCooldown()) {
    saveRuntimeReviews(runtimeNormalized);
    return res.json({ success: true, reviews: runtimeNormalized, source: "runtime_store" });
  }
  try {
    await ensureDatabaseSchema();
    const saved = await withTransaction(async (conn) =>
      persistReviewsTx(conn, reviews, { replaceAll: true })
    );
    markDbReachable();
    saveRuntimeReviews(saved);
    return res.json({ success: true, reviews: saved });
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable(err);
      saveRuntimeReviews(runtimeNormalized);
      return res.json({ success: true, reviews: runtimeNormalized, source: "runtime_store" });
    }
    console.error("[POST /api/store-content/reviews] Error:", err);
    return res.status(500).json({ success: false, error: "Failed to save reviews." });
  }
});

router.get("/store-settings", async (_req, res) => {
  res.set("Cache-Control", "no-store, max-age=0");
  if (!isDbConfigured() || isDbInCooldown()) {
    return res.json({ success: true, settings: getRuntimeStoreOffers(), source: "runtime_store" });
  }
  const settings = { ...MASTER_STORE_SETTINGS, ...(await getSetting("store_offers", {})) };
  return res.json({ success: true, settings });
});

router.put("/store-settings", requireAdmin("canEditContent"), async (req, res) => {
  try {
    const current =
      !isDbConfigured() || isDbInCooldown()
        ? getRuntimeStoreOffers()
        : { ...MASTER_STORE_SETTINGS, ...(await getSetting("store_offers", {})) };
    const next = {
      ...current,
      freeShippingEnabled:
        req.body?.freeShippingEnabled !== undefined
          ? Boolean(req.body.freeShippingEnabled)
          : current.freeShippingEnabled,
      shippingFee:
        req.body?.shippingFee !== undefined ? Number(req.body.shippingFee) : current.shippingFee,
      prepaidDiscountEnabled:
        req.body?.prepaidDiscountEnabled !== undefined
          ? Boolean(req.body.prepaidDiscountEnabled)
          : current.prepaidDiscountEnabled,
      prepaidDiscountAmount:
        req.body?.prepaidDiscountAmount !== undefined
          ? Math.max(0, Number(req.body.prepaidDiscountAmount))
          : current.prepaidDiscountAmount,
      firstOrderCouponCode: String(
        req.body?.firstOrderCouponCode || current.firstOrderCouponCode || "FIRST50"
      )
        .trim()
        .toUpperCase(),
      firstOrderDiscountAmount:
        req.body?.firstOrderDiscountAmount !== undefined
          ? Math.max(0, Number(req.body.firstOrderDiscountAmount))
          : current.firstOrderDiscountAmount,
      supportPhone: String(req.body?.supportPhone || current.supportPhone).trim(),
      supportEmail: String(req.body?.supportEmail || current.supportEmail).trim(),
      announcementText: String(req.body?.announcementText || current.announcementText).trim(),
    };
    saveRuntimeStoreOffers(next);
    if (isDbConfigured() && !isDbInCooldown()) {
      await setSetting("store_offers", next, req.adminAuth.user.email);
    }
    return res.json({ success: true, settings: next });
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable(err);
      const next = saveRuntimeStoreOffers(req.body || {});
      return res.json({ success: true, settings: next, source: "runtime_store" });
    }
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ============================================================================
// COUPONS
// ============================================================================

router.get("/coupons", requireAdmin(), async (_req, res) => {
  if (!isDbConfigured()) {
    return res.status(503).json({ success: false, error: "Database unavailable." });
  }
  try {
    const [rows] = await db.execute("SELECT * FROM coupons ORDER BY created_at DESC");
    const coupons = (Array.isArray(rows) ? rows : []).map((c) => {
      const minOrd = Number(c.min_order_amount || 0);
      const maxDisc = c.max_discount_amount != null ? Number(c.max_discount_amount) : undefined;
      return {
        id: c.id,
        code: c.code,
        discountType: c.discount_type,
        discountValue: Number(c.discount_value),
        minOrderAmount: minOrd,
        minOrderValue: minOrd,
        maxDiscountAmount: maxDisc,
        maxDiscount: maxDisc,
        usageLimit: c.usage_limit != null ? Number(c.usage_limit) : undefined,
        usedCount: Number(c.used_count || 0),
        firstOrderOnly: Boolean(c.first_order_only),
        isActive: Boolean(c.is_active),
        description: c.description || "",
        expiresAt: c.expires_at instanceof Date ? c.expires_at.toISOString() : c.expires_at || undefined,
        createdAt: c.created_at instanceof Date ? c.created_at.toISOString() : String(c.created_at),
      };
    });
    return res.json({ success: true, coupons });
  } catch {
    return res.status(500).json({ success: false, error: "Failed to load coupons." });
  }
});

router.post("/coupons", requireAdmin("canEditContent"), async (req, res) => {
  if (!isDbConfigured()) {
    return res.status(503).json({ success: false, error: "Database unavailable." });
  }
  const b = req.body || {};
  const code = String(b.code || "").trim().toUpperCase().slice(0, 64);
  const discountNum = Number(b.discountValue);
  if (!code || !Number.isFinite(discountNum) || discountNum <= 0) {
    return res.status(400).json({ success: false, error: "Valid coupon code and positive discount value are required." });
  }
  if (b.discountType === "percentage" && discountNum > 100) {
    return res.status(400).json({ success: false, error: "Percentage coupon discount cannot exceed 100%." });
  }
  const minOrdVal = Number(b.minOrderAmount ?? b.minOrderValue ?? 0);
  const rawMaxDisc = b.maxDiscountAmount ?? b.maxDiscount;
  const parsedMaxDisc = rawMaxDisc != null && rawMaxDisc !== "" ? Number(rawMaxDisc) : null;
  const maxDiscVal = parsedMaxDisc != null && Number.isFinite(parsedMaxDisc) && parsedMaxDisc > 0 ? parsedMaxDisc : null;
  const parsedUsageLimit = b.usageLimit != null && b.usageLimit !== "" ? Number(b.usageLimit) : null;
  const usageLimitVal = parsedUsageLimit != null && Number.isFinite(parsedUsageLimit) && parsedUsageLimit > 0 ? Math.floor(parsedUsageLimit) : null;
  const id = String(b.id || `cpn-${crypto.randomUUID()}`).slice(0, 120);
  try {
    await db.execute(
      `INSERT INTO coupons (
        id, code, discount_type, discount_value, min_order_amount, max_discount_amount,
        usage_limit, first_order_only, is_active, description, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        discount_type = VALUES(discount_type),
        discount_value = VALUES(discount_value),
        min_order_amount = VALUES(min_order_amount),
        max_discount_amount = VALUES(max_discount_amount),
        usage_limit = VALUES(usage_limit),
        first_order_only = VALUES(first_order_only),
        is_active = VALUES(is_active),
        description = VALUES(description),
        expires_at = VALUES(expires_at)`,
      [
        id,
        code,
        b.discountType === "percentage" ? "percentage" : "flat",
        Number(b.discountValue),
        minOrdVal,
        maxDiscVal,
        usageLimitVal,
        b.firstOrderOnly || code === "FIRST50" ? 1 : 0,
        b.isActive === false ? 0 : 1,
        String(b.description || "").slice(0, 500),
        b.expiresAt ? new Date(b.expiresAt) : null,
      ]
    );
    return res.status(201).json({ success: true, id, code });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

router.delete("/coupons/:id", requireAdmin("canEditContent"), async (req, res) => {
  if (!isDbConfigured()) {
    return res.status(503).json({ success: false, error: "Database unavailable." });
  }
  try {
    await db.execute("DELETE FROM coupons WHERE id = ?", [req.params.id]);
    return res.json({ success: true });
  } catch {
    return res.status(500).json({ success: false, error: "Failed to delete coupon." });
  }
});

router.post(
  "/coupons/validate",
  rateLimit({ windowMs: 60_000, max: 30, keyPrefix: "cpnval" }),
  async (req, res) => {
    const code = String(req.body?.code || "").trim().toUpperCase();
    const orderTotal = Number(req.body?.orderTotal ?? req.body?.cartTotal ?? 0);
    const phone = String(req.body?.phone || "").replace(/\D/g, "").slice(-10);
    const email = String(req.body?.email || "").trim().toLowerCase();

    if (!code) {
      return res.status(400).json({ success: false, error: "Coupon code is required." });
    }
    if (req.body?.hasNewYearSaleItem === true) {
      return res.status(400).json({
        success: false,
        error: "No coupon codes are applicable on New Year & Christmas Sale items.",
      });
    }
    if (!isDbConfigured() || isDbInCooldown()) {
      return res.status(503).json({
        success: false,
        code: "DB_UNAVAILABLE",
        error: "Database unavailable.",
      });
    }
    try {
      const [rows] = await db.execute("SELECT * FROM coupons WHERE UPPER(code) = ? LIMIT 1", [code]);
      markDbReachable();
      if (!Array.isArray(rows) || rows.length === 0) {
        return res.status(404).json({ success: false, error: "Invalid coupon code." });
      }
      const coupon = rows[0];
      if (!coupon.is_active) {
        return res.status(400).json({ success: false, error: "This coupon is no longer active." });
      }
      if (coupon.expires_at && new Date(coupon.expires_at).getTime() < Date.now()) {
        return res.status(400).json({ success: false, error: "This coupon has expired." });
      }
      if (coupon.usage_limit !== null && Number(coupon.usage_limit) > 0 && Number(coupon.used_count) >= Number(coupon.usage_limit)) {
        return res.status(400).json({ success: false, error: "Coupon usage limit reached." });
      }
      if (orderTotal < Number(coupon.min_order_amount || 0)) {
        return res.status(400).json({
          success: false,
          error: `Minimum order value of ₹${Number(coupon.min_order_amount)} required.`,
        });
      }
      if (coupon.first_order_only && (phone.length === 10 || email)) {
        const priorCount = await countCustomerActiveOrders(db, { phone, email });
        if (priorCount > 0) {
          return res.status(400).json({
            success: false,
            error: `Coupon ${code} is valid on first orders only.`,
          });
        }
      }

      let discountAmount =
        coupon.discount_type === "percentage"
          ? (orderTotal * Number(coupon.discount_value)) / 100
          : Number(coupon.discount_value);
      const maxCap = coupon.max_discount_amount != null ? Number(coupon.max_discount_amount) : 0;
      if (maxCap > 0) {
        discountAmount = Math.min(discountAmount, maxCap);
      }
      discountAmount = Number(Math.min(orderTotal, Math.max(0, discountAmount)).toFixed(2));

      return res.json({
        success: true,
        valid: true,
        code: coupon.code,
        discountAmount,
        coupon: {
          id: coupon.id,
          code: coupon.code,
          discountType: coupon.discount_type,
          discountValue: Number(coupon.discount_value),
          description: coupon.description,
        },
      });
    } catch (err) {
      if (isDbConnectionError(err)) {
        markDbUnreachable(err);
        return res.status(503).json({
          success: false,
          code: "DB_UNAVAILABLE",
          error: "Database unavailable.",
        });
      }
      console.error("[POST /api/coupons/validate] Error:", err);
      return res.status(500).json({
        success: false,
        error: "Unable to validate coupon right now. Please try again.",
      });
    }
  }
);

router.post("/coupons/use", (_req, res) => {
  // Usage increments are executed atomically server-side during POST /api/orders.
  return res.json({ success: true });
});

// ============================================================================
// RETURNS & 6h/24h POLICY REQUESTS
// ============================================================================

router.get("/returns", requireAdmin(), async (_req, res) => {
  const list = (await getSetting("return_requests_log", [])) || [];
  return res.json({ success: true, returns: Array.isArray(list) ? list : [] });
});

router.post(
  "/returns/submit",
  rateLimit({ windowMs: 60_000 * 10, max: 15, keyPrefix: "ret" }),
  async (req, res) => {
    if (!isDbConfigured()) {
      return res.status(503).json({ success: false, error: "Database unavailable." });
    }
    try {
      const b = req.body || {};
      const key = String(b.orderNumber || b.invoiceNumber || "").trim();
      const phone = String(b.customerPhone || "").replace(/\D/g, "").slice(-10);
      if (!key || phone.length !== 10 || !b.reason) {
        return res.status(400).json({
          success: false,
          error: "Order/Invoice number, 10-digit phone number, and reason are required.",
        });
      }

      const [rows] = await db.execute(
        `SELECT * FROM orders WHERE order_number = ? OR invoice_number = ? LIMIT 1`,
        [key, key]
      );
      if (!Array.isArray(rows) || rows.length === 0) {
        return res.status(404).json({ success: false, error: "Matching order not found." });
      }
      const order = rows[0];
      const orderPhone = String(order.customer_phone || "").replace(/\D/g, "").slice(-10);
      if (orderPhone !== phone) {
        return res.status(403).json({
          success: false,
          error: "Phone number does not match the order record.",
        });
      }

      const reqType = b.requestType === "cancellation_6h" ? "cancellation_6h" : "return_24h_delivery";
      if (reqType === "cancellation_6h") {
        if (order.status === "cancelled") {
          return res.json({
            success: true,
            alreadyCancelled: true,
            message: "This order is already cancelled.",
          });
        }
        if (order.status === "delivered") {
          return res.status(400).json({
            success: false,
            error: "This order has already been delivered. Please submit a 24-hour return request instead.",
          });
        }
        const hours = (Date.now() - new Date(order.created_at).getTime()) / (1000 * 60 * 60);
        if (hours > 6) {
          return res.status(400).json({
            success: false,
            error: "The 6-hour post-placement cancellation window has elapsed.",
          });
        }
      } else if (order.delivered_at) {
        const hoursSinceDelivery =
          (Date.now() - new Date(order.delivered_at).getTime()) / (1000 * 60 * 60);
        if (hoursSinceDelivery > 24) {
          return res.status(400).json({
            success: false,
            error: "The 24-hour post-delivery return window has elapsed.",
          });
        }
      }

      const nextStatus = reqType === "cancellation_6h" ? "cancellation_pending" : "return_pending";
      await db.execute(
        "UPDATE orders SET return_status = ?, return_reason = ? WHERE id = ?",
        [nextStatus, String(b.reason).slice(0, 500), order.id]
      );

      const newReq = {
        id: `ret-${crypto.randomUUID()}`,
        orderNumber: order.order_number,
        invoiceNumber: order.invoice_number,
        customerName: String(b.customerName || order.customer_name).slice(0, 120),
        customerPhone: phone,
        customerEmail: String(b.customerEmail || order.customer_email || "").slice(0, 191),
        productName: String(b.productName || "Titan Shilajit").slice(0, 255),
        requestType: reqType,
        reason: String(b.reason).slice(0, 500),
        details: String(b.details || "").slice(0, 1000),
        refundUpiOrAccount: String(b.refundUpiOrAccount || "").slice(0, 160),
        createdAt: new Date().toISOString(),
        status: "PENDING_REVIEW",
      };

      const existing = (await getSetting("return_requests_log", [])) || [];
      await setSetting("return_requests_log", [newReq, ...existing].slice(0, 500), phone);
      return res.status(201).json({ success: true, returnRequest: newReq });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
);

router.put("/returns/:id", requireAdmin(), async (req, res) => {
  try {
    const list = (await getSetting("return_requests_log", [])) || [];
    const nextStatus = String(req.body?.status || "PENDING_REVIEW");
    const updated = list.map((item) =>
      item.id === req.params.id ? { ...item, status: nextStatus } : item
    );
    await setSetting("return_requests_log", updated, req.adminAuth.user.email);
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ============================================================================
// DELHIVERY B2C LOGISTICS
// ============================================================================

async function hydrateDelhiveryConfigFromStore() {
  try {
    const stored = (await getSetting("delhivery_config", {})) || {};
    const patch = {};
    if (stored.token && String(stored.token).trim()) {
      patch.token = String(stored.token).trim();
    }
    if (stored.baseUrl && String(stored.baseUrl).trim()) {
      patch.baseUrl = String(stored.baseUrl).trim();
    }
    if (stored.pickupLocation && String(stored.pickupLocation).trim()) {
      patch.pickupLocation = String(stored.pickupLocation).trim();
    }
    if (Object.keys(patch).length > 0) {
      updateDelhiveryRuntimeConfig(patch);
    }
    return stored;
  } catch {
    return {};
  }
}

router.get("/delhivery/serviceability", async (req, res) => {
  await hydrateDelhiveryConfigFromStore();
  const pincode = String(req.query.pincode || "").trim();
  const result = await checkDelhiveryPincodeServiceability(pincode);
  return res.json(result);
});

router.get("/delhivery/config", requireAdmin(), async (_req, res) => {
  const stored = await hydrateDelhiveryConfigFromStore();
  const activeToken = stored.token || DELHIVERY_CONFIG.token || "";
  const baseUrl = stored.baseUrl || DELHIVERY_CONFIG.baseUrl;
  const pickupLocation = stored.pickupLocation || DELHIVERY_CONFIG.pickupLocation;
  const tokenPreview = activeToken ? `••••${activeToken.slice(-4)}` : "";
  return res.json({
    success: true,
    configured: Boolean(activeToken),
    baseUrl,
    pickupLocation,
    hasToken: Boolean(activeToken),
    tokenPreview,
    config: {
      baseUrl,
      pickupLocation,
      hasToken: Boolean(activeToken),
      tokenPreview,
      warehouse: DELHIVERY_CONFIG.warehouse,
    },
  });
});

async function handleSaveDelhiveryConfig(req, res) {
  try {
    const existing = (await getSetting("delhivery_config", {})) || {};
    const suppliedToken = req.body?.token ? String(req.body.token).trim() : "";
    const resolvedToken =
      suppliedToken && !suppliedToken.startsWith("••••")
        ? suppliedToken
        : existing.token || DELHIVERY_CONFIG.token || "";
    const next = {
      token: resolvedToken,
      baseUrl: String(req.body?.baseUrl || existing.baseUrl || DELHIVERY_CONFIG.baseUrl).trim(),
      pickupLocation: String(
        req.body?.pickupLocation || existing.pickupLocation || DELHIVERY_CONFIG.pickupLocation
      ).trim(),
    };
    updateDelhiveryRuntimeConfig(next);
    await setSetting("delhivery_config", next, req.adminAuth.user.email);
    const tokenPreview = next.token ? `••••${next.token.slice(-4)}` : "";
    return res.json({
      success: true,
      configured: Boolean(next.token),
      hasToken: Boolean(next.token),
      tokenPreview,
      baseUrl: next.baseUrl,
      pickupLocation: next.pickupLocation,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

router.put("/delhivery/config", requireAdmin("canEditContent"), handleSaveDelhiveryConfig);
router.post("/delhivery/config", requireAdmin("canEditContent"), handleSaveDelhiveryConfig);

router.post("/delhivery/test-token", requireAdmin(), async (req, res) => {
  await hydrateDelhiveryConfigFromStore();
  const rawCandidate = req.body?.token ? String(req.body.token).trim() : "";
  const tokenToTest = rawCandidate && !rawCandidate.startsWith("••••") ? rawCandidate : undefined;
  const result = await testDelhiveryToken(tokenToTest);
  return res.json(result);
});

router.post("/delhivery/register-warehouse", requireAdmin(), async (req, res) => {
  await hydrateDelhiveryConfigFromStore();
  const result = await registerDelhiveryWarehouse(req.body || {});
  return res.json(result);
});

router.post("/delhivery/create-shipment", requireAdmin(), async (req, res) => {
  await hydrateDelhiveryConfigFromStore();
  const result = await createDelhiveryShipment(req.body || {});
  return res.json(result);
});

router.post("/delhivery/sync-order", requireAdmin(), async (req, res) => {
  if (!isDbConfigured()) {
    return res.status(503).json({ success: false, error: "Database unavailable." });
  }
  const key = String(req.body?.orderId || req.body?.orderNumber || "").trim();
  if (!key) {
    return res.status(400).json({ success: false, error: "orderId is required." });
  }
  try {
    const list = await fetchFormattedOrders(db, "WHERE o.id = ? OR o.order_number = ?", [key, key]);
    if (!list.length) {
      return res.status(404).json({ success: false, error: "Order not found." });
    }
    const order = list[0];
    const result = await createDelhiveryShipment({
      orderNumber: order.orderNumber,
      invoiceNumber: order.invoiceNumber,
      consignee: {
        name: order.customerName,
        phone: order.customerPhone,
        email: order.customerEmail,
        address: order.shippingAddressDetails.address,
        city: order.shippingAddressDetails.city,
        state: order.shippingAddressDetails.state,
        pincode: order.shippingAddressDetails.pincode,
      },
      items: order.items.map((it) => ({
        name: it.productName,
        quantity: it.quantity,
        price: it.price,
      })),
      totalAmount: order.total,
      paymentMode: order.paymentMethod === "cash_on_delivery" ? "COD" : "Prepaid",
    });

    await db.execute(
      `INSERT INTO shipping (
        order_id, courier, waybill, tracking_url, manifest_id, pickup_location,
        status, expected_delivery, delhivery_synced, delhivery_error, booked_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
      ON DUPLICATE KEY UPDATE
        waybill = VALUES(waybill),
        tracking_url = VALUES(tracking_url),
        manifest_id = VALUES(manifest_id),
        status = VALUES(status),
        delhivery_synced = VALUES(delhivery_synced),
        delhivery_error = VALUES(delhivery_error)`,
      [
        order.id,
        result.courier,
        result.waybill,
        result.trackingUrl,
        result.manifestId || "",
        result.pickupLocation || "",
        result.status || "",
        result.expectedDelivery || "",
        result.delhiverySynced ? 1 : 0,
        result.error || null,
      ]
    );

    return res.json({ success: true, deliveryDetails: result, shipment: result });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ============================================================================
// RAZORPAY CHECKOUT (Server-verified pricing & HMAC signature)
// ============================================================================

async function getRazorpayCredentials() {
  const stored = (await getSetting("razorpay_config", {})) || {};
  const keyId = String(stored.keyId || process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID || "").trim();
  const keySecret = String(stored.keySecret || process.env.RAZORPAY_KEY_SECRET || "").trim();
  return { keyId, keySecret };
}

router.get("/razorpay/config", async (_req, res) => {
  const { keyId, keySecret } = await getRazorpayCredentials();
  const configured = Boolean(keyId && keySecret);
  return res.json({
    success: true,
    keyId,
    configured,
    isConfigured: configured,
    isTest: keyId.startsWith("rzp_test_"),
  });
});

async function handleSaveRazorpayConfig(req, res) {
  try {
    const existing = (await getSetting("razorpay_config", {})) || {};
    const suppliedSecret = req.body?.keySecret ? String(req.body.keySecret).trim() : "";
    const next = {
      keyId: String(req.body?.keyId || existing.keyId || "").trim(),
      keySecret:
        suppliedSecret && !suppliedSecret.startsWith("••••")
          ? suppliedSecret
          : existing.keySecret || "",
    };
    await setSetting("razorpay_config", next, req.adminAuth.user.email);
    const configured = Boolean(next.keyId && next.keySecret);
    return res.json({
      success: true,
      keyId: next.keyId,
      configured,
      isConfigured: configured,
      isTest: next.keyId.startsWith("rzp_test_"),
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

router.put("/razorpay/config", requireAdmin("canEditContent"), handleSaveRazorpayConfig);
router.post("/razorpay/config", requireAdmin("canEditContent"), handleSaveRazorpayConfig);

router.post("/razorpay/test-keys", requireAdmin(), async (req, res) => {
  const creds = await getRazorpayCredentials();
  const keyId = String(req.body?.keyId || creds.keyId).trim();
  const keySecret = String(req.body?.keySecret || creds.keySecret).trim();
  if (!keyId || !keySecret) {
    return res.status(400).json({ valid: false, message: "Razorpay Key ID and Key Secret are required." });
  }
  try {
    const rz = new Razorpay({ key_id: keyId, key_secret: keySecret });
    await rz.orders.all({ count: 1 });
    return res.json({ valid: true, message: "Razorpay Live/Test API credentials verified!" });
  } catch (err) {
    return res.status(400).json({ valid: false, message: err?.error?.description || err.message });
  }
});

router.post(
  "/create-order",
  rateLimit({ windowMs: 60_000, max: 20, keyPrefix: "rzcreate" }),
  async (req, res) => {
    const { keyId, keySecret } = await getRazorpayCredentials();
    if (!keyId || !keySecret) {
      return res.status(503).json({
        success: false,
        error: "Razorpay credentials are not configured on the server.",
      });
    }

    try {
      let amountInRupees = Number(req.body?.amount || 0);

      // Recompute authoritative total from MariaDB when cart items are provided
      if (isDbConfigured() && Array.isArray(req.body?.items) && req.body.items.length > 0) {
        const pricing = await withTransaction(async (conn) =>
          computeOrderPricing(conn, {
            items: req.body.items,
            paymentMethod: "online",
            couponCode: req.body?.couponCode || "",
            customerPhone: req.body?.customerPhone || "",
            customerEmail: req.body?.customerEmail || "",
          })
        );
        amountInRupees = pricing.total;
      }

      if (!amountInRupees || amountInRupees <= 0) {
        return res.status(400).json({ success: false, error: "Valid positive order amount is required." });
      }

      const rz = new Razorpay({ key_id: keyId, key_secret: keySecret });
      const rzOrder = await rz.orders.create({
        amount: Math.round(amountInRupees * 100),
        currency: "INR",
        receipt: String(req.body?.receipt || `rcpt_${Date.now()}`).slice(0, 40),
      });
      return res.json({
        success: true,
        order_id: rzOrder.id,
        key_id: keyId,
        order: rzOrder,
        keyId,
        computedTotal: amountInRupees,
      });
    } catch (err) {
      return res.status(400).json({
        success: false,
        error: err?.error?.description || err.message || "Failed to initialize Razorpay order.",
      });
    }
  }
);

router.post("/verify-payment", async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body || {};
  const { keySecret } = await getRazorpayCredentials();
  if (!keySecret) {
    return res.status(503).json({ success: false, error: "Razorpay secret is not configured." });
  }
  const valid = verifyRazorpaySignature(
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    keySecret
  );
  if (!valid) {
    return res.status(400).json({ success: false, verified: false, error: "Invalid payment signature." });
  }
  if (isDbConfigured() && orderId) {
    try {
      await db.execute(
        "UPDATE payments SET gateway_payment_id = ?, gateway_signature = ?, status = 'captured' WHERE order_id = ?",
        [razorpay_payment_id, razorpay_signature, orderId]
      );
      await db.execute(
        "UPDATE orders SET payment_status = 'PAID', status = 'confirmed' WHERE id = ?",
        [orderId]
      );
    } catch {
      // ignore if order is created immediately after verification
    }
  }
  return res.json({ success: true, verified: true });
});

// ============================================================================
// IMAGE STORAGE, UPLOAD, CACHING & SSRF-SAFE PROXY
// ============================================================================

const SAFE_RASTER_MIMES = {
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  heif: "image/heif",
};

function sanitizeUploadSubdir(rawFolder) {
  return String(rawFolder || "")
    .replace(/\\/g, "/")
    .replace(/[^a-zA-Z0-9/_-]/g, "")
    .replace(/\.\./g, "")
    .replace(/^\/+|\/+$/g, "");
}

function normalizeUploadRelativePosix(rawPath) {
  if (!rawPath || typeof rawPath !== "string") return null;
  let decoded = rawPath;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    return null;
  }
  if (decoded.includes("\0") || decoded.includes("\\")) return null;
  const trimmed = decoded.replace(/^\/+/, "").trim();
  if (!trimmed) return null;
  const segments = trimmed.split("/").filter(Boolean);
  if (segments.length === 0) return null;
  for (const seg of segments) {
    if (seg === "." || seg === ".." || seg.startsWith(".") || !/^[a-zA-Z0-9._-]+$/.test(seg)) {
      return null;
    }
  }
  return segments.join("/");
}

async function persistUploadedMedia({ relPathPosix, mimeType, buffer, uploadedBy = "admin" }) {
  const uploadsRoot = getUploadsDir();
  const destPath = resolveSafeUploadPath(uploadsRoot, relPathPosix);
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.writeFileSync(destPath, buffer);

  // Also mirror into public/uploads (if distinct) and dist/uploads when production build directory exists
  const extraRoots = [path.resolve(process.cwd(), "public/uploads")];
  const distDir = path.resolve(process.cwd(), "dist");
  if (fs.existsSync(distDir)) {
    extraRoots.push(path.resolve(distDir, "uploads"));
  }
  for (const extraRoot of extraRoots) {
    if (extraRoot === uploadsRoot) continue;
    try {
      const mirrorDest = resolveSafeUploadPath(extraRoot, relPathPosix);
      fs.mkdirSync(path.dirname(mirrorDest), { recursive: true });
      fs.writeFileSync(mirrorDest, buffer);
    } catch {
      // non-fatal mirror error
    }
  }

  let persistedInDatabase = false;
  if (isDbConfigured() && !isDbInCooldown()) {
    const upsertMediaRow = async (blobBuf, blobMime) => {
      const sha256 = crypto.createHash("sha256").update(blobBuf).digest("hex");
      await db.execute(
        `INSERT INTO uploaded_media (relative_path, mime_type, size_bytes, sha256, data_blob, uploaded_by)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           mime_type = VALUES(mime_type),
           size_bytes = VALUES(size_bytes),
           sha256 = VALUES(sha256),
           data_blob = VALUES(data_blob),
           uploaded_by = VALUES(uploaded_by)`,
        [relPathPosix, blobMime, blobBuf.length, sha256, blobBuf, String(uploadedBy || "admin").slice(0, 191)]
      );
    };

    try {
      const ready = await ensureDatabaseSchema();
      if (ready) {
        try {
          await upsertMediaRow(buffer, mimeType);
          markDbReachable();
          persistedInDatabase = true;
        } catch (insertErr) {
          const isPacketTooLarge =
            insertErr?.code === "ER_NET_PACKET_TOO_LARGE" ||
            insertErr?.errno === 1153 ||
            /max_allowed_packet|packet.*too.*large/i.test(insertErr?.message || "");
          if (isPacketTooLarge) {
            // Disk keeps the 100% untouched original file; DB stores a high-res backup within packet limits
            const sharpFn = await getSharp();
            if (sharpFn) {
              const isPngLike = mimeType === "image/png" || mimeType === "image/webp" || mimeType === "image/avif";
              const pipeline = sharpFn(buffer)
                .rotate()
                .resize({ width: 2048, height: 2048, fit: "inside", withoutEnlargement: true });
              const compactBuf = isPngLike
                ? await pipeline.webp({ quality: 92 }).toBuffer()
                : await pipeline.jpeg({ quality: 92, mozjpeg: true }).toBuffer();
              if (compactBuf && compactBuf.length > 0 && compactBuf.length < buffer.length) {
                await upsertMediaRow(compactBuf, isPngLike ? "image/webp" : "image/jpeg");
                markDbReachable();
                persistedInDatabase = true;
              }
            }
          } else {
            throw insertErr;
          }
        }
      }
    } catch (err) {
      if (isDbConnectionError(err)) {
        markDbUnreachable(err);
      } else {
        console.warn("[uploaded_media] persist notice:", err?.message || err);
      }
    }
  }
  return { destPath, persistedInDatabase };
}

async function readUploadedMediaFromDb(relPathPosix, req = null) {
  if (
    process.env.NODE_ENV === "test" &&
    typeof req?.app?.locals?.testUploadedMediaResolver === "function"
  ) {
    return await req.app.locals.testUploadedMediaResolver(relPathPosix);
  }
  if (!isDbConfigured() || isDbInCooldown()) return null;
  try {
    const ready = await ensureDatabaseSchema();
    if (!ready) return null;
    const [rows] = await db.execute(
      "SELECT mime_type, data_blob FROM uploaded_media WHERE relative_path = ? LIMIT 1",
      [relPathPosix]
    );
    markDbReachable();
    if (Array.isArray(rows) && rows[0]?.data_blob) {
      return rows[0];
    }
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable(err);
    }
  }
  return null;
}

export async function serveUploadedMediaFallback(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return res.status(404).end();
  }
  const relPathPosix = normalizeUploadRelativePosix(req.path);
  if (!relPathPosix) {
    return res.status(404).end();
  }

  try {
    const row = await readUploadedMediaFromDb(relPathPosix, req);
    if (!row || !row.data_blob) {
      return res.status(404).end();
    }
    const buf = Buffer.isBuffer(row.data_blob) ? row.data_blob : Buffer.from(row.data_blob);
    if (!buf || buf.length === 0) {
      return res.status(404).end();
    }

    let resolvedMime = "";
    if (relPathPosix.toLowerCase().endsWith(".pdf")) {
      if (!isValidPdfBuffer(buf)) return res.status(404).end();
      resolvedMime = "application/pdf";
    } else {
      const meta = await detectImageMetadata(buf);
      resolvedMime = meta?.format ? SAFE_RASTER_MIMES[meta.format] || "" : "";
      if (!resolvedMime) return res.status(404).end();
    }

    // Write-through hydrate back onto Hostinger disk so subsequent hits use express.static
    try {
      const uploadsRoot = getUploadsDir();
      const destPath = resolveSafeUploadPath(uploadsRoot, relPathPosix);
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.writeFileSync(destPath, buf);
    } catch {
      // ignore disk hydration failures
    }

    res.setHeader("Content-Type", resolvedMime);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.setHeader("Cache-Control", "public, max-age=31536000");
    return res.status(200).send(buf);
  } catch {
    return res.status(404).end();
  }
}

router.post("/upload-image", requireAdmin(), async (req, res) => {
  try {
    const { base64Data, dataUrl, filename, folder, prefix } = req.body || {};
    const rawInput = base64Data || dataUrl;
    if (!rawInput || typeof rawInput !== "string") {
      return res.status(400).json({ success: false, error: "base64Data or dataUrl is required." });
    }
    const rawBase64 = rawInput.includes(",") ? rawInput.split(",")[1] : rawInput;
    const buffer = Buffer.from(rawBase64, "base64");
    if (buffer.length === 0 || buffer.length > 16 * 1024 * 1024) {
      return res.status(400).json({ success: false, error: "Image must be between 1B and 16MB." });
    }

    // Verify exact image bytes safely without re-encoding or quality loss
    const metadata = await detectImageMetadata(buffer);
    const mimeType = metadata?.format ? SAFE_RASTER_MIMES[metadata.format] : "";
    if (!metadata?.format || !mimeType) {
      return res.status(400).json({ success: false, error: "Invalid image format." });
    }

    const safeSubdir = sanitizeUploadSubdir(folder || prefix);
    const safeBase =
      String(filename || "img")
        .replace(/\.[^/.]+$/, "")
        .replace(/[^a-zA-Z0-9_-]/g, "")
        .slice(0, 64) || "img";
    const uniqueSuffix = `${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}`;
    const ext =
      metadata.format === "png"
        ? ".png"
        : metadata.format === "webp"
        ? ".webp"
        : metadata.format === "gif"
        ? ".gif"
        : metadata.format === "avif"
        ? ".avif"
        : ".jpg";
    const finalFileName = `${safeBase}-${uniqueSuffix}${ext}`;
    const relPathPosix = safeSubdir ? `${safeSubdir}/${finalFileName}` : finalFileName;

    const { persistedInDatabase } = await persistUploadedMedia({
      relPathPosix,
      mimeType,
      buffer,
      uploadedBy: req.adminAuth?.user?.email || "admin",
    });

    const webPath = `/uploads/${relPathPosix}`;
    return res.json({
      success: true,
      url: webPath,
      imageUrl: webPath,
      storedOnHostinger: true,
      persistedInDatabase,
      mimeType,
      sizeBytes: buffer.length,
    });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message || "Upload failed." });
  }
});

const REMOTE_IMAGE_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "image/webp,image/png,image/jpeg,image/avif,image/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9",
};

router.post("/cache-image-url", requireAdmin(), async (req, res) => {
  try {
    const response = await fetchWithSsrfGuard(req.body?.url, {
      signal: AbortSignal.timeout(12000),
      headers: REMOTE_IMAGE_HEADERS,
    });
    if (!response.ok) {
      return res.status(400).json({ success: false, error: `Remote image HTTP ${response.status}` });
    }
    const buf = Buffer.from(await response.arrayBuffer());
    if (buf.length === 0 || buf.length > 16 * 1024 * 1024) {
      return res.status(400).json({ success: false, error: "Invalid remote image size." });
    }
    const meta = await detectImageMetadata(buf);
    const mimeType = meta?.format ? SAFE_RASTER_MIMES[meta.format] : "";
    if (!meta?.format || !mimeType) {
      return res.status(400).json({ success: false, error: "Downloaded URL is not a valid raster image." });
    }
    const ext =
      meta.format === "png"
        ? ".png"
        : meta.format === "webp"
        ? ".webp"
        : meta.format === "gif"
        ? ".gif"
        : meta.format === "avif"
        ? ".avif"
        : ".jpg";
    const baseHint =
      String(req.body?.filenameHint || "cached").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) ||
      "cached";
    const uniqueSuffix = `${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}`;
    const finalName = `${baseHint}-${uniqueSuffix}${ext}`;
    const safeSubdir = sanitizeUploadSubdir(req.body?.folder || req.body?.prefix);
    const relPathPosix = safeSubdir ? `${safeSubdir}/${finalName}` : finalName;

    const { persistedInDatabase } = await persistUploadedMedia({
      relPathPosix,
      mimeType,
      buffer: buf,
      uploadedBy: req.adminAuth?.user?.email || "admin",
    });

    const webPath = `/uploads/${relPathPosix}`;
    return res.json({
      success: true,
      url: webPath,
      localUrl: webPath,
      storedOnHostinger: true,
      persistedInDatabase,
    });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

const GALLERY_IMAGE_REGEX = /\.(jpg|jpeg|png|webp|gif|avif|ico)$/i;

function getUploadSearchRoots() {
  return Array.from(
    new Set([
      getUploadsDir(),
      path.resolve(process.cwd(), "public/uploads"),
      path.resolve(process.cwd(), "dist/uploads"),
      path.resolve(process.cwd(), "uploads"),
    ])
  );
}

// List images currently held on Hostinger /uploads disk + MariaDB uploaded_media + built-in /assets
function walkUploadFiles(rootDir, currentDir = rootDir) {
  const results = [];
  if (!fs.existsSync(currentDir)) return results;
  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkUploadFiles(rootDir, full));
    } else if (entry.isFile() && GALLERY_IMAGE_REGEX.test(entry.name)) {
      const stat = fs.statSync(full);
      const rel = path.relative(rootDir, full).split(path.sep).join("/");
      const folder = rel.includes("/") ? rel.split("/")[0] : "general";
      results.push({
        url: `/uploads/${rel}`,
        relativePath: rel,
        fileName: entry.name,
        folder,
        sizeBytes: stat.size,
        updatedAt: stat.mtime.toISOString(),
        onDisk: true,
        persistedInDatabase: false,
        deletable: true,
        sourceType: "upload",
      });
    }
  }
  return results;
}

function listSiteAssetImages() {
  const results = [];
  const seenUrls = new Set();
  for (const assetsDir of [
    path.resolve(process.cwd(), "public/assets"),
    path.resolve(process.cwd(), "dist/assets"),
  ]) {
    if (!fs.existsSync(assetsDir)) continue;
    for (const entry of fs.readdirSync(assetsDir, { withFileTypes: true })) {
      if (!entry.isFile() || !/\.(jpg|jpeg|png|webp|gif|avif)$/i.test(entry.name)) continue;
      const url = `/assets/${entry.name}`;
      if (seenUrls.has(url)) continue;
      seenUrls.add(url);
      const full = path.join(assetsDir, entry.name);
      const stat = fs.statSync(full);
      results.push({
        url,
        relativePath: `assets/${entry.name}`,
        fileName: entry.name,
        folder: "site-assets",
        sizeBytes: stat.size,
        updatedAt: stat.mtime.toISOString(),
        onDisk: true,
        persistedInDatabase: false,
        deletable: true,
        sourceType: "asset",
      });
    }
  }
  return results;
}

router.get("/uploads/list", requireAdmin(), async (_req, res) => {
  try {
    const byUrl = new Map();
    for (const root of getUploadSearchRoots()) {
      for (const item of walkUploadFiles(root)) {
        const prev = byUrl.get(item.url);
        if (!prev) {
          byUrl.set(item.url, item);
        } else {
          byUrl.set(item.url, {
            ...prev,
            sizeBytes: Math.max(prev.sizeBytes || 0, item.sizeBytes || 0),
            onDisk: true,
          });
        }
      }
    }

    if (isDbConfigured() && !isDbInCooldown()) {
      try {
        const ready = await ensureDatabaseSchema();
        if (ready) {
          const [rows] = await db.execute(
            "SELECT relative_path, mime_type, size_bytes, updated_at FROM uploaded_media ORDER BY updated_at DESC LIMIT 500"
          );
          markDbReachable();
          for (const row of Array.isArray(rows) ? rows : []) {
            const rel = String(row.relative_path || "").replace(/^\/+/, "");
            if (!rel || !GALLERY_IMAGE_REGEX.test(rel)) continue;
            const url = `/uploads/${rel}`;
            const updatedIso =
              row.updated_at instanceof Date
                ? row.updated_at.toISOString()
                : String(row.updated_at || new Date().toISOString());
            const existing = byUrl.get(url);
            const fileName = rel.split("/").pop() || rel;
            const folder = rel.includes("/") ? rel.split("/")[0] : "general";
            byUrl.set(url, {
              url,
              relativePath: rel,
              fileName,
              folder,
              sizeBytes: Number(row.size_bytes || existing?.sizeBytes || 0),
              updatedAt: existing?.updatedAt || updatedIso,
              onDisk: Boolean(existing?.onDisk),
              persistedInDatabase: true,
              deletable: true,
              sourceType: "upload",
            });
          }
        }
      } catch (err) {
        if (isDbConnectionError(err)) markDbUnreachable(err);
      }
    }

    for (const assetItem of listSiteAssetImages()) {
      if (!byUrl.has(assetItem.url)) {
        byUrl.set(assetItem.url, assetItem);
      }
    }

    const files = Array.from(byUrl.values()).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
    return res.json({
      success: true,
      count: files.length,
      uploadsDir: "/uploads",
      files: files.slice(0, 500),
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

async function purgeDeletedImageUrlFromStore(deletedUrl, updatedBy = "admin") {
  const deletedBase = stripImageUrlQuery(deletedUrl);
  if (!deletedBase) return { scrubbedProducts: 0, scrubbedContent: false };

  const runtimeResult = purgeImageUrlFromRuntimeStore(deletedBase);
  let scrubbedProducts = runtimeResult.scrubbedProducts;
  let scrubbedContent = runtimeResult.scrubbedContent;

  if (!isDbConfigured() || isDbInCooldown()) {
    return { scrubbedProducts, scrubbedContent };
  }

  try {
    const ready = await ensureDatabaseSchema();
    if (!ready) return { scrubbedProducts, scrubbedContent };

    const likePattern = `${deletedBase}?%`;
    await db.execute(
      "DELETE FROM product_images WHERE image_path = ? OR image_path LIKE ?",
      [deletedBase, likePattern]
    );
    await db.execute(
      "UPDATE product_variants SET image_path = '' WHERE image_path = ? OR image_path LIKE ?",
      [deletedBase, likePattern]
    );

    const dbProducts = await fetchAllProductsFromDb({ includeInactive: true });
    const changedProducts = [];
    dbProducts.forEach((p, idx) => {
      const scrubbed = scrubImageUrlFromProduct(p, deletedBase);
      if (scrubbed.changed) {
        changedProducts.push({ product: scrubbed.product, sortOrder: idx + 1 });
      }
    });

    if (changedProducts.length > 0) {
      await withTransaction(async (conn) => {
        for (const entry of changedProducts) {
          await upsertSingleProductTx(conn, entry.product, entry.sortOrder);
        }
      });
      scrubbedProducts = Math.max(scrubbedProducts, changedProducts.length);
    }

    const cms = await getSetting("cms_page_content", null);
    if (cms && typeof cms === "object") {
      const cmsRes = scrubImageUrlFromCmsObject(cms, deletedBase);
      if (cmsRes.changed) {
        await setSetting("cms_page_content", cmsRes.next, updatedBy);
        scrubbedContent = true;
      }
    }

    const sale = await getSetting("new_year_sale", null);
    if (sale && typeof sale === "object") {
      const saleRes = scrubImageUrlFromCmsObject(sale, deletedBase);
      if (saleRes.changed) {
        await setSetting("new_year_sale", saleRes.next, updatedBy);
        scrubbedContent = true;
      }
    }
    markDbReachable();
  } catch (err) {
    if (isDbConnectionError(err)) markDbUnreachable(err);
  }

  return { scrubbedProducts, scrubbedContent };
}

async function handleDeleteUploadedMedia(req, res) {
  const user = req.adminAuth?.user;
  const canDeleteMedia =
    user?.role === "super_admin" ||
    Boolean(user?.permissions?.canEditContent) ||
    Boolean(user?.permissions?.canEditProducts) ||
    Boolean(user?.permissions?.canEditBanners);
  if (!canDeleteMedia) {
    return res.status(403).json({
      success: false,
      error: "Insufficient permissions to delete website gallery images.",
    });
  }

  const rawTarget = String(
    req.body?.url || req.body?.relativePath || req.query?.url || req.query?.relativePath || ""
  ).trim();
  const withoutQuery = stripImageUrlQuery(rawTarget);

  if (!withoutQuery) {
    return res.status(400).json({ success: false, error: "Image url or relativePath is required." });
  }

  const updatedBy = req.adminAuth?.user?.email || "admin";

  // Case 1: Built-in or custom /assets/<filename> static image
  if (/^\/?assets\//i.test(withoutQuery)) {
    let decodedAsset = withoutQuery;
    try {
      decodedAsset = decodeURIComponent(withoutQuery);
    } catch {
      return res.status(400).json({ success: false, error: "Invalid asset image path." });
    }
    if (decodedAsset.includes("\0") || decodedAsset.includes("\\")) {
      return res.status(400).json({ success: false, error: "Invalid asset image path." });
    }
    const strippedAsset = decodedAsset.replace(/^\/?assets\//i, "");
    if (!/^[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp|gif|avif|ico)$/i.test(strippedAsset) || strippedAsset.startsWith(".")) {
      return res.status(400).json({ success: false, error: "Invalid asset image filename." });
    }

    let diskDeletedCount = 0;
    for (const assetsDir of [
      path.resolve(process.cwd(), "public/assets"),
      path.resolve(process.cwd(), "dist/assets"),
    ]) {
      try {
        const targetAssetPath = resolveSafeUploadPath(assetsDir, strippedAsset);
        if (fs.existsSync(targetAssetPath) && fs.statSync(targetAssetPath).isFile()) {
          fs.unlinkSync(targetAssetPath);
          diskDeletedCount += 1;
        }
      } catch {
        // ignore missing directory
      }
    }

    const canonicalAssetUrl = `/assets/${strippedAsset}`;
    const scrubResult = await purgeDeletedImageUrlFromStore(canonicalAssetUrl, updatedBy);
    return res.json({
      success: true,
      deletedUrl: canonicalAssetUrl,
      deletedRelativePath: `assets/${strippedAsset}`,
      sourceType: "asset",
      diskDeletedCount,
      dbDeletedCount: 0,
      ...scrubResult,
    });
  }

  // Case 2: External URL reference tracked in Website Gallery -> purge references from store
  if (/^https?:\/\//i.test(withoutQuery)) {
    try {
      const parsedUrl = new URL(withoutQuery);
      if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
        return res.status(400).json({ success: false, error: "Invalid external image URL." });
      }
    } catch {
      return res.status(400).json({ success: false, error: "Invalid external image URL." });
    }
    const scrubResult = await purgeDeletedImageUrlFromStore(withoutQuery, updatedBy);
    return res.json({
      success: true,
      deletedUrl: withoutQuery,
      deletedRelativePath: withoutQuery,
      sourceType: "external",
      diskDeletedCount: 0,
      dbDeletedCount: 0,
      ...scrubResult,
    });
  }

  // Case 3: Uploaded file under /uploads/...
  const strippedUploads = withoutQuery.replace(/^\/?uploads\//i, "");
  const relPathPosix = normalizeUploadRelativePosix(strippedUploads);
  if (!relPathPosix || !GALLERY_IMAGE_REGEX.test(relPathPosix)) {
    return res.status(400).json({ success: false, error: "Invalid upload image path." });
  }

  let diskDeletedCount = 0;
  for (const root of getUploadSearchRoots()) {
    try {
      const targetPath = resolveSafeUploadPath(root, relPathPosix);
      if (fs.existsSync(targetPath) && fs.statSync(targetPath).isFile()) {
        fs.unlinkSync(targetPath);
        diskDeletedCount += 1;
      }
    } catch {
      // ignore out-of-bounds or missing root
    }
  }

  let dbDeletedCount = 0;
  if (isDbConfigured() && !isDbInCooldown()) {
    try {
      const ready = await ensureDatabaseSchema();
      if (ready) {
        const [result] = await db.execute(
          "DELETE FROM uploaded_media WHERE relative_path = ?",
          [relPathPosix]
        );
        markDbReachable();
        dbDeletedCount = Number(result?.affectedRows || 0);
      }
    } catch (err) {
      if (isDbConnectionError(err)) markDbUnreachable(err);
    }
  }

  const deletedUploadUrl = `/uploads/${relPathPosix}`;
  const scrubResult = await purgeDeletedImageUrlFromStore(deletedUploadUrl, updatedBy);

  return res.json({
    success: true,
    deletedUrl: deletedUploadUrl,
    deletedRelativePath: relPathPosix,
    sourceType: "upload",
    diskDeletedCount,
    dbDeletedCount,
    ...scrubResult,
  });
}

router.post("/uploads/delete", requireAdmin(), handleDeleteUploadedMedia);
router.delete("/uploads/item", requireAdmin(), handleDeleteUploadedMedia);


// ============================================================================
// GENUINE LABORATORY VERIFICATION PDF REPORTS (/uploads/lab-reports)
// ============================================================================

export function isValidPdfBuffer(buf) {
  return Buffer.isBuffer(buf) && buf.length >= 5 && buf.subarray(0, 5).toString("ascii") === "%PDF-";
}

function getLabReportsSearchDirs() {
  return Array.from(
    new Set([
      path.resolve(getUploadsDir(), "lab-reports"),
      path.resolve(process.cwd(), "public/uploads/lab-reports"),
      path.resolve(process.cwd(), "dist/uploads/lab-reports"),
      path.resolve(process.cwd(), "uploads/lab-reports"),
    ])
  );
}

function sanitizeReportSlug(rawSlug) {
  return String(rawSlug || "")
    .trim()
    .toLowerCase()
    .replace(/\.pdf$/i, "")
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 100);
}

function readFirstBytes(filePath, count = 8) {
  const fd = fs.openSync(filePath, "r");
  try {
    const buf = Buffer.alloc(count);
    const bytesRead = fs.readSync(fd, buf, 0, count, 0);
    return buf.subarray(0, bytesRead);
  } finally {
    fs.closeSync(fd);
  }
}

export function findGenuineLabReportFile(slugOrId) {
  const safeKey = sanitizeReportSlug(slugOrId);
  if (!safeKey) return null;

  for (const dir of getLabReportsSearchDirs()) {
    if (!fs.existsSync(dir)) continue;
    try {
      const candidatePath = resolveSafeUploadPath(dir, `${safeKey}.pdf`);
      if (!fs.existsSync(candidatePath)) continue;
      const stat = fs.statSync(candidatePath);
      if (!stat.isFile() || stat.size < 10) continue;
      const head = readFirstBytes(candidatePath, 8);
      if (!isValidPdfBuffer(head)) continue;
      return {
        slug: safeKey,
        filePath: candidatePath,
        fileName: `${safeKey}.pdf`,
        fileSizeBytes: stat.size,
        updatedAt: stat.mtime.toISOString(),
        downloadUrl: `/api/lab-reports/${encodeURIComponent(safeKey)}/download`,
        previewUrl: `/api/lab-reports/${encodeURIComponent(safeKey)}/download?preview=1`,
      };
    } catch {
      // skip unsafe or unreadable path
    }
  }
  return null;
}

function buildLabReportResponse(safeKey, fileInfo, metaMap) {
  const baseCoa = VERIFIED_COA_RECORDS[safeKey] || {};
  const override = metaMap[safeKey] && typeof metaMap[safeKey] === "object" ? metaMap[safeKey] : {};
  const merged = { ...baseCoa, ...override };
  return {
    slug: safeKey,
    available: true,
    fileName: fileInfo.fileName,
    fileSizeBytes: fileInfo.fileSizeBytes,
    updatedAt: fileInfo.updatedAt,
    downloadUrl: fileInfo.downloadUrl,
    previewUrl: fileInfo.previewUrl,
    previewImageUrl: merged.imagePreviewUrl || undefined,
    reportNumber: merged.reportNumber ? String(merged.reportNumber) : undefined,
    batchNumber: merged.batchNumber ? String(merged.batchNumber) : undefined,
    batchSize: merged.batchSize ? String(merged.batchSize) : undefined,
    mfgDate: merged.mfgDate ? String(merged.mfgDate) : undefined,
    expDate: merged.expDate ? String(merged.expDate) : undefined,
    reportDate: merged.reportDate ? String(merged.reportDate) : undefined,
    labName: merged.labName ? String(merged.labName) : undefined,
    labAddress: merged.labAddress ? String(merged.labAddress) : undefined,
    labPhone: merged.labPhone ? String(merged.labPhone) : undefined,
    labEmail: merged.labEmail ? String(merged.labEmail) : undefined,
    reportType: merged.reportType ? String(merged.reportType) : undefined,
    botanicalName: merged.botanicalName ? String(merged.botanicalName) : undefined,
    specification: merged.specification ? String(merged.specification) : undefined,
    coaNote: merged.coaNote ? String(merged.coaNote) : undefined,
    remarks: merged.remarks ? String(merged.remarks) : undefined,
    title: merged.title ? String(merged.title) : undefined,
    productName: merged.productName ? String(merged.productName) : undefined,
    testResults: Array.isArray(merged.testResults) ? merged.testResults : undefined,
  };
}

router.get("/lab-reports", async (_req, res) => {
  try {
    const metaMap = (await getSetting("lab_reports_meta", {})) || {};
    const reportsBySlug = {};

    for (const dir of getLabReportsSearchDirs()) {
      if (!fs.existsSync(dir)) continue;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (!entry.isFile() || !entry.name.toLowerCase().endsWith(".pdf")) continue;
        const safeKey = sanitizeReportSlug(entry.name);
        if (!safeKey || reportsBySlug[safeKey]) continue;
        const found = findGenuineLabReportFile(safeKey);
        if (!found) continue;
        reportsBySlug[safeKey] = buildLabReportResponse(safeKey, found, metaMap);
      }
    }

    if (isDbConfigured() && !isDbInCooldown()) {
      try {
        const ready = await ensureDatabaseSchema();
        if (ready) {
          const [rows] = await db.execute(
            "SELECT relative_path, size_bytes, updated_at FROM uploaded_media WHERE relative_path LIKE 'lab-reports/%.pdf'"
          );
          for (const row of Array.isArray(rows) ? rows : []) {
            const safeKey = sanitizeReportSlug(String(row.relative_path || "").replace(/^lab-reports\//i, ""));
            if (!safeKey || reportsBySlug[safeKey]) continue;
            reportsBySlug[safeKey] = buildLabReportResponse(
              safeKey,
              {
                fileName: `${safeKey}.pdf`,
                fileSizeBytes: Number(row.size_bytes || 0),
                updatedAt:
                  row.updated_at instanceof Date
                    ? row.updated_at.toISOString()
                    : String(row.updated_at || new Date().toISOString()),
                downloadUrl: `/api/lab-reports/${encodeURIComponent(safeKey)}/download`,
                previewUrl: `/api/lab-reports/${encodeURIComponent(safeKey)}/download?preview=1`,
              },
              metaMap
            );
          }
        }
      } catch (err) {
        if (isDbConnectionError(err)) markDbUnreachable(err);
      }
    }

    return res.json({
      success: true,
      reports: reportsBySlug,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get("/lab-reports/:slug/download", async (req, res) => {
  const safeKey = sanitizeReportSlug(req.params.slug);
  if (!safeKey) {
    return res.status(400).json({ success: false, error: "Invalid product identifier." });
  }
  const found = findGenuineLabReportFile(safeKey);
  const isPreview = req.query.preview === "1" || req.query.preview === "true";
  const downloadFilename = `Titan-Shilajit-${safeKey}-Lab-Report.pdf`;

  if (found) {
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader(
      "Content-Disposition",
      `${isPreview ? "inline" : "attachment"}; filename="${downloadFilename}"`
    );
    res.setHeader("Cache-Control", "public, max-age=3600");
    return res.sendFile(found.filePath);
  }

  // Fallback to MariaDB uploaded_media & hydrate to disk if container disk was wiped
  const row = await readUploadedMediaFromDb(`lab-reports/${safeKey}.pdf`, req);
  if (row && row.data_blob) {
    const buf = Buffer.isBuffer(row.data_blob) ? row.data_blob : Buffer.from(row.data_blob);
    if (isValidPdfBuffer(buf)) {
      try {
        const labDir = path.resolve(getUploadsDir(), "lab-reports");
        fs.mkdirSync(labDir, { recursive: true });
        fs.writeFileSync(resolveSafeUploadPath(labDir, `${safeKey}.pdf`), buf);
      } catch {
        // non-fatal disk hydration failure
      }
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
      res.setHeader(
        "Content-Disposition",
        `${isPreview ? "inline" : "attachment"}; filename="${downloadFilename}"`
      );
      res.setHeader("Cache-Control", "public, max-age=3600");
      return res.send(buf);
    }
  }

  return res.status(404).json({
    success: false,
    available: false,
    error: "Laboratory report PDF has not been uploaded for this product yet.",
  });
});

router.post("/lab-reports/upload", requireAdmin(), async (req, res) => {
  try {
    const { slug, base64Data, dataUrl, batchNumber, reportDate, labName, title, productName } = req.body || {};
    const safeKey = sanitizeReportSlug(slug);
    const rawInput = base64Data || dataUrl;
    if (!safeKey || !rawInput || typeof rawInput !== "string") {
      return res.status(400).json({ success: false, error: "Valid product slug and PDF file data are required." });
    }
    const rawBase64 = rawInput.includes(",") ? rawInput.split(",")[1] : rawInput;
    const buffer = Buffer.from(rawBase64, "base64");
    if (buffer.length < 10 || buffer.length > 16 * 1024 * 1024) {
      return res.status(400).json({ success: false, error: "PDF file must be between 10B and 16MB." });
    }
    if (!isValidPdfBuffer(buffer)) {
      return res.status(400).json({ success: false, error: "Invalid PDF file signature. Only genuine PDF documents are accepted." });
    }

    const { persistedInDatabase } = await persistUploadedMedia({
      relPathPosix: `lab-reports/${safeKey}.pdf`,
      mimeType: "application/pdf",
      buffer,
      uploadedBy: req.adminAuth?.user?.email || "admin",
    });

    const metaEntry = {
      batchNumber: batchNumber ? String(batchNumber).trim().slice(0, 80) : undefined,
      reportDate: reportDate ? String(reportDate).trim().slice(0, 60) : undefined,
      labName: labName ? String(labName).trim().slice(0, 160) : undefined,
      title: title ? String(title).trim().slice(0, 180) : undefined,
      productName: productName ? String(productName).trim().slice(0, 180) : undefined,
      updatedAt: new Date().toISOString(),
    };

    if (isDbConfigured() && !isDbInCooldown()) {
      try {
        const existing = (await getSetting("lab_reports_meta", {})) || {};
        await setSetting(
          "lab_reports_meta",
          { ...existing, [safeKey]: metaEntry },
          req.adminAuth?.user?.email || "admin"
        );
      } catch {
        // non-fatal if metadata cache isn't persisted yet
      }
    }

    return res.json({
      success: true,
      slug: safeKey,
      available: true,
      persistedInDatabase,
      fileName: `${safeKey}.pdf`,
      fileSizeBytes: buffer.length,
      downloadUrl: `/api/lab-reports/${encodeURIComponent(safeKey)}/download`,
      previewUrl: `/api/lab-reports/${encodeURIComponent(safeKey)}/download?preview=1`,
      ...metaEntry,
    });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message || "Lab report upload failed." });
  }
});

// ============================================================================
// GOOGLE SHEETS ORDER TRACKING CONFIG (Non-secret sheet link & tab metadata)
// ============================================================================

router.get("/google-sheet/config", requireAdmin(), async (_req, res) => {
  const stored = await getSetting("google_sheets_order_tracker", null);
  return res.json({
    success: true,
    config: stored || null,
  });
});

router.put("/google-sheet/config", requireAdmin("canEditContent"), async (req, res) => {
  const body = req.body || {};
  const spreadsheetId = String(body.spreadsheetId || "").trim().slice(0, 160);
  if (!spreadsheetId) {
    return res.status(400).json({ success: false, error: "spreadsheetId is required." });
  }
  const config = {
    spreadsheetId,
    spreadsheetUrl: String(
      body.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`
    ).slice(0, 512),
    spreadsheetTitle: String(body.spreadsheetTitle || "Titan Shilajit Order Tracker").slice(0, 200),
    sheetName: String(body.sheetName || "").slice(0, 120),
    lastSyncedAt: body.lastSyncedAt ? String(body.lastSyncedAt).slice(0, 64) : new Date().toISOString(),
    connectedEmail: body.connectedEmail ? String(body.connectedEmail).slice(0, 191) : "",
  };
  if (!isDbConfigured() || isDbInCooldown()) {
    return res.json({ success: true, config, persistedLocalOnly: true });
  }
  try {
    await setSetting("google_sheets_order_tracker", config, req.adminAuth.user.email);
    return res.json({ success: true, config });
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable();
      return res.json({ success: true, config, persistedLocalOnly: true });
    }
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get("/proxy-image", rateLimit({ windowMs: 60_000, max: 120, keyPrefix: "imgp" }), async (req, res) => {
  try {
    const response = await fetchWithSsrfGuard(req.query.url, {
      signal: AbortSignal.timeout(10000),
      headers: REMOTE_IMAGE_HEADERS,
    });
    if (!response.ok) {
      return res.status(404).end();
    }
    const buf = Buffer.from(await response.arrayBuffer());
    if (buf.length === 0 || buf.length > 10 * 1024 * 1024) {
      return res.status(413).end();
    }

    const meta = await detectImageMetadata(buf);
    const resolvedCt = meta?.format ? SAFE_RASTER_MIMES[meta.format] : "";
    if (!resolvedCt) {
      return res.status(415).end();
    }

    res.setHeader("Content-Type", resolvedCt);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
    res.setHeader("Cache-Control", "public, max-age=86400");
    return res.send(buf);
  } catch {
    return res.status(400).end();
  }
});

// ============================================================================
// WELLNESS ASSESSMENT (Server-side Gemini integration)
// ============================================================================

router.post(
  "/assessment",
  rateLimit({ windowMs: 60_000, max: 15, keyPrefix: "assess" }),
  async (req, res) => {
    const form = req.body || {};
    const isRestricted = Boolean(
      form.isPregnantOrBreastfeeding ||
        form.isUnderMedicalTreatment ||
        form.takesPrescriptionMedication ||
        form.hasDiagnosedMedicalCondition ||
        form.hasIngredientAllergies
    );

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && !apiKey.startsWith("MY_")) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const result = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: `Analyze this adult wellness profile and return a helpful, conservative Ayurvedic routine recommendation referencing ONLY Titan Pure Himalayan Shilajit Resin or Titan Shilajit Honey Sticks (Classic Honey, Dark Chocolate, Strawberry). Restricted medical flag: ${isRestricted}. Profile: ${JSON.stringify(
            form
          )}`,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                primaryGoal: { type: Type.STRING },
                lifestyleSummary: { type: Type.STRING },
                suggestedProduct: { type: Type.STRING },
                productSlug: { type: Type.STRING },
                whyThisFits: { type: Type.STRING },
                approvedServing: { type: Type.STRING },
                approvedTiming: { type: Type.STRING },
                consistencyDuration: { type: Type.STRING },
                whatYouMayNotice: { type: Type.STRING },
                safetyAdvisory: { type: Type.STRING },
              },
            },
          },
        });
        const parsed = JSON.parse(result.text || "{}");
        return res.json({
          ...parsed,
          isSafetyRestricted: isRestricted,
          suggestedRoutine: [
            {
              time: "Morning",
              action: parsed.approvedTiming || "Lukewarm water/milk mix",
              details: parsed.approvedServing || "250mg–500mg pea-sized portion or 1 Honey Stick",
            },
          ],
        });
      } catch {
        // fallback cleanly
      }
    }

    const activeLifestyle = form.lifestyle === "Athlete / Gym" || form.lifestyle === "Very Active";
    return res.json({
      primaryGoal: (form.wellnessGoals && form.wellnessGoals[0]) || "Cellular Vitality & Stamina",
      lifestyleSummary: `${form.lifestyle || "Moderately Active"} wellness routine`,
      suggestedProduct: activeLifestyle
        ? "Titan Pure Himalayan Shilajit Resin"
        : "Titan Shilajit Honey Sticks — Classic Honey",
      productSlug: activeLifestyle ? "titan-shilajit-resin" : "titan-honey-sticks-classic",
      whyThisFits: activeLifestyle
        ? "High-altitude 70%+ fulvic acid gold-grade resin supports cellular ATP recovery and endurance."
        : "Single-serve 600mg purified Shilajit honey sticks provide effortless daily mineral vitality on the go.",
      suggestedRoutine: [
        {
          time: "Morning Ritual",
          action: "Dissolve in lukewarm water, milk, or green tea",
          details: activeLifestyle
            ? "Scoop a pea-sized portion (250mg–500mg) using the included steel spoon."
            : "Tear open one 10g Honey Stick directly or stir into warm tea.",
        },
      ],
      approvedServing: activeLifestyle ? "250mg–500mg daily" : "1 Stick (600mg Shilajit)",
      approvedTiming: "Morning or 30 mins pre-workout",
      consistencyDuration: "60–90 days consistent routine",
      whatYouMayNotice: "Balanced daily stamina, clearer morning alertness, and smoother recovery.",
      safetyAdvisory: isRestricted
        ? "Consult your physician prior to starting any dietary supplement due to your medical/pregnancy screening responses."
        : "Do not exceed suggested daily servings. Store in a cool, dry place.",
      isSafetyRestricted: isRestricted,
    });
  }
);

// ============================================================================
// HOSTINGER ADMIN DIAGNOSTICS & ONE-TIME FIRESTORE IMPORT
// ============================================================================

router.get("/hostinger/status", requireAdmin(), async (_req, res) => {
  const ping = await pingDb();
  let counts = { products: 0, orders: 0, users: 0, reviews: 0, coupons: 0, migrations: 0 };
  if (ping.ok) {
    try {
      const [[p], [o], [u], [r], [c], [m]] = await Promise.all([
        db.execute("SELECT COUNT(*) AS cnt FROM products"),
        db.execute("SELECT COUNT(*) AS cnt FROM orders"),
        db.execute("SELECT COUNT(*) AS cnt FROM users"),
        db.execute("SELECT COUNT(*) AS cnt FROM product_reviews"),
        db.execute("SELECT COUNT(*) AS cnt FROM coupons"),
        db.execute("SELECT COUNT(*) AS cnt FROM migration_logs"),
      ]);
      counts = {
        products: Number(p?.[0]?.cnt || 0),
        orders: Number(o?.[0]?.cnt || 0),
        users: Number(u?.[0]?.cnt || 0),
        reviews: Number(r?.[0]?.cnt || 0),
        coupons: Number(c?.[0]?.cnt || 0),
        migrations: Number(m?.[0]?.cnt || 0),
      };
    } catch {
      // ignore if schema not imported yet
    }
  }
  return res.json({
    success: true,
    databaseConnected: ping.ok,
    databaseConfigured: ping.configured,
    counts,
    uploadsDir: "/uploads",
  });
});

router.post("/hostinger/test-mysql", requireAdmin(), async (_req, res) => {
  const ping = await pingDb();
  if (!ping.ok) {
    return res.status(503).json({ success: false, error: ping.reason || "Database unreachable." });
  }
  return res.json({ success: true, message: "Connected to Hostinger MariaDB / MySQL successfully." });
});

router.post("/hostinger/migrate-firestore", requireAdmin("canSyncCloud"), async (_req, res) => {
  try {
    const report = await migrateFirestoreToMariaDb();
    return res.json({ success: true, report });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get("/hostinger/backup-download", requireAdmin("canExportData"), async (_req, res) => {
  if (!isDbConfigured()) {
    return res.status(503).json({ success: false, error: "Database unavailable." });
  }
  try {
    const [products, orders, users] = await Promise.all([
      fetchAllProductsFromDb({ includeInactive: true }),
      fetchFormattedOrders(db),
      db.execute("SELECT id, name, email, phone, orders_count, total_spent, created_at FROM users"),
    ]);
    const payload = {
      exportedAt: new Date().toISOString(),
      source: "hostinger_mariadb",
      products,
      orders,
      users: users[0] || [],
    };
    res.setHeader("Content-Disposition", `attachment; filename="titan-mariadb-backup-${Date.now()}.json"`);
    res.setHeader("Content-Type", "application/json");
    return res.send(JSON.stringify(payload, null, 2));
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ============================================================================
// NEW YEAR & CHRISTMAS SALE CONFIG ENDPOINTS (MariaDB + Persistent Runtime Store)
// ============================================================================

router.get("/sale", async (_req, res) => {
  res.set("Cache-Control", "no-store, max-age=0");
  if (isDbConfigured() && !isDbInCooldown()) {
    try {
      const products = (await fetchAllProductsFromDb()).map((p) => sanitizeSingleProductForStore(p));
      const savedSale = await getSetting("new_year_sale", null);
      if (savedSale) {
        const sanitized = sanitizeSaleConfigForStore(savedSale, products);
        return res.json({ success: true, sale: sanitized });
      }
      const cms = await getSetting("cms_page_content", {});
      if (cms?.newYearSale) {
        const sanitized = sanitizeSaleConfigForStore(cms.newYearSale, products);
        return res.json({ success: true, sale: sanitized });
      }
    } catch (err) {
      if (isDbConnectionError(err)) markDbUnreachable(err);
    }
  }
  return res.json({ success: true, sale: getRuntimeSale(), source: "runtime_store" });
});

router.post("/sale/save", requireAdmin("canEditContent"), async (req, res) => {
  const salePayload = req.body?.sale && typeof req.body.sale === "object" ? req.body.sale : req.body;
  if (!salePayload || typeof salePayload !== "object") {
    return res.status(400).json({ success: false, error: "Invalid New Year Sale payload." });
  }
  const savedRuntime = saveRuntimeSale(salePayload);
  if (isDbConfigured() && !isDbInCooldown()) {
    try {
      const products = (await fetchAllProductsFromDb()).map((p) => sanitizeSingleProductForStore(p));
      const sanitized = sanitizeSaleConfigForStore(salePayload, products);
      await setSetting("new_year_sale", sanitized, req.adminAuth.user.email);
      const existingCms = (await getSetting("cms_page_content", {})) || {};
      await setSetting(
        "cms_page_content",
        { ...existingCms, newYearSale: sanitized },
        req.adminAuth.user.email
      );
      markDbReachable();
      saveRuntimeSale(sanitized);
      return res.json({ success: true, sale: sanitized });
    } catch (err) {
      if (isDbConnectionError(err)) {
        markDbUnreachable(err);
      } else {
        return res.status(500).json({ success: false, error: "Failed to save sale configuration." });
      }
    }
  }
  return res.json({ success: true, sale: savedRuntime, source: "runtime_store" });
});

export default router;

