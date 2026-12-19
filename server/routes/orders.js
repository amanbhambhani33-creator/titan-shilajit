import express from "express";
import crypto from "crypto";
import {
  db,
  isDbConfigured,
  isDbConnectionError,
  isDbInCooldown,
  markDbReachable,
  markDbUnreachable,
  withTransaction,
} from "../db.js";
import { requireAdmin, resolveAdminAuth, rateLimit } from "../middleware/auth.js";
import { MASTER_STORE_SETTINGS } from "../masterData.js";
import { createDelhiveryShipment } from "../services/delhivery.js";

const router = express.Router();

function normalizePhone(phone) {
  return String(phone || "").replace(/\D/g, "").slice(-10);
}

/**
 * Counts prior non-cancelled orders matching a 10-digit phone or email.
 * Builds WHERE conditions dynamically in JS so prepared statements never mix collations on `<>` or `!=`.
 */
export async function countCustomerActiveOrders(connOrDb, { phone, email } = {}) {
  const cleanPhone = normalizePhone(phone);
  const cleanEmail = String(email || "").trim().toLowerCase();
  const conditions = [];
  const params = [];

  if (cleanPhone.length === 10) {
    conditions.push(
      "RIGHT(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(customer_phone, '+', ''), ' ', ''), '-', ''), '(', ''), ')', ''), 10) = ?"
    );
    params.push(cleanPhone);
  }
  if (cleanEmail && cleanEmail.includes("@")) {
    conditions.push("LOWER(TRIM(customer_email)) = ?");
    params.push(cleanEmail);
  }

  if (conditions.length === 0) return 0;

  const [rows] = await connOrDb.execute(
    `SELECT COUNT(*) AS cnt FROM orders WHERE status <> 'cancelled' AND (${conditions.join(" OR ")})`,
    params
  );
  return Array.isArray(rows) && rows[0] ? Number(rows[0].cnt) : 0;
}

function generateOrderNumber() {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `TN-${num}`;
}

function generateInvoiceNumber() {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `INV-${y}${m}-${rand}`;
}

async function getStoreOffers(connOrDb) {
  try {
    const [rows] = await connOrDb.execute(
      "SELECT setting_value FROM store_settings WHERE setting_key = 'store_offers' LIMIT 1"
    );
    if (Array.isArray(rows) && rows[0]?.setting_value) {
      return { ...MASTER_STORE_SETTINGS, ...JSON.parse(rows[0].setting_value) };
    }
  } catch {
    // fallback to canonical settings
  }
  return MASTER_STORE_SETTINGS;
}

export function verifyRazorpaySignature(orderId, paymentId, signature, secret) {
  if (!orderId || !paymentId || !signature || !secret) return false;
  const generated = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  const bufA = Buffer.from(generated, "utf8");
  const bufB = Buffer.from(String(signature), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function fetchFormattedOrders(connOrDb, whereClause = "", params = []) {
  const [orderRows] = await connOrDb.execute(
    `SELECT o.*,
            s.courier, s.waybill, s.tracking_url, s.manifest_id, s.pickup_location,
            s.status AS shipping_status, s.expected_delivery, s.delhivery_synced, s.delhivery_error,
            p.gateway_order_id, p.gateway_payment_id, p.gateway_signature
     FROM orders o
     LEFT JOIN shipping s ON s.order_id = o.id
     LEFT JOIN payments p ON p.order_id = o.id
     ${whereClause}
     ORDER BY o.created_at DESC`,
    params
  );

  if (!Array.isArray(orderRows) || orderRows.length === 0) return [];

  const orderIds = orderRows.map((o) => o.id);
  const placeholders = orderIds.map(() => "?").join(",");
  const [itemRows] = await connOrDb.execute(
    `SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id ASC`,
    orderIds
  );

  const itemsByOrder = new Map();
  for (const item of Array.isArray(itemRows) ? itemRows : []) {
    if (!itemsByOrder.has(item.order_id)) itemsByOrder.set(item.order_id, []);
    itemsByOrder.get(item.order_id).push({
      productId: item.product_id,
      productName: item.product_name_snapshot,
      packName: item.pack_name_snapshot || undefined,
      quantity: Number(item.quantity),
      price: Number(item.unit_price),
      image: item.image_path_snapshot || undefined,
    });
  }

  return orderRows.map((o) => ({
    id: o.id,
    orderNumber: o.order_number,
    invoiceNumber: o.invoice_number,
    invoiceDate:
      o.invoice_date instanceof Date ? o.invoice_date.toISOString() : o.invoice_date || o.created_at,
    customerName: o.customer_name,
    customerPhone: o.customer_phone,
    customerEmail: o.customer_email || "",
    shippingAddress: `${o.shipping_address}, ${o.shipping_city}, ${o.shipping_state} - ${o.shipping_pincode}`,
    shippingAddressDetails: {
      address: o.shipping_address,
      city: o.shipping_city,
      state: o.shipping_state,
      pincode: o.shipping_pincode,
      landmark: o.shipping_landmark || "",
    },
    billingSameAsShipping: Boolean(o.billing_same_as_shipping),
    billingName: o.billing_name || undefined,
    billingPhone: o.billing_phone || undefined,
    billingEmail: o.billing_email || undefined,
    billingGstin: o.billing_gstin || undefined,
    billingAddress: o.billing_address
      ? `${o.billing_address}, ${o.billing_city}, ${o.billing_state} - ${o.billing_pincode}`
      : undefined,
    billingAddressDetails: o.billing_address
      ? {
          name: o.billing_name || undefined,
          phone: o.billing_phone || undefined,
          email: o.billing_email || undefined,
          address: o.billing_address,
          city: o.billing_city || "",
          state: o.billing_state || "",
          pincode: o.billing_pincode || "",
          gstin: o.billing_gstin || undefined,
        }
      : undefined,
    deliveryDetails: o.waybill || o.courier
      ? {
          courier: o.courier || "Delhivery One Express",
          trackingNumber: o.waybill || "",
          trackingUrl: o.tracking_url || "",
          status: o.shipping_status || "",
          pickupLocation: o.pickup_location || undefined,
          expectedDelivery: o.expected_delivery || undefined,
          delhiverySynced: Boolean(o.delhivery_synced),
          delhiveryError: o.delhivery_error || undefined,
          manifestId: o.manifest_id || undefined,
        }
      : undefined,
    paymentStatus: o.payment_status,
    razorpayDetails:
      o.gateway_order_id || o.gateway_payment_id
        ? {
            orderId: o.gateway_order_id || undefined,
            paymentId: o.gateway_payment_id || undefined,
          }
        : undefined,
    items: itemsByOrder.get(o.id) || [],
    subtotal: Number(o.subtotal),
    discount: Number(o.total_discount),
    prepaidDiscount: Number(o.prepaid_discount || 0),
    couponCode: o.coupon_code || undefined,
    total: Number(o.total),
    status: o.status,
    paymentMethod: o.payment_method,
    returnStatus: o.return_status || "none",
    returnReason: o.return_reason || undefined,
    cancellationReason: o.cancellation_reason || undefined,
    cancelledAt: o.cancelled_at instanceof Date ? o.cancelled_at.toISOString() : o.cancelled_at || undefined,
    deliveredAt: o.delivered_at instanceof Date ? o.delivered_at.toISOString() : o.delivered_at || undefined,
    createdAt: o.created_at instanceof Date ? o.created_at.toISOString() : String(o.created_at),
    updatedAt: o.updated_at instanceof Date ? o.updated_at.toISOString() : undefined,
  }));
}

/**
 * Server-side price, coupon, prepaid discount, and total calculator.
 */
export async function computeOrderPricing(conn, { items, paymentMethod, couponCode, customerPhone, customerEmail }) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Order must contain at least one item.");
  }

  const offers = await getStoreOffers(conn);

  // Check active New Year Sale pricing from store_settings (only applied when customer explicitly checks out a sale item)
  let activeSaleMap = new Map();
  try {
    const [saleRows] = await conn.execute(
      "SELECT setting_key, setting_value FROM store_settings WHERE setting_key IN ('new_year_sale', 'cms_page_content')"
    );
    let saleConfig = null;
    for (const r of Array.isArray(saleRows) ? saleRows : []) {
      const parsed = r?.setting_value ? JSON.parse(r.setting_value) : null;
      if (r?.setting_key === "new_year_sale" && parsed && typeof parsed === "object") {
        saleConfig = parsed;
        break;
      }
      if (!r?.setting_key && parsed?.enabled !== undefined) {
        saleConfig = parsed;
        break;
      }
      if (parsed?.newYearSale) {
        saleConfig = parsed.newYearSale;
      }
    }
    if (saleConfig && saleConfig.enabled && !saleConfig.isHidden) {
      const nowMs = Date.now();
      const startMs = saleConfig.startTime ? new Date(saleConfig.startTime).getTime() : 0;
      const endMs = saleConfig.endTime ? new Date(saleConfig.endTime).getTime() : Number.MAX_SAFE_INTEGER;
      if (nowMs >= startMs && nowMs <= endMs) {
        for (const sp of Array.isArray(saleConfig.products) ? saleConfig.products : []) {
          if (sp?.productId && Number(sp.salePrice) > 0) {
            const key = sp.packId ? `${sp.productId}:${String(sp.packId).toLowerCase()}` : `${sp.productId}:*`;
            activeSaleMap.set(key, Number(sp.salePrice));
          }
        }
      }
    }
  } catch {
    // fallback gracefully to catalog prices
  }

  let subtotal = 0;
  let hasNewYearSaleItem = false;
  const resolvedItems = [];

  for (const rawItem of items) {
    const prodKey = String(rawItem?.productId || rawItem?.id || "").trim();
    const qty = Math.floor(Number(rawItem?.quantity || 0));
    const requestedSaleItem = rawItem?.isNewYearSale === true;
    if (requestedSaleItem) {
      hasNewYearSaleItem = true;
    }
    if (!prodKey || qty < 1 || qty > 50) {
      throw new Error("Invalid product item or quantity.");
    }

    const [prodRows] = await conn.execute(
      "SELECT id, name, slug, price, mrp, in_stock, stock_qty FROM products WHERE id = ? OR slug = ? LIMIT 1",
      [prodKey, prodKey]
    );
    if (!Array.isArray(prodRows) || prodRows.length === 0) {
      throw new Error(`Product not found: ${prodKey}`);
    }
    const prod = prodRows[0];

    const [invRows] = await conn.execute(
      "SELECT id, stock_qty FROM inventory WHERE product_id = ? LIMIT 1 FOR UPDATE",
      [prod.id]
    );
    const availableStock =
      Array.isArray(invRows) && invRows[0] ? Number(invRows[0].stock_qty) : Number(prod.stock_qty);
    if (!prod.in_stock || availableStock < qty) {
      throw new Error(`Insufficient stock for ${prod.name}. Available: ${Math.max(0, availableStock)}`);
    }

    // Match variant by packId/pack_key or packName
    const packKey = String(rawItem?.packId || rawItem?.packKey || "").trim();
    const packName = String(rawItem?.packName || "").trim();
    const [variantRows] = await conn.execute(
      "SELECT * FROM product_variants WHERE product_id = ? AND is_active = 1 ORDER BY sort_order ASC",
      [prod.id]
    );

    let matchedVariant = null;
    if (Array.isArray(variantRows) && variantRows.length > 0) {
      matchedVariant =
        variantRows.find((v) => packKey && v.pack_key.toLowerCase() === packKey.toLowerCase()) ||
        variantRows.find((v) => packName && v.name.toLowerCase() === packName.toLowerCase()) ||
        variantRows.find((v) => v.is_popular) ||
        variantRows[0];
    }

    const [imgRows] = await conn.execute(
      "SELECT image_path FROM product_images WHERE product_id = ? ORDER BY sort_order ASC LIMIT 1",
      [prod.id]
    );
    const defaultImg = Array.isArray(imgRows) && imgRows[0] ? imgRows[0].image_path : "";

    const baseUnitPrice = Number(matchedVariant ? matchedVariant.price : prod.price);
    const resolvedPackKey = matchedVariant ? matchedVariant.pack_key.toLowerCase() : packKey.toLowerCase();
    const saleOverridePrice =
      activeSaleMap.get(`${prod.id}:${resolvedPackKey}`) ??
      activeSaleMap.get(`${prod.id}:*`);
    const isSaleItem = Boolean(
      requestedSaleItem && saleOverridePrice && saleOverridePrice > 0 && saleOverridePrice < baseUnitPrice
    );
    if (requestedSaleItem || isSaleItem) {
      hasNewYearSaleItem = true;
    }
    const unitPrice = isSaleItem ? saleOverridePrice : baseUnitPrice;
    const unitMrp = Number(matchedVariant ? matchedVariant.mrp : prod.mrp || unitPrice);
    const lineTotal = Number((unitPrice * qty).toFixed(2));
    subtotal += lineTotal;

    resolvedItems.push({
      productId: prod.id,
      variantId: matchedVariant ? matchedVariant.id : null,
      packKey: matchedVariant ? matchedVariant.pack_key : packKey || "standard",
      productName: prod.name,
      packName: matchedVariant ? matchedVariant.name : packName || "",
      quantity: qty,
      unitPrice,
      unitMrp,
      lineTotal,
      imagePath: matchedVariant?.image_path || defaultImg || "",
    });
  }

  subtotal = Number(subtotal.toFixed(2));

  // Prepaid discount (Section 7: Extra ₹50 off on prepaid standard-catalog orders; disabled for New Year Sale items)
  const isPrepaid = paymentMethod === "online" || paymentMethod === "whatsapp_prepaid";
  let prepaidDiscount = 0;
  if (isPrepaid && !hasNewYearSaleItem && offers.prepaidDiscountEnabled !== false) {
    prepaidDiscount = Math.min(subtotal, Number(offers.prepaidDiscountAmount ?? 50));
  }

  // Coupon discount (Section 7: FIRST50 = Extra ₹50 off on first orders; disabled for New Year Sale items)
  let couponDiscount = 0;
  let appliedCoupon = null;
  const cleanCode = String(couponCode || "").trim().toUpperCase();
  if (cleanCode && hasNewYearSaleItem) {
    throw new Error("No coupon codes are applicable on New Year & Christmas Sale items.");
  }
  if (cleanCode) {
    const [cRows] = await conn.execute(
      "SELECT * FROM coupons WHERE UPPER(code) = ? LIMIT 1 FOR UPDATE",
      [cleanCode]
    );
    if (!Array.isArray(cRows) || cRows.length === 0) {
      throw new Error("Invalid coupon code.");
    }
    const coupon = cRows[0];
    if (!coupon.is_active) {
      throw new Error("This coupon is currently inactive.");
    }
    if (coupon.expires_at && new Date(coupon.expires_at).getTime() < Date.now()) {
      throw new Error("This coupon has expired.");
    }
    if (coupon.usage_limit !== null && Number(coupon.usage_limit) > 0 && Number(coupon.used_count) >= Number(coupon.usage_limit)) {
      throw new Error("This coupon usage limit has been reached.");
    }
    if (subtotal < Number(coupon.min_order_amount || 0)) {
      throw new Error(`Minimum order of ₹${Number(coupon.min_order_amount)} required for ${cleanCode}.`);
    }
    if (coupon.first_order_only) {
      const prevCount = await countCustomerActiveOrders(conn, {
        phone: customerPhone,
        email: customerEmail,
      });
      if (prevCount > 0) {
        throw new Error(`Coupon ${cleanCode} is valid on first orders only.`);
      }
    }

    if (coupon.discount_type === "percentage") {
      couponDiscount = (subtotal * Number(coupon.discount_value)) / 100;
      const maxCap = coupon.max_discount_amount != null ? Number(coupon.max_discount_amount) : 0;
      if (maxCap > 0) {
        couponDiscount = Math.min(couponDiscount, maxCap);
      }
    } else {
      couponDiscount = Number(coupon.discount_value);
    }
    couponDiscount = Number(Math.min(Math.max(0, subtotal - prepaidDiscount), couponDiscount).toFixed(2));
    appliedCoupon = coupon;
  }

  const totalDiscount = Number(Math.min(subtotal, prepaidDiscount + couponDiscount).toFixed(2));
  const shippingFee = offers.freeShippingEnabled !== false ? 0 : Number(offers.shippingFee || 0);
  const total = Number(Math.max(0, subtotal - totalDiscount + shippingFee).toFixed(2));

  return {
    resolvedItems,
    subtotal,
    prepaidDiscount,
    couponDiscount,
    totalDiscount,
    shippingFee,
    total,
    appliedCoupon,
  };
}

// GET /api/orders/check-customer -> Public non-PII first-order eligibility check
router.get(
  "/check-customer",
  rateLimit({ windowMs: 60_000, max: 30, keyPrefix: "custcheck" }),
  async (req, res) => {
    const query = String(req.query.query || req.query.phone || req.query.email || "").trim();
    if (!query) {
      return res.json({ success: true, hasPreviousOrders: false, count: 0 });
    }
    if (!isDbConfigured() || isDbInCooldown()) {
      return res.json({ success: true, hasPreviousOrders: false, count: 0 });
    }
    try {
      const cleanPhone = normalizePhone(query);
      const cleanEmail = query.includes("@") ? query.toLowerCase() : "";
      const count = await countCustomerActiveOrders(db, {
        phone: cleanPhone,
        email: cleanEmail,
      });
      markDbReachable();
      return res.json({ success: true, hasPreviousOrders: count > 0, count });
    } catch (err) {
      if (isDbConnectionError(err)) {
        markDbUnreachable(err);
      } else {
        console.error("[GET /api/orders/check-customer] Error:", err);
      }
      return res.json({ success: true, hasPreviousOrders: false, count: 0 });
    }
  }
);

// GET /api/orders -> Admin only full list
router.get("/", requireAdmin(), async (_req, res) => {
  if (!isDbConfigured() || isDbInCooldown()) {
    return res.status(503).json({ success: false, code: "DB_UNAVAILABLE", error: "Database connection not available." });
  }
  try {
    const orders = await fetchFormattedOrders(db);
    markDbReachable();
    return res.json({ success: true, orders });
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable(err);
      return res.status(503).json({ success: false, code: "DB_UNAVAILABLE", error: "Database connection not available." });
    }
    console.error("[GET /api/orders] Error:", err);
    return res.status(500).json({ success: false, error: "Failed to load orders." });
  }
});

// GET /api/orders/:id -> Admin OR matching customer phone verification
router.get("/:id", async (req, res) => {
  if (!isDbConfigured() || isDbInCooldown()) {
    return res.status(503).json({ success: false, code: "DB_UNAVAILABLE", error: "Database connection not available." });
  }
  const key = String(req.params.id || "").trim();
  const auth = await resolveAdminAuth(req);
  const suppliedPhone = normalizePhone(req.query.phone);

  try {
    const orders = await fetchFormattedOrders(
      db,
      "WHERE o.id = ? OR o.order_number = ? OR o.invoice_number = ?",
      [key, key, key]
    );
    markDbReachable();
    if (!orders || orders.length === 0) {
      return res.status(404).json({ success: false, error: "Order not found." });
    }
    const order = orders[0];
    if (!auth.authenticated) {
      const orderPhone = normalizePhone(order.customerPhone);
      if (!suppliedPhone || suppliedPhone !== orderPhone) {
        return res.status(401).json({
          success: false,
          error: "Customer phone verification or admin authentication required to view order details.",
        });
      }
    }
    return res.json({ success: true, order });
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable(err);
      return res.status(503).json({ success: false, code: "DB_UNAVAILABLE", error: "Database connection not available." });
    }
    console.error("[GET /api/orders/:id] Error:", err);
    return res.status(500).json({ success: false, error: "Failed to fetch order." });
  }
});

// Shared handler for POST /api/orders and /api/orders/confirm
export async function handleCreateOrder(req, res) {
  if (!isDbConfigured()) {
    return res.status(503).json({
      success: false,
      code: "DB_UNAVAILABLE",
      error: "Hostinger MariaDB connection is not available.",
    });
  }

  try {
    const body = req.body || {};
    const idempotencyKey = body.idempotencyKey ? String(body.idempotencyKey).slice(0, 120) : null;

    if (idempotencyKey) {
      const existing = await fetchFormattedOrders(db, "WHERE o.idempotency_key = ?", [
        idempotencyKey,
      ]);
      if (existing.length > 0) {
        return res.json({
          success: true,
          idempotentReplay: true,
          order: existing[0],
          deliveryDetails: existing[0].deliveryDetails,
          delhiverySynced: Boolean(existing[0].deliveryDetails?.delhiverySynced),
        });
      }
    }

    const customerName = String(body.customerName || "").trim().slice(0, 160);
    const customerPhone = normalizePhone(body.customerPhone);
    const customerEmail = String(body.customerEmail || "").trim().toLowerCase().slice(0, 191);
    const shippingDetails = body.shippingAddressDetails || {};
    const shippingAddress = String(shippingDetails.address || body.shippingAddress || "").trim();
    const shippingCity = String(shippingDetails.city || "India").trim().slice(0, 120);
    const shippingState = String(shippingDetails.state || "India").trim().slice(0, 120);
    const shippingPincode = String(shippingDetails.pincode || "").replace(/\D/g, "").slice(0, 6);
    const shippingLandmark = String(shippingDetails.landmark || "").trim().slice(0, 255);

    if (!customerName || customerPhone.length !== 10 || !shippingAddress || shippingPincode.length !== 6) {
      return res.status(400).json({
        success: false,
        error: "Valid customer name, 10-digit mobile number, shipping address, and 6-digit PIN code are required.",
      });
    }
    if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return res.status(400).json({
        success: false,
        error: "Invalid customer email format.",
      });
    }
    if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 25) {
      return res.status(400).json({
        success: false,
        error: "Order must contain between 1 and 25 valid items.",
      });
    }

    const paymentMethod = ["online", "cash_on_delivery", "whatsapp_prepaid"].includes(body.paymentMethod)
      ? body.paymentMethod
      : "cash_on_delivery";

    // Never trust client-supplied PAID status unless server verifies Razorpay HMAC signature
    const rzDetails = body.razorpayDetails || {};
    const rzSecret = process.env.RAZORPAY_KEY_SECRET || "";
    const isVerifiedRazorpay =
      paymentMethod === "online" &&
      verifyRazorpaySignature(
        rzDetails.orderId,
        rzDetails.paymentId,
        rzDetails.signature,
        rzSecret
      );

    if (paymentMethod === "online" && rzDetails.paymentId && !isVerifiedRazorpay && rzSecret) {
      return res.status(400).json({
        success: false,
        error: "Invalid payment signature.",
      });
    }

    const orderId = `ord-${crypto.randomUUID()}`;
    const orderNumber = generateOrderNumber();
    const invoiceNumber = generateInvoiceNumber();

    const txResult = await withTransaction(async (conn) => {
      const pricing = await computeOrderPricing(conn, {
        items: body.items,
        paymentMethod,
        couponCode: body.couponCode,
        customerPhone,
        customerEmail,
      });

      // Deduct stock atomically
      for (const item of pricing.resolvedItems) {
        await conn.execute(
          `UPDATE inventory SET stock_qty = GREATEST(0, stock_qty - ?) WHERE product_id = ?`,
          [item.quantity, item.productId]
        );
        await conn.execute(
          `UPDATE products
           SET stock_qty = GREATEST(0, stock_qty - ?),
               in_stock = CASE WHEN (stock_qty - ?) > 0 THEN 1 ELSE 0 END
           WHERE id = ?`,
          [item.quantity, item.quantity, item.productId]
        );
      }

      if (pricing.appliedCoupon) {
        await conn.execute("UPDATE coupons SET used_count = used_count + 1 WHERE id = ?", [
          pricing.appliedCoupon.id,
        ]);
      }

      // Upsert customer record in users
      const userId = `cust-${customerPhone}`;
      await conn.execute(
        `INSERT INTO users (id, name, email, phone, orders_count, total_spent)
         VALUES (?, ?, ?, ?, 1, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           email = COALESCE(NULLIF(VALUES(email), ''), email),
           orders_count = orders_count + 1,
           total_spent = total_spent + VALUES(total_spent)`,
        [userId, customerName, customerEmail || null, customerPhone, pricing.total]
      );

      await conn.execute(
        `INSERT INTO customer_addresses (
          user_id, address_type, full_name, phone, email, address_line, city, state, pincode, landmark, is_default
        ) VALUES (?, 'shipping', ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          userId,
          customerName,
          customerPhone,
          customerEmail,
          shippingAddress,
          shippingCity,
          shippingState,
          shippingPincode,
          shippingLandmark,
        ]
      );

      const billingSame = body.billingSameAsShipping !== false;
      const billingDetails = body.billingAddressDetails || {};
      const paymentStatus = isVerifiedRazorpay
        ? "PAID"
        : paymentMethod === "cash_on_delivery"
        ? "COD_PENDING_DELIVERY"
        : "PENDING";
      const orderStatus = isVerifiedRazorpay || paymentMethod === "cash_on_delivery" ? "confirmed" : "pending";

      await conn.execute(
        `INSERT INTO orders (
          id, order_number, invoice_number, user_id, idempotency_key,
          customer_name, customer_phone, customer_email,
          shipping_address, shipping_city, shipping_state, shipping_pincode, shipping_landmark,
          billing_same_as_shipping, billing_name, billing_phone, billing_email,
          billing_address, billing_city, billing_state, billing_pincode, billing_gstin,
          subtotal, coupon_discount, prepaid_discount, total_discount, shipping_fee, total,
          coupon_code, payment_method, payment_status, status, invoice_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [
          orderId,
          orderNumber,
          invoiceNumber,
          userId,
          idempotencyKey,
          customerName,
          customerPhone,
          customerEmail,
          shippingAddress,
          shippingCity,
          shippingState,
          shippingPincode,
          shippingLandmark,
          billingSame ? 1 : 0,
          billingSame ? customerName : String(body.billingName || billingDetails.name || customerName).slice(0, 160),
          billingSame ? customerPhone : normalizePhone(body.billingPhone || billingDetails.phone || customerPhone),
          billingSame ? customerEmail : String(body.billingEmail || billingDetails.email || customerEmail).slice(0, 191),
          billingSame ? shippingAddress : String(billingDetails.address || shippingAddress),
          billingSame ? shippingCity : String(billingDetails.city || shippingCity).slice(0, 120),
          billingSame ? shippingState : String(billingDetails.state || shippingState).slice(0, 120),
          billingSame ? shippingPincode : String(billingDetails.pincode || shippingPincode).replace(/\D/g, "").slice(0, 6),
          String(body.billingGstin || billingDetails.gstin || "").trim().slice(0, 32),
          pricing.subtotal,
          pricing.couponDiscount,
          pricing.prepaidDiscount,
          pricing.totalDiscount,
          pricing.shippingFee,
          pricing.total,
          pricing.appliedCoupon ? pricing.appliedCoupon.code : "",
          paymentMethod,
          paymentStatus,
          orderStatus,
        ]
      );

      for (const item of pricing.resolvedItems) {
        await conn.execute(
          `INSERT INTO order_items (
            order_id, product_id, variant_id, pack_key,
            product_name_snapshot, pack_name_snapshot,
            quantity, unit_price, unit_mrp, line_total, image_path_snapshot
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            orderId,
            item.productId,
            item.variantId,
            item.packKey,
            item.productName,
            item.packName,
            item.quantity,
            item.unitPrice,
            item.unitMrp,
            item.lineTotal,
            item.imagePath,
          ]
        );
      }

      await conn.execute(
        `INSERT INTO payments (
          order_id, provider, gateway_order_id, gateway_payment_id, gateway_signature,
          amount, currency, status
        ) VALUES (?, ?, ?, ?, ?, ?, 'INR', ?)`,
        [
          orderId,
          paymentMethod === "cash_on_delivery" ? "cod" : "razorpay",
          rzDetails.orderId || null,
          rzDetails.paymentId || null,
          rzDetails.signature || null,
          pricing.total,
          isVerifiedRazorpay ? "captured" : paymentMethod === "cash_on_delivery" ? "cod_pending" : "created",
        ]
      );

      return { pricing };
    });

    // Dispatch Delhivery booking asynchronously/safely outside lock, then persist shipping row
    let delhiveryResult = null;
    try {
      delhiveryResult = await createDelhiveryShipment({
        orderNumber,
        invoiceNumber,
        consignee: {
          name: customerName,
          phone: customerPhone,
          email: customerEmail,
          address: shippingAddress,
          city: shippingCity,
          state: shippingState,
          pincode: shippingPincode,
        },
        billingSameAsShipping: body.billingSameAsShipping !== false,
        billing: body.billingAddressDetails || undefined,
        items: txResult.pricing.resolvedItems.map((it) => ({
          name: `${it.productName}${it.packName ? ` (${it.packName})` : ""}`,
          quantity: it.quantity,
          price: it.unitPrice,
        })),
        totalAmount: txResult.pricing.total,
        paymentMode: paymentMethod === "cash_on_delivery" ? "COD" : "Prepaid",
        codAmount: paymentMethod === "cash_on_delivery" ? txResult.pricing.total : 0,
      });

      await db.execute(
        `INSERT INTO shipping (
          order_id, courier, waybill, tracking_url, manifest_id, pickup_location,
          status, expected_delivery, delhivery_synced, delhivery_error, raw_response, booked_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [
          orderId,
          delhiveryResult.courier || "Delhivery One Express",
          delhiveryResult.waybill || "",
          delhiveryResult.trackingUrl || "",
          delhiveryResult.manifestId || "",
          delhiveryResult.pickupLocation || "",
          delhiveryResult.status || "",
          delhiveryResult.expectedDelivery || "2–4 Business Days",
          delhiveryResult.delhiverySynced ? 1 : 0,
          delhiveryResult.error || null,
          delhiveryResult.rawResponse ? JSON.stringify(delhiveryResult.rawResponse) : null,
        ]
      );
    } catch (shipErr) {
      console.error("[Delhivery Shipment Booking Warning]:", shipErr);
    }

    const createdList = await fetchFormattedOrders(db, "WHERE o.id = ?", [orderId]);
    const createdOrder = createdList[0];

    return res.status(201).json({
      success: true,
      order: createdOrder,
      deliveryDetails: createdOrder?.deliveryDetails || delhiveryResult,
      delhiverySynced: Boolean(delhiveryResult?.delhiverySynced),
    });
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable(err);
      return res.status(503).json({
        success: false,
        code: "DB_UNAVAILABLE",
        error: "Hostinger MariaDB connection is not available.",
      });
    }
    console.error("[POST /api/orders] Error:", err);
    return res.status(400).json({
      success: false,
      error: err instanceof Error ? err.message : "Failed to create order.",
    });
  }
}

router.post("/", rateLimit({ windowMs: 60_000, max: 20, keyPrefix: "ord" }), handleCreateOrder);
router.post("/confirm", rateLimit({ windowMs: 60_000, max: 20, keyPrefix: "ordc" }), handleCreateOrder);

export async function cancelOrderInTransaction(
  conn,
  { key, phone, reason, isAdmin = false } = {}
) {
  const cleanKey = String(key || "").trim();
  const cleanPhone = normalizePhone(phone);
  if (!cleanKey) {
    const err = new Error("Order number is required.");
    err.statusCode = 400;
    throw err;
  }

  const [rows] = await conn.execute(
    "SELECT * FROM orders WHERE id = ? OR order_number = ? OR invoice_number = ? LIMIT 1 FOR UPDATE",
    [cleanKey, cleanKey, cleanKey]
  );
  if (!Array.isArray(rows) || rows.length === 0) {
    const err = new Error("Order not found. Please check your Order ID or Invoice Number.");
    err.statusCode = 404;
    throw err;
  }

  const order = rows[0];
  if (!isAdmin) {
    if (!cleanPhone || cleanPhone.length < 10 || cleanPhone !== normalizePhone(order.customer_phone)) {
      const err = new Error("Mobile number does not match the order record.");
      err.statusCode = 403;
      throw err;
    }
    if (order.status === "cancelled") {
      return { alreadyCancelled: true, orderId: order.id, order };
    }
    if (order.status === "delivered") {
      const err = new Error(
        "This order has already been delivered. Please submit a 24-hour Return Request instead."
      );
      err.statusCode = 400;
      throw err;
    }
    const createdMs = new Date(order.created_at).getTime();
    const hoursElapsed = Number.isFinite(createdMs) ? (Date.now() - createdMs) / (1000 * 60 * 60) : 0;
    if (hoursElapsed > 6) {
      const err = new Error(
        "The 6-hour cancellation window has expired. Please use the 24-hour delivery return policy after delivery if applicable."
      );
      err.statusCode = 400;
      throw err;
    }
  } else if (order.status === "cancelled") {
    return { alreadyCancelled: true, orderId: order.id, order };
  }

  const cleanReason = String(reason || "Customer requested cancellation").trim().slice(0, 500);
  await conn.execute(
    `UPDATE orders
     SET status = 'cancelled', return_status = 'cancelled',
         cancellation_reason = ?, cancelled_at = NOW()
     WHERE id = ?`,
    [cleanReason, order.id]
  );

  // Restock inventory
  const [items] = await conn.execute(
    "SELECT product_id, quantity FROM order_items WHERE order_id = ?",
    [order.id]
  );
  for (const item of Array.isArray(items) ? items : []) {
    await conn.execute(
      "UPDATE inventory SET stock_qty = stock_qty + ? WHERE product_id = ?",
      [item.quantity, item.product_id]
    );
    await conn.execute(
      "UPDATE products SET stock_qty = stock_qty + ?, in_stock = 1 WHERE id = ?",
      [item.quantity, item.product_id]
    );
  }

  return { alreadyCancelled: false, orderId: order.id, order, reason: cleanReason };
}

// POST /api/orders/cancel -> Customer 6-hour cancellation OR admin cancellation
router.post(
  "/cancel",
  rateLimit({ windowMs: 60_000, max: 15, keyPrefix: "cancel" }),
  async (req, res) => {
    if (!isDbConfigured()) {
      return res.status(503).json({ success: false, error: "Database unavailable." });
    }
    const { orderNumber, phone, reason, refundUpiOrAccount } = req.body || {};
    const key = String(orderNumber || "").trim();
    const cleanPhone = normalizePhone(phone);
    const auth = await resolveAdminAuth(req);

    if (!key) {
      return res.status(400).json({ success: false, error: "Order number is required." });
    }

    try {
      const result = await withTransaction((conn) =>
        cancelOrderInTransaction(conn, {
          key,
          phone: cleanPhone,
          reason,
          isAdmin: auth.authenticated,
        })
      );

      // Best-effort log so customer cancellations also appear in Admin Returns/Cancellations
      if (!result.alreadyCancelled && result.order) {
        try {
          const [logRows] = await db.execute(
            "SELECT setting_value FROM store_settings WHERE setting_key = ? LIMIT 1",
            ["return_requests_log"]
          );
          let existing = [];
          if (Array.isArray(logRows) && logRows[0]?.setting_value) {
            const parsed = JSON.parse(logRows[0].setting_value);
            if (Array.isArray(parsed)) existing = parsed;
          }
          const logEntry = {
            id: `ret-${crypto.randomUUID()}`,
            orderNumber: result.order.order_number,
            invoiceNumber: result.order.invoice_number,
            customerName: String(result.order.customer_name || "").slice(0, 120),
            customerPhone: normalizePhone(result.order.customer_phone),
            customerEmail: String(result.order.customer_email || "").slice(0, 191),
            productName: "Order Cancellation",
            requestType: "cancellation_6h",
            reason: result.reason,
            details: "",
            refundUpiOrAccount: String(refundUpiOrAccount || "").trim().slice(0, 160),
            createdAt: new Date().toISOString(),
            status: "CANCELLED",
          };
          await db.execute(
            `INSERT INTO store_settings (setting_key, setting_value, updated_by)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)`,
            [
              "return_requests_log",
              JSON.stringify([logEntry, ...existing].slice(0, 500)),
              auth.authenticated ? auth.user?.email || "admin" : cleanPhone || "customer",
            ]
          );
        } catch {
          // Non-fatal: order cancellation already committed
        }
      }

      const updated = await fetchFormattedOrders(db, "WHERE o.id = ?", [result.orderId]);
      return res.json({
        success: true,
        alreadyCancelled: result.alreadyCancelled,
        order: updated[0],
      });
    } catch (err) {
      if (isDbConnectionError(err)) {
        markDbUnreachable();
        return res.status(503).json({
          success: false,
          error: "Store database is temporarily unavailable. Please try again shortly.",
        });
      }
      const statusCode =
        err && typeof err === "object" && "statusCode" in err && Number.isInteger(err.statusCode)
          ? err.statusCode
          : 400;
      return res.status(statusCode).json({
        success: false,
        error: err instanceof Error ? err.message : "Cancellation failed.",
      });
    }
  }
);

// PUT /api/orders/:id -> Admin order update (status, shipping, payment, returnStatus)
router.put("/:id", requireAdmin(), async (req, res) => {
  if (!isDbConfigured()) {
    return res.status(503).json({ success: false, error: "Database unavailable." });
  }
  const key = String(req.params.id || "").trim();
  const body = req.body || {};

  try {
    const orderId = await withTransaction(async (conn) => {
      const [rows] = await conn.execute(
        "SELECT * FROM orders WHERE id = ? OR order_number = ? LIMIT 1 FOR UPDATE",
        [key, key]
      );
      if (!Array.isArray(rows) || rows.length === 0) {
        throw new Error("Order not found.");
      }
      const existing = rows[0];
      const nextStatus = ["pending", "confirmed", "dispatched", "delivered", "cancelled"].includes(
        body.status
      )
        ? body.status
        : existing.status;
      const nextPaymentStatus = ["PENDING", "PAID", "COD_PENDING_DELIVERY", "FAILED", "REFUNDED"].includes(
        body.paymentStatus
      )
        ? body.paymentStatus
        : existing.payment_status;
      const allowedReturnStatuses = [
        "none",
        "cancellation_pending",
        "return_pending",
        "approved",
        "rejected",
        "cancelled",
      ];
      const nextReturnStatus = allowedReturnStatuses.includes(body.returnStatus)
        ? body.returnStatus
        : existing.return_status;

      await conn.execute(
        `UPDATE orders
         SET status = ?,
             payment_status = ?,
             return_status = ?,
             return_reason = COALESCE(?, return_reason),
             cancellation_reason = COALESCE(?, cancellation_reason),
             delivered_at = CASE WHEN ? = 'delivered' AND delivered_at IS NULL THEN NOW() ELSE delivered_at END,
             cancelled_at = CASE WHEN ? = 'cancelled' AND cancelled_at IS NULL THEN NOW() ELSE cancelled_at END
         WHERE id = ?`,
        [
          nextStatus,
          nextPaymentStatus,
          nextReturnStatus,
          body.returnReason ?? null,
          body.cancellationReason ?? null,
          nextStatus,
          nextStatus,
          existing.id,
        ]
      );

      if (existing.status !== "cancelled" && nextStatus === "cancelled") {
        const [items] = await conn.execute(
          "SELECT product_id, quantity FROM order_items WHERE order_id = ?",
          [existing.id]
        );
        for (const item of Array.isArray(items) ? items : []) {
          await conn.execute(
            "UPDATE inventory SET stock_qty = stock_qty + ? WHERE product_id = ?",
            [item.quantity, item.product_id]
          );
          await conn.execute(
            "UPDATE products SET stock_qty = stock_qty + ?, in_stock = 1 WHERE id = ?",
            [item.quantity, item.product_id]
          );
        }
      }

      if (body.deliveryDetails) {
        const d = body.deliveryDetails;
        await conn.execute(
          `INSERT INTO shipping (
            order_id, courier, waybill, tracking_url, manifest_id, pickup_location,
            status, expected_delivery, delhivery_synced, delhivery_error, booked_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
          ON DUPLICATE KEY UPDATE
            courier = VALUES(courier),
            waybill = VALUES(waybill),
            tracking_url = VALUES(tracking_url),
            manifest_id = VALUES(manifest_id),
            pickup_location = VALUES(pickup_location),
            status = VALUES(status),
            expected_delivery = VALUES(expected_delivery),
            delhivery_synced = VALUES(delhivery_synced),
            delhivery_error = VALUES(delhivery_error)`,
          [
            existing.id,
            d.courier || "Delhivery One Express",
            d.trackingNumber || "",
            d.trackingUrl || "",
            d.manifestId || "",
            d.pickupLocation || "",
            d.status || "",
            d.expectedDelivery || "",
            d.delhiverySynced ? 1 : 0,
            d.delhiveryError || null,
          ]
        );
      }

      return existing.id;
    });

    const updated = await fetchFormattedOrders(db, "WHERE o.id = ?", [orderId]);
    return res.json({ success: true, order: updated[0] });
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable(err);
      return res.status(503).json({
        success: false,
        code: "DB_UNAVAILABLE",
        error: "Hostinger MariaDB connection is not available.",
      });
    }
    console.error("[PUT /api/orders/:id] Error:", err);
    return res.status(400).json({
      success: false,
      error: err instanceof Error ? err.message : "Failed to update order.",
    });
  }
});

export default router;
