import express from "express";
import crypto from "crypto";
import { db, isDbConfigured, isDbInCooldown, withTransaction, isDbConnectionError, markDbUnreachable } from "../db.js";
import { requireAdmin, resolveAdminAuth, rateLimit } from "../middleware/auth.js";
import { countCustomerActiveOrders } from "./orders.js";
import {
  isUnusableImageUrl,
  sanitizeSingleProductForStore,
  getRuntimeProducts,
  getRuntimeProductByIdOrSlug,
  saveRuntimeProducts,
  upsertRuntimeProduct,
  deleteRuntimeProduct,
  getRuntimeReviews,
  addRuntimeReview,
} from "../runtimeStore.js";

const router = express.Router();

export const PRODUCT_ID_ALIASES = {
  "titan-resin-20g": "titan-shilajit-resin",
  "titan-resin-10g": "titan-shilajit-resin",
  "titan-honey-classic": "titan-honey-sticks-classic",
  "titan-honey-chocolate": "titan-honey-sticks-dark-chocolate",
  "titan-honey-dark-chocolate": "titan-honey-sticks-dark-chocolate",
  "titan-honey-strawberry": "titan-honey-sticks-strawberry",
  "titan-bundle-ritual": "titan-vitality-ritual-box",
};

export function resolveCanonicalProductIdAlias(rawId) {
  const clean = String(rawId || "").trim();
  if (!clean) return "";
  return PRODUCT_ID_ALIASES[clean.toLowerCase()] || clean;
}

function safeJsonParse(str, fallback) {
  if (!str) return fallback;
  if (typeof str !== "string") return str;
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

export function normalizeRelativeImagePath(url) {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (isUnusableImageUrl(trimmed)) return "";
  const uploadsIdx = trimmed.indexOf("/uploads/");
  if (uploadsIdx !== -1) {
    return trimmed.slice(uploadsIdx);
  }
  return trimmed;
}

export function mapDbProductRow(row, variants = [], images = []) {
  const productVariants = variants
    .filter((v) => v.product_id === row.id)
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
    .map((v) => ({
      id: v.pack_key,
      name: v.name,
      label: v.label || v.name,
      quantityText: v.quantity_text,
      price: Number(v.price),
      mrp: Number(v.mrp || v.price),
      discount: v.discount_label || undefined,
      savings: v.savings_label || undefined,
      badge: v.badge || undefined,
      image: normalizeRelativeImagePath(v.image_path || ""),
      isPopular: Boolean(v.is_popular),
    }));

  const productImages = images
    .filter((img) => img.product_id === row.id)
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

  const bannerImg = productImages.find((i) => i.role === "banner")?.image_path || "";
  const trialImg = productImages.find((i) => i.role === "trial")?.image_path || "";
  const popularImg = productImages.find((i) => i.role === "popular")?.image_path || "";
  const galleryList = productImages
    .map((i) => normalizeRelativeImagePath(i.image_path))
    .filter(Boolean);

  const storedHp = safeJsonParse(row.homepage_images_json, {});
  const hasStoredGallery = Array.isArray(storedHp.galleryImages);
  const storedGallery = hasStoredGallery
    ? storedHp.galleryImages.map(normalizeRelativeImagePath).filter(Boolean)
    : [];

  const coverUrl = normalizeRelativeImagePath(storedHp.coverImage || bannerImg || storedGallery[0] || galleryList[0] || "");
  const trialUrl = normalizeRelativeImagePath(storedHp.trialImage || trialImg || productVariants[0]?.image || "");
  const popularUrl = normalizeRelativeImagePath(storedHp.popularImage || popularImg || productVariants[1]?.image || "");

  const effectiveGalleryBase =
    hasStoredGallery && storedGallery.length > 0
      ? storedGallery
      : galleryList;
  const effectiveGallery = coverUrl
    ? [coverUrl, ...effectiveGalleryBase.filter((u) => u !== coverUrl)]
    : effectiveGalleryBase;

  const homepageImages = {
    coverImage: coverUrl,
    trialImage: trialUrl,
    popularImage: popularUrl,
    galleryImages: effectiveGallery,
    customBadge: storedHp.customBadge || undefined,
  };

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    categoryLabel: row.category_label,
    tagline: row.tagline || "",
    shortDescription: row.short_description || "",
    description: row.description || "",
    price: Number(row.price),
    mrp: Number(row.mrp || row.price),
    discount: row.discount_label || undefined,
    size: row.size_label || "",
    servings: row.servings_label || "",
    rating: Number(row.rating || 4.9),
    reviewCount: Number(row.review_count || 0),
    inStock: Boolean(row.in_stock) && Number(row.stock_qty ?? 0) > 0,
    stockQty: Number(row.stock_qty ?? 0),
    badgeTag: row.badge_tag || undefined,
    image: coverUrl || effectiveGallery[0] || "",
    images: effectiveGallery.length > 0 ? effectiveGallery : [coverUrl].filter(Boolean),
    homepageImages,
    packs: productVariants,
    origin: row.origin || "",
    elevation: row.elevation || "",
    fulvicAcidContent: row.fulvic_acid_content || "",
    ingredients: safeJsonParse(row.ingredients_json, []),
    benefits: safeJsonParse(row.benefits_json, []),
    usage: safeJsonParse(row.usage_json, []),
    qualityNotes: safeJsonParse(row.quality_notes_json, []),
    safetyNotes: row.safety_notes ?? row.return_policy ?? "",
    returnPolicy: row.return_policy ?? row.safety_notes ?? "",
    isActive: Boolean(row.is_active),
  };
}

export async function fetchAllProductsFromDb({ includeInactive = false, category = null } = {}) {
  let sql = `
    SELECT p.*, COALESCE(inv.stock_qty, p.stock_qty) AS effective_stock_qty
    FROM products p
    LEFT JOIN (
      SELECT product_id, MAX(stock_qty) AS stock_qty
      FROM inventory
      GROUP BY product_id
    ) inv ON inv.product_id = p.id
    WHERE 1=1
  `;
  const params = [];
  if (!includeInactive) {
    sql += " AND p.is_active = 1";
  }
  if (category && category !== "all") {
    sql += " AND p.category = ?";
    params.push(String(category));
  }
  sql += " ORDER BY p.sort_order ASC, p.created_at ASC";

  const [productRows] = await db.execute(sql, params);
  if (!Array.isArray(productRows) || productRows.length === 0) {
    return [];
  }

  const [variantRows] = await db.execute(
    "SELECT * FROM product_variants WHERE is_active = 1 ORDER BY sort_order ASC, id ASC"
  );
  const [imageRows] = await db.execute(
    "SELECT * FROM product_images ORDER BY sort_order ASC, id ASC"
  );

  return productRows.map((row) =>
    mapDbProductRow(
      { ...row, stock_qty: row.effective_stock_qty ?? row.stock_qty },
      Array.isArray(variantRows) ? variantRows : [],
      Array.isArray(imageRows) ? imageRows : []
    )
  );
}

export async function upsertSingleProductTx(conn, p, sortOrder = 0) {
  const id = String(p.id || p.slug || `prod-${crypto.randomUUID()}`).trim().slice(0, 120);
  const slug = String(p.slug || id).trim().slice(0, 140);
  const name = String(p.name || "").trim().slice(0, 255);
  if (!name) throw new Error("Product name is required.");

  const category = String(p.category || "resin").trim().slice(0, 64);
  const categoryLabel =
    p.categoryLabel ||
    (category === "resin" ? "PURE RESIN" : category === "honey-sticks" ? "HONEY STICK" : "RITUAL BUNDLE");

  const price = Number(p.price ?? p.packs?.[0]?.price ?? 0);
  const mrp = Number(p.mrp ?? p.packs?.[0]?.mrp ?? price);
  const stockQty = Math.max(0, Math.floor(Number(p.stockQty ?? 50)));
  const inStock = p.inStock === false || stockQty <= 0 ? 0 : 1;

  const hp = p.homepageImages || {};
  const gallerySource = Array.isArray(p.images)
    ? p.images
    : Array.isArray(hp.galleryImages)
    ? hp.galleryImages
    : [];
  const normalizedGallery = gallerySource.map(normalizeRelativeImagePath).filter(Boolean);
  const rawCover = p.image || hp.coverImage || p.images?.[0] || "";
  const rawTrial = p.packs?.[0]?.image || hp.trialImage || p.images?.[1] || "";
  const rawPopular = p.packs?.[1]?.image || hp.popularImage || p.images?.[2] || "";

  const normalizedHp = {
    coverImage: normalizeRelativeImagePath(rawCover),
    trialImage: normalizeRelativeImagePath(rawTrial),
    popularImage: normalizeRelativeImagePath(rawPopular),
    galleryImages: normalizedGallery,
    customBadge: hp.customBadge || undefined,
  };

  await conn.execute(
    `INSERT INTO products (
      id, slug, name, category, category_label, tagline, short_description, description,
      price, mrp, discount_label, size_label, servings_label, rating, review_count,
      in_stock, stock_qty, badge_tag, origin, elevation, fulvic_acid_content,
      return_policy, safety_notes, ingredients_json, benefits_json, usage_json,
      quality_notes_json, homepage_images_json, is_active, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      slug = VALUES(slug),
      name = VALUES(name),
      category = VALUES(category),
      category_label = VALUES(category_label),
      tagline = VALUES(tagline),
      short_description = VALUES(short_description),
      description = VALUES(description),
      price = VALUES(price),
      mrp = VALUES(mrp),
      discount_label = VALUES(discount_label),
      size_label = VALUES(size_label),
      servings_label = VALUES(servings_label),
      rating = VALUES(rating),
      review_count = VALUES(review_count),
      in_stock = VALUES(in_stock),
      stock_qty = VALUES(stock_qty),
      badge_tag = VALUES(badge_tag),
      origin = VALUES(origin),
      elevation = VALUES(elevation),
      fulvic_acid_content = VALUES(fulvic_acid_content),
      return_policy = VALUES(return_policy),
      safety_notes = VALUES(safety_notes),
      ingredients_json = VALUES(ingredients_json),
      benefits_json = VALUES(benefits_json),
      usage_json = VALUES(usage_json),
      quality_notes_json = VALUES(quality_notes_json),
      homepage_images_json = VALUES(homepage_images_json),
      is_active = VALUES(is_active),
      sort_order = VALUES(sort_order)`,
    [
      id,
      slug,
      name,
      category,
      categoryLabel,
      String(p.tagline || ""),
      String(p.shortDescription || ""),
      String(p.description || ""),
      price,
      mrp,
      String(p.discount || ""),
      String(p.size || ""),
      String(p.servings || ""),
      Number(p.rating ?? 4.9),
      Math.max(0, Math.floor(Number(p.reviewCount ?? 0))),
      inStock,
      stockQty,
      String(p.badgeTag || ""),
      String(p.origin || ""),
      String(p.elevation || ""),
      String(p.fulvicAcidContent || ""),
      String(p.safetyNotes !== undefined ? p.safetyNotes : p.returnPolicy || ""),
      String(p.safetyNotes !== undefined ? p.safetyNotes : p.returnPolicy || ""),
      JSON.stringify(Array.isArray(p.ingredients) ? p.ingredients : []),
      JSON.stringify(Array.isArray(p.benefits) ? p.benefits : []),
      JSON.stringify(Array.isArray(p.usage) ? p.usage : []),
      JSON.stringify(Array.isArray(p.qualityNotes) ? p.qualityNotes : []),
      JSON.stringify(normalizedHp),
      p.isActive === false ? 0 : 1,
      Number(sortOrder || 0),
    ]
  );

  // Sync packs -> product_variants
  if (Array.isArray(p.packs)) {
    await conn.execute("DELETE FROM product_variants WHERE product_id = ?", [id]);
    for (let i = 0; i < p.packs.length; i++) {
      const pk = p.packs[i];
      await conn.execute(
        `INSERT INTO product_variants (
          product_id, pack_key, name, label, quantity_text, price, mrp,
          discount_label, savings_label, badge, image_path, is_popular, is_active, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
        [
          id,
          String(pk.id || `pack-${i}`).slice(0, 40),
          String(pk.name || `Pack ${i + 1}`).slice(0, 120),
          String(pk.label || pk.name || "").slice(0, 120),
          String(pk.quantityText || "").slice(0, 255),
          Number(pk.price || price),
          Number(pk.mrp || pk.price || mrp),
          String(pk.discount || ""),
          String(pk.savings || ""),
          String(pk.badge || ""),
          normalizeRelativeImagePath(pk.image || ""),
          pk.isPopular ? 1 : 0,
          i + 1,
        ]
      );
    }
  }

  // Sync product_images cleanly
  const imgRecords = [];
  if (normalizedHp.coverImage) {
    imgRecords.push({ role: "banner", path: normalizedHp.coverImage, sort: 0 });
  }
  if (normalizedHp.trialImage) {
    imgRecords.push({ role: "trial", path: normalizedHp.trialImage, sort: 1 });
  }
  if (normalizedHp.popularImage) {
    imgRecords.push({ role: "popular", path: normalizedHp.popularImage, sort: 2 });
  }
  const valuePackImg = normalizeRelativeImagePath(p.packs?.[2]?.image || p.images?.[3] || "");
  if (valuePackImg) {
    imgRecords.push({ role: "super-saver", path: valuePackImg, sort: 3 });
  }
  const extraGallery = (Array.isArray(p.images) ? p.images : []).map(normalizeRelativeImagePath).filter(Boolean);
  let gIdx = 10;
  for (const gPath of extraGallery) {
    if (!imgRecords.some((r) => r.path === gPath)) {
      imgRecords.push({ role: "gallery", path: gPath, sort: gIdx++ });
    }
  }

  await conn.execute("DELETE FROM product_images WHERE product_id = ?", [id]);
  for (const img of imgRecords) {
    await conn.execute(
      `INSERT INTO product_images (product_id, role, image_path, alt_text, sort_order)
       VALUES (?, ?, ?, ?, ?)`,
      [id, img.role, img.path, `${name} ${img.role}`, img.sort]
    );
  }

  // Sync inventory row
  const sku = `SKU-${slug.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 60)}`;
  await conn.execute(
    `INSERT INTO inventory (product_id, sku, stock_qty, reserved_qty, low_stock_threshold)
     VALUES (?, ?, ?, 0, 5)
     ON DUPLICATE KEY UPDATE
       stock_qty = VALUES(stock_qty)`,
    [id, sku, stockQty]
  );

  return id;
}

// GET /api/products (Public storefront read)
router.get("/", async (req, res) => {
  res.set("Cache-Control", "no-store, max-age=0");
  const auth = await resolveAdminAuth(req);
  const includeInactive = auth.authenticated && req.query.includeInactive === "true";
  const category = typeof req.query.category === "string" ? req.query.category : null;

  if (!isDbConfigured() || isDbInCooldown()) {
    const products = getRuntimeProducts({ includeInactive, category });
    return res.json({ success: true, products, source: "runtime_store" });
  }
  try {
    const products = await fetchAllProductsFromDb({ includeInactive, category });
    return res.json({
      success: true,
      products: products.map((p) => sanitizeSingleProductForStore(p)),
    });
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable(err);
      const products = getRuntimeProducts({ includeInactive, category });
      return res.json({ success: true, products, source: "runtime_store" });
    }
    console.error("[GET /api/products] Error:", err);
    return res.status(503).json({
      success: false,
      code: "DB_ERROR",
      error: "Unable to load products from database.",
    });
  }
});

// GET /api/products/reviews/all
router.get("/reviews/all", async (_req, res) => {
  res.set("Cache-Control", "no-store, max-age=0");
  if (!isDbConfigured() || isDbInCooldown()) {
    return res.json({ success: true, reviews: getRuntimeReviews(), source: "runtime_store" });
  }
  try {
    const [rows] = await db.execute(
      `SELECT id, product_id AS productId, product_name AS productName,
              reviewer_name AS name, location, rating, review_text AS review,
              verified_purchase AS verifiedPurchase, review_date AS date, user_id AS userId
       FROM product_reviews
       WHERE is_approved = 1
       ORDER BY review_date DESC, created_at DESC`
    );
    const reviews = (Array.isArray(rows) ? rows : []).map((r) => ({
      ...r,
      rating: Number(r.rating),
      verifiedPurchase: Boolean(r.verifiedPurchase),
      date: r.date instanceof Date ? r.date.toISOString().split("T")[0] : String(r.date),
    }));
    return res.json({ success: true, reviews });
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable(err);
      return res.json({ success: true, reviews: getRuntimeReviews(), source: "runtime_store" });
    }
    console.error("[GET /api/products/reviews/all] Error:", err);
    return res.status(500).json({ success: false, error: "Failed to load reviews." });
  }
});

// GET /api/products/:id
router.get("/:id", async (req, res) => {
  res.set("Cache-Control", "no-store, max-age=0");
  const key = String(req.params.id || "").trim();
  if (!isDbConfigured() || isDbInCooldown()) {
    const prod = getRuntimeProductByIdOrSlug(key);
    if (!prod) {
      return res.status(404).json({ success: false, error: "Product not found." });
    }
    const revs = getRuntimeReviews().filter(
      (r) => r.productId === prod.id || r.productName === prod.name
    );
    return res.json({ success: true, product: prod, reviews: revs, source: "runtime_store" });
  }
  try {
    const [rows] = await db.execute(
      `SELECT p.*, COALESCE(inv.stock_qty, p.stock_qty) AS effective_stock_qty
       FROM products p
       LEFT JOIN (SELECT product_id, MAX(stock_qty) AS stock_qty FROM inventory GROUP BY product_id) inv
         ON inv.product_id = p.id
       WHERE p.id = ? OR p.slug = ?
       LIMIT 1`,
      [key, key]
    );
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(404).json({ success: false, error: "Product not found." });
    }
    const row = rows[0];
    const [variants] = await db.execute(
      "SELECT * FROM product_variants WHERE product_id = ? AND is_active = 1 ORDER BY sort_order ASC",
      [row.id]
    );
    const [images] = await db.execute(
      "SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order ASC",
      [row.id]
    );
    const [reviewRows] = await db.execute(
      `SELECT id, product_id AS productId, product_name AS productName,
              reviewer_name AS name, location, rating, review_text AS review,
              verified_purchase AS verifiedPurchase, review_date AS date
       FROM product_reviews
       WHERE (product_id = ? OR product_name = ?) AND is_approved = 1
       ORDER BY review_date DESC`,
      [row.id, row.name]
    );
    const product = sanitizeSingleProductForStore(
      mapDbProductRow(
        { ...row, stock_qty: row.effective_stock_qty ?? row.stock_qty },
        Array.isArray(variants) ? variants : [],
        Array.isArray(images) ? images : []
      )
    );
    return res.json({ success: true, product, reviews: reviewRows || [] });
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable(err);
      const prod = getRuntimeProductByIdOrSlug(key);
      if (!prod) {
        return res.status(404).json({ success: false, error: "Product not found." });
      }
      return res.json({ success: true, product: prod, reviews: [], source: "runtime_store" });
    }
    console.error("[GET /api/products/:id] Error:", err);
    return res.status(500).json({ success: false, error: "Failed to load product." });
  }
});

// POST /api/products (Admin only)
router.post("/", requireAdmin("canEditProducts"), async (req, res) => {
  const body = req.body || {};
  if (!body.name || typeof body.name !== "string") {
    return res.status(400).json({ success: false, error: "Product name is required." });
  }
  if (!isDbConfigured() || isDbInCooldown()) {
    const saved = upsertRuntimeProduct(body);
    return res.status(201).json({ success: true, product: saved.product, products: saved.products, source: "runtime_store" });
  }
  try {
    const productId = await withTransaction(async (conn) => {
      return await upsertSingleProductTx(conn, body, Number(body.sortOrder || 99));
    });
    const products = (await fetchAllProductsFromDb({ includeInactive: true })).map((p) =>
      sanitizeSingleProductForStore(p)
    );
    const created = products.find((p) => p.id === productId);
    saveRuntimeProducts(products);
    return res.status(201).json({ success: true, product: created, products });
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable(err);
      const saved = upsertRuntimeProduct(body);
      return res.status(201).json({ success: true, product: saved.product, products: saved.products, source: "runtime_store" });
    }
    console.error("[POST /api/products] Error:", err);
    return res.status(400).json({
      success: false,
      error: err instanceof Error ? err.message : "Failed to save product.",
    });
  }
});

// PUT /api/products/bulk/sync (Admin bulk catalog sync)
router.put("/bulk/sync", requireAdmin("canEditProducts"), async (req, res) => {
  const incoming = Array.isArray(req.body?.products) ? req.body.products : null;
  if (!incoming || incoming.length === 0) {
    return res.status(400).json({ success: false, error: "products array is required." });
  }
  if (!isDbConfigured() || isDbInCooldown()) {
    const saved = saveRuntimeProducts(incoming);
    return res.json({ success: true, products: saved, source: "runtime_store" });
  }
  try {
    await withTransaction(async (conn) => {
      for (let i = 0; i < incoming.length; i++) {
        await upsertSingleProductTx(conn, incoming[i], i + 1);
      }
    });
    const products = (await fetchAllProductsFromDb({ includeInactive: true })).map((p) =>
      sanitizeSingleProductForStore(p)
    );
    saveRuntimeProducts(products);
    return res.json({ success: true, products });
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable(err);
      const saved = saveRuntimeProducts(incoming);
      return res.json({ success: true, products: saved, source: "runtime_store" });
    }
    console.error("[PUT /api/products/bulk/sync] Error:", err);
    return res.status(500).json({ success: false, error: "Bulk product sync failed." });
  }
});

// PUT /api/products/:id (Admin only)
router.put("/:id", requireAdmin("canEditProducts"), async (req, res) => {
  const targetId = String(req.params.id || "").trim();
  const body = req.body || {};
  const payload = { ...body, id: body.id || targetId, slug: body.slug || targetId };

  if (!isDbConfigured() || isDbInCooldown()) {
    const saved = upsertRuntimeProduct(payload);
    return res.json({ success: true, product: saved.product, products: saved.products, source: "runtime_store" });
  }
  try {
    const updatedId = await withTransaction(async (conn) => {
      return await upsertSingleProductTx(conn, payload, Number(body.sortOrder || 0));
    });
    const products = (await fetchAllProductsFromDb({ includeInactive: true })).map((p) =>
      sanitizeSingleProductForStore(p)
    );
    const updated = products.find((p) => p.id === updatedId);
    saveRuntimeProducts(products);
    return res.json({ success: true, product: updated, products });
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable(err);
      const saved = upsertRuntimeProduct(payload);
      return res.json({ success: true, product: saved.product, products: saved.products, source: "runtime_store" });
    }
    console.error("[PUT /api/products/:id] Error:", err);
    return res.status(400).json({
      success: false,
      error: err instanceof Error ? err.message : "Failed to update product.",
    });
  }
});

// DELETE /api/products/:id (Admin only)
router.delete("/:id", requireAdmin("canEditProducts"), async (req, res) => {
  const targetId = String(req.params.id || "").trim();
  if (!isDbConfigured() || isDbInCooldown()) {
    const deleted = deleteRuntimeProduct(targetId);
    if (!deleted) {
      return res.status(404).json({ success: false, error: "Product not found." });
    }
    return res.json({ success: true, deletedId: targetId, source: "runtime_store" });
  }
  try {
    const [result] = await db.execute("DELETE FROM products WHERE id = ? OR slug = ?", [
      targetId,
      targetId,
    ]);
    if (!result || result.affectedRows === 0) {
      return res.status(404).json({ success: false, error: "Product not found." });
    }
    deleteRuntimeProduct(targetId);
    return res.json({ success: true, deletedId: targetId });
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable(err);
      const deleted = deleteRuntimeProduct(targetId);
      if (!deleted) {
        return res.status(404).json({ success: false, error: "Product not found." });
      }
      return res.json({ success: true, deletedId: targetId, source: "runtime_store" });
    }
    console.error("[DELETE /api/products/:id] Error:", err);
    return res.status(500).json({ success: false, error: "Failed to delete product." });
  }
});

// POST /api/products/:id/reviews (Public verified review submission, rate-limited)
router.post(
  "/:id/reviews",
  rateLimit({ windowMs: 60_000 * 10, max: 10, keyPrefix: "rev" }),
  async (req, res) => {
    const rawProductKey = String(req.params.id || "").trim();
    const productKey = resolveCanonicalProductIdAlias(rawProductKey);
    const { name, location, rating, review, productName, phone, email } = req.body || {};
    const cleanName = String(name || "").trim().slice(0, 120);
    const cleanReview = String(review || "").trim().slice(0, 2000);
    const numRating = Math.min(5, Math.max(1, Number(rating || 5)));

    if (!cleanName || cleanReview.length < 5) {
      return res.status(400).json({
        success: false,
        error: "Name and review comment (min 5 characters) are required.",
      });
    }

    if (!isDbConfigured() || isDbInCooldown()) {
      const matched =
        getRuntimeProductByIdOrSlug(productKey) || getRuntimeProductByIdOrSlug(rawProductKey);
      const revObj = {
        id: `rev-${crypto.randomUUID()}`,
        productId: matched?.id || undefined,
        productName: String(productName || matched?.name || "Titan Shilajit").slice(0, 255),
        name: cleanName,
        location: String(location || "India").trim().slice(0, 120),
        rating: numRating,
        review: cleanReview,
        verifiedPurchase: false,
        date: new Date().toISOString().split("T")[0],
      };
      addRuntimeReview(revObj);
      return res.status(201).json({ success: true, review: revObj, source: "runtime_store" });
    }

    try {
      const [prodRows] = await db.execute(
        "SELECT id, name FROM products WHERE id = ? OR slug = ? OR id = ? OR slug = ? LIMIT 1",
        [productKey, productKey, rawProductKey, rawProductKey]
      );
      const matchedProd = Array.isArray(prodRows) && prodRows[0] ? prodRows[0] : null;
      const finalProductName = String(productName || matchedProd?.name || "Titan Shilajit").slice(0, 255);

      let verifiedPurchase = 0;
      const cleanPhone = String(phone || "").replace(/\D/g, "").slice(-10);
      const cleanEmail = String(email || "").trim().toLowerCase();
      if (cleanPhone.length === 10 || cleanEmail) {
        const orderCount = await countCustomerActiveOrders(db, {
          phone: cleanPhone,
          email: cleanEmail,
        });
        if (orderCount > 0) {
          verifiedPurchase = 1;
        }
      }

      const revId = `rev-${crypto.randomUUID()}`;
      const today = new Date().toISOString().split("T")[0];
      await db.execute(
        `INSERT INTO product_reviews (
          id, product_id, product_name, reviewer_name, location, rating,
          review_text, verified_purchase, review_date, is_approved
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          revId,
          matchedProd?.id || null,
          finalProductName,
          cleanName,
          String(location || "India").trim().slice(0, 120),
          numRating,
          cleanReview,
          verifiedPurchase,
          today,
        ]
      );

      return res.status(201).json({
        success: true,
        review: {
          id: revId,
          productId: matchedProd?.id || undefined,
          productName: finalProductName,
          name: cleanName,
          location: String(location || "India").trim().slice(0, 120),
          rating: numRating,
          review: cleanReview,
          verifiedPurchase: Boolean(verifiedPurchase),
          date: today,
        },
      });
    } catch (err) {
      console.error("[POST /api/products/:id/reviews] Error:", err);
      return res.status(500).json({ success: false, error: "Failed to submit review." });
    }
  }
);

export default router;
