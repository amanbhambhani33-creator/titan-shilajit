import fs from "fs";
import path from "path";
import crypto from "crypto";
import { db, isDbConfigured, withTransaction } from "./db.js";
import { upsertSingleProductTx, normalizeRelativeImagePath } from "./routes/products.js";
import { validateSafeImageUrl, resolveSafeUploadPath } from "./middleware/auth.js";

function loadFirebaseConfig() {
  const envProjectId = process.env.FIREBASE_PROJECT_ID;
  const envDbId = process.env.FIREBASE_DATABASE_ID || "(default)";
  if (envProjectId) {
    return { projectId: envProjectId, databaseId: envDbId };
  }
  try {
    const cfgPath = path.resolve(process.cwd(), "firebase-applet-config.json");
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
      return {
        projectId: parsed.projectId || "",
        databaseId: parsed.firestoreDatabaseId || "(default)",
      };
    }
  } catch {
    // ignore
  }
  return { projectId: "", databaseId: "(default)" };
}

function fromFirestoreValue(val) {
  if (!val || typeof val !== "object") return val;
  if ("stringValue" in val) return val.stringValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("timestampValue" in val) return val.timestampValue;
  if ("nullValue" in val) return null;
  if ("arrayValue" in val) {
    return (val.arrayValue?.values || []).map(fromFirestoreValue);
  }
  if ("mapValue" in val) {
    const out = {};
    const fields = val.mapValue?.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = fromFirestoreValue(v);
    }
    return out;
  }
  return val;
}

function docToObject(docObj) {
  if (!docObj || !docObj.fields) return null;
  const out = {};
  for (const [k, v] of Object.entries(docObj.fields)) {
    out[k] = fromFirestoreValue(v);
  }
  if (docObj.name) {
    const parts = docObj.name.split("/");
    out._docId = parts[parts.length - 1];
  }
  return out;
}

async function fetchFirestoreDoc(projectId, databaseId, docPath) {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${encodeURIComponent(databaseId)}/documents/${docPath}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) {
    if (res.status === 404) return null;
    throw new Error(`Firestore GET ${docPath} failed with HTTP ${res.status}`);
  }
  const data = await res.json();
  return docToObject(data);
}

async function fetchFirestoreCollection(projectId, databaseId, collectionName) {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${encodeURIComponent(databaseId)}/documents/${collectionName}?pageSize=200`;
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) {
    if (res.status === 404) return [];
    throw new Error(`Firestore list ${collectionName} failed with HTTP ${res.status}`);
  }
  const data = await res.json();
  return (data.documents || []).map(docToObject).filter(Boolean);
}

async function downloadRemoteImageIfNeeded(urlOrPath, uploadsDir) {
  if (!urlOrPath || typeof urlOrPath !== "string") return "";
  const rel = normalizeRelativeImagePath(urlOrPath);
  if (rel.startsWith("/uploads/")) return rel;
  if (!rel.startsWith("http://") && !rel.startsWith("https://")) return rel;

  try {
    const safeUrl = validateSafeImageUrl(rel);
    const res = await fetch(safeUrl, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return rel;
    const ct = res.headers.get("content-type") || "";
    if (!ct.startsWith("image/")) return rel;

    const ext = ct.includes("png") ? ".png" : ct.includes("webp") ? ".webp" : ".jpg";
    const hash = crypto.createHash("md5").update(safeUrl).digest("hex").slice(0, 12);
    const filename = `migrated-${hash}${ext}`;
    const destDir = resolveSafeUploadPath(uploadsDir, "migrated");
    fs.mkdirSync(destDir, { recursive: true });
    const destFile = resolveSafeUploadPath(uploadsDir, path.join("migrated", filename));
    if (!fs.existsSync(destFile)) {
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > 0 && buf.length < 15 * 1024 * 1024) {
        fs.writeFileSync(destFile, buf);
      }
    }
    return `/uploads/migrated/${filename}`;
  } catch {
    return rel;
  }
}

async function recordMigrationLog(collectionName, { read = 0, imported = 0, skipped = 0, status = "completed", details = {} }) {
  try {
    await db.execute(
      `INSERT INTO migration_logs (source, collection_name, records_read, records_imported, records_skipped, status, details_json)
       VALUES ('firestore', ?, ?, ?, ?, ?, ?)`,
      [collectionName, read, imported, skipped, status, JSON.stringify(details)]
    );
  } catch {
    // ignore log failure if table unavailable
  }
}

export async function migrateFirestoreToMariaDb() {
  if (!isDbConfigured()) {
    throw new Error("MariaDB connection is not configured.");
  }
  const { projectId, databaseId } = loadFirebaseConfig();
  if (!projectId) {
    throw new Error("FIREBASE_PROJECT_ID is not configured.");
  }

  const uploadsDir = path.resolve(process.cwd(), process.env.UPLOADS_DIR || "public/uploads");
  const report = {
    projectId,
    databaseId,
    collections: {},
    completedAt: new Date().toISOString(),
  };

  // 1. Products (store_content/products) — read-only from Firestore
  try {
    const prodDoc = await fetchFirestoreDoc(projectId, databaseId, "store_content/products");
    const list = Array.isArray(prodDoc?.items)
      ? prodDoc.items
      : Array.isArray(prodDoc?.products)
      ? prodDoc.products
      : [];
    let imported = 0;
    let skipped = 0;
    await withTransaction(async (conn) => {
      for (let i = 0; i < list.length; i++) {
        const p = { ...list[i] };
        if (p.image) p.image = await downloadRemoteImageIfNeeded(p.image, uploadsDir);
        if (Array.isArray(p.images)) {
          p.images = await Promise.all(
            p.images.map((u) => downloadRemoteImageIfNeeded(u, uploadsDir))
          );
        }
        if (p.homepageImages) {
          if (p.homepageImages.coverImage) {
            p.homepageImages.coverImage = await downloadRemoteImageIfNeeded(
              p.homepageImages.coverImage,
              uploadsDir
            );
          }
          if (p.homepageImages.trialImage) {
            p.homepageImages.trialImage = await downloadRemoteImageIfNeeded(
              p.homepageImages.trialImage,
              uploadsDir
            );
          }
          if (p.homepageImages.popularImage) {
            p.homepageImages.popularImage = await downloadRemoteImageIfNeeded(
              p.homepageImages.popularImage,
              uploadsDir
            );
          }
        }
        try {
          await upsertSingleProductTx(conn, p, i + 1);
          imported++;
        } catch {
          skipped++;
        }
      }
    });
    const entry = { read: list.length, imported, skipped, status: "completed" };
    report.collections.products = entry;
    await recordMigrationLog("store_content/products", entry);
  } catch (err) {
    const entry = { read: 0, imported: 0, skipped: 0, status: "failed", details: { error: err.message } };
    report.collections.products = entry;
    await recordMigrationLog("store_content/products", entry);
  }

  // 2. Reviews (store_content/reviews)
  try {
    const revDoc = await fetchFirestoreDoc(projectId, databaseId, "store_content/reviews");
    const list = Array.isArray(revDoc?.items) ? revDoc.items : [];
    let imported = 0;
    let skipped = 0;
    for (const r of list) {
      try {
        const revId = String(r.id || `rev-fb-${crypto.randomUUID()}`).slice(0, 120);
        await db.execute(
          `INSERT INTO product_reviews (
            id, product_id, product_name, reviewer_name, location, rating, review_text, verified_purchase, review_date, is_approved
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
          ON DUPLICATE KEY UPDATE
            reviewer_name = VALUES(reviewer_name),
            review_text = VALUES(review_text)`,
          [
            revId,
            r.productId || null,
            String(r.productName || "Titan Shilajit").slice(0, 255),
            String(r.name || "Customer").slice(0, 120),
            String(r.location || "India").slice(0, 120),
            Number(r.rating || 5),
            String(r.review || ""),
            r.verifiedPurchase === false ? 0 : 1,
            String(r.date || new Date().toISOString().split("T")[0]).slice(0, 10),
          ]
        );
        imported++;
      } catch {
        skipped++;
      }
    }
    const entry = { read: list.length, imported, skipped, status: "completed" };
    report.collections.reviews = entry;
    await recordMigrationLog("store_content/reviews", entry);
  } catch (err) {
    const entry = { read: 0, imported: 0, skipped: 0, status: "failed", details: { error: err.message } };
    report.collections.reviews = entry;
    await recordMigrationLog("store_content/reviews", entry);
  }

  // 3. CMS Content & Store Settings (store_content/main)
  try {
    const mainDoc = await fetchFirestoreDoc(projectId, databaseId, "store_content/main");
    if (mainDoc) {
      await db.execute(
        `INSERT INTO store_settings (setting_key, setting_value, updated_by)
         VALUES ('cms_page_content', ?, 'firestore_migration')
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
        [JSON.stringify(mainDoc)]
      );
    }
    const entry = { read: mainDoc ? 1 : 0, imported: mainDoc ? 1 : 0, skipped: 0, status: "completed" };
    report.collections.store_content = entry;
    await recordMigrationLog("store_content/main", entry);
  } catch (err) {
    const entry = { read: 0, imported: 0, skipped: 0, status: "failed", details: { error: err.message } };
    report.collections.store_content = entry;
    await recordMigrationLog("store_content/main", entry);
  }

  // 4. Coupons
  try {
    const couponDocs = await fetchFirestoreCollection(projectId, databaseId, "coupons");
    let imported = 0;
    let skipped = 0;
    for (const c of couponDocs) {
      if (!c.code) {
        skipped++;
        continue;
      }
      try {
        await db.execute(
          `INSERT INTO coupons (
            id, code, discount_type, discount_value, min_order_amount, max_discount_amount,
            usage_limit, used_count, first_order_only, is_active, description
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON DUPLICATE KEY UPDATE
            discount_value = VALUES(discount_value),
            is_active = VALUES(is_active)`,
          [
            String(c.id || c._docId || `cpn-${crypto.randomUUID()}`).slice(0, 120),
            String(c.code).trim().toUpperCase().slice(0, 64),
            c.discountType === "percentage" ? "percentage" : "flat",
            Number(c.discountValue || 50),
            Number(c.minOrderAmount || 0),
            c.maxDiscountAmount != null ? Number(c.maxDiscountAmount) : null,
            c.usageLimit != null ? Number(c.usageLimit) : null,
            Number(c.usedCount || 0),
            String(c.code).toUpperCase() === "FIRST50" ? 1 : 0,
            c.isActive === false ? 0 : 1,
            String(c.description || ""),
          ]
        );
        imported++;
      } catch {
        skipped++;
      }
    }
    const entry = { read: couponDocs.length, imported, skipped, status: "completed" };
    report.collections.coupons = entry;
    await recordMigrationLog("coupons", entry);
  } catch (err) {
    const entry = { read: 0, imported: 0, skipped: 0, status: "failed", details: { error: err.message } };
    report.collections.coupons = entry;
    await recordMigrationLog("coupons", entry);
  }

  // 5. Historical Orders -> users + orders + order_items + payments + shipping
  try {
    const orderDocs = await fetchFirestoreCollection(projectId, databaseId, "orders");
    let imported = 0;
    let skipped = 0;
    for (const o of orderDocs) {
      const orderId = String(o.id || o._docId || "").trim();
      const orderNumber = String(o.orderNumber || orderId).trim();
      if (!orderId || !orderNumber) {
        skipped++;
        continue;
      }
      try {
        await withTransaction(async (conn) => {
          const cleanPhone = String(o.customerPhone || "").replace(/\D/g, "").slice(-10) || "0000000000";
          const userId = `cust-${cleanPhone}`;
          await conn.execute(
            `INSERT INTO users (id, name, email, phone, orders_count, total_spent)
             VALUES (?, ?, ?, ?, 1, ?)
             ON DUPLICATE KEY UPDATE
               orders_count = GREATEST(orders_count, 1)`,
            [userId, String(o.customerName || "Customer").slice(0, 160), o.customerEmail || null, cleanPhone, Number(o.total || 0)]
          );

          const ship = o.shippingAddressDetails || {};
          await conn.execute(
            `INSERT IGNORE INTO orders (
              id, order_number, invoice_number, user_id, customer_name, customer_phone, customer_email,
              shipping_address, shipping_city, shipping_state, shipping_pincode, shipping_landmark,
              subtotal, coupon_discount, prepaid_discount, total_discount, shipping_fee, total,
              coupon_code, payment_method, payment_status, status, return_status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?)`,
            [
              orderId.slice(0, 120),
              orderNumber.slice(0, 64),
              String(o.invoiceNumber || `INV-${orderNumber}`).slice(0, 64),
              userId,
              String(o.customerName || "Customer").slice(0, 160),
              cleanPhone,
              String(o.customerEmail || "").slice(0, 191),
              String(ship.address || o.shippingAddress || "Address migrated"),
              String(ship.city || "India").slice(0, 120),
              String(ship.state || "India").slice(0, 120),
              String(ship.pincode || "000000").slice(0, 12),
              String(ship.landmark || "").slice(0, 255),
              Number(o.subtotal || o.total || 0),
              Number(o.discount || 0),
              Number(o.prepaidDiscount || 0),
              Number(o.discount || 0),
              Number(o.total || 0),
              String(o.couponCode || "").slice(0, 64),
              ["online", "cash_on_delivery", "whatsapp_prepaid"].includes(o.paymentMethod)
                ? o.paymentMethod
                : "cash_on_delivery",
              ["PENDING", "PAID", "COD_PENDING_DELIVERY", "FAILED", "REFUNDED"].includes(o.paymentStatus)
                ? o.paymentStatus
                : "COD_PENDING_DELIVERY",
              ["pending", "confirmed", "dispatched", "delivered", "cancelled"].includes(o.status)
                ? o.status
                : "confirmed",
              String(o.returnStatus || "none").slice(0, 64),
              o.createdAt ? new Date(o.createdAt) : new Date(),
            ]
          );

          const [existingItems] = await conn.execute(
            "SELECT COUNT(*) AS cnt FROM order_items WHERE order_id = ?",
            [orderId.slice(0, 120)]
          );
          if (Number(existingItems?.[0]?.cnt || 0) === 0 && Array.isArray(o.items)) {
            for (const item of o.items) {
              const qty = Math.max(1, Number(item.quantity || 1));
              const unitPrice = Number(item.price || 0);
              await conn.execute(
                `INSERT INTO order_items (
                  order_id, product_id, pack_key, product_name_snapshot, pack_name_snapshot,
                  quantity, unit_price, unit_mrp, line_total, image_path_snapshot
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                  orderId.slice(0, 120),
                  String(item.productId || "titan-shilajit-resin").slice(0, 120),
                  String(item.packName || "standard").slice(0, 40),
                  String(item.productName || "Titan Shilajit").slice(0, 255),
                  String(item.packName || "").slice(0, 160),
                  qty,
                  unitPrice,
                  unitPrice,
                  Number((unitPrice * qty).toFixed(2)),
                  normalizeRelativeImagePath(item.image || ""),
                ]
              );
            }
          }

          if (o.deliveryDetails) {
            await conn.execute(
              `INSERT IGNORE INTO shipping (
                order_id, courier, waybill, tracking_url, manifest_id, pickup_location, status, expected_delivery, delhivery_synced
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                orderId.slice(0, 120),
                String(o.deliveryDetails.courier || "Delhivery One Express").slice(0, 120),
                String(o.deliveryDetails.trackingNumber || "").slice(0, 120),
                String(o.deliveryDetails.trackingUrl || "").slice(0, 512),
                String(o.deliveryDetails.manifestId || "").slice(0, 120),
                String(o.deliveryDetails.pickupLocation || "").slice(0, 160),
                String(o.deliveryDetails.status || "").slice(0, 255),
                String(o.deliveryDetails.expectedDelivery || "").slice(0, 120),
                o.deliveryDetails.delhiverySynced ? 1 : 0,
              ]
            );
          }
        });
        imported++;
      } catch {
        skipped++;
      }
    }
    const entry = { read: orderDocs.length, imported, skipped, status: "completed" };
    report.collections.orders = entry;
    await recordMigrationLog("orders", entry);
  } catch (err) {
    const entry = { read: 0, imported: 0, skipped: 0, status: "failed", details: { error: err.message } };
    report.collections.orders = entry;
    await recordMigrationLog("orders", entry);
  }

  return report;
}

// Allow direct CLI execution: node server/migrate-firestore.js
if (process.argv[1] && process.argv[1].endsWith("migrate-firestore.js")) {
  migrateFirestoreToMariaDb()
    .then((summary) => {
      console.log(JSON.stringify(summary, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      console.error("Firestore migration failed:", err.message);
      process.exit(1);
    });
}
