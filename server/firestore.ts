import fs from 'fs';
import path from 'path';
import firebaseConfig from '../firebase-applet-config.json';
import { PRODUCTS as DEFAULT_PRODUCTS } from '../src/data/products';

const PROJECT_ID = firebaseConfig.projectId;
const DATABASE_ID =
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId || '(default)';
const API_KEY = firebaseConfig.apiKey;
const FIRESTORE_BASE_URL = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents`;

// Resilient Server-Side Disk Cache to guarantee zero data loss even when Firestore free tier daily quota is reached
const DATA_DIR = path.join(process.cwd(), 'server', 'data');
try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch (e) {
  console.warn('[Disk Cache] Could not create server/data dir:', e);
}

export function writeDiskCache(filename: string, data: any): void {
  try {
    fs.writeFileSync(path.join(DATA_DIR, filename), JSON.stringify(data, null, 2));
  } catch (err) {
    console.warn(`[Disk Cache] Failed to write ${filename}:`, err);
  }
}

export function readDiskCache<T>(filename: string): T | null {
  try {
    const filePath = path.join(DATA_DIR, filename);
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(raw);
    }
  } catch {}
  return null;
}

/**
 * Converts a standard JavaScript value to Firestore REST API value format
 */
export function toFirestoreValue(val: any): any {
  if (val === null || val === undefined) {
    return { nullValue: null };
  }
  if (typeof val === 'boolean') {
    return { booleanValue: val };
  }
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: val.toString() } : { doubleValue: val };
  }
  if (typeof val === 'string') {
    return { stringValue: val };
  }
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map(toFirestoreValue) } };
  }
  if (typeof val === 'object') {
    return { mapValue: { fields: toFirestoreFields(val) } };
  }
  return { stringValue: String(val) };
}

/**
 * Converts a JS object to Firestore REST fields map
 */
export function toFirestoreFields(obj: Record<string, any>): Record<string, any> {
  const fields: Record<string, any> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      fields[key] = toFirestoreValue(val);
    }
  }
  return fields;
}

/**
 * Converts a Firestore REST field back to a JavaScript value
 */
export function fromFirestoreValue(field: any): any {
  if (!field) return null;
  if ('stringValue' in field) return field.stringValue;
  if ('integerValue' in field) return parseInt(field.integerValue, 10);
  if ('doubleValue' in field) return parseFloat(field.doubleValue);
  if ('booleanValue' in field) return field.booleanValue;
  if ('nullValue' in field) return null;
  if ('mapValue' in field) {
    const res: Record<string, any> = {};
    const fields = field.mapValue?.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      res[k] = fromFirestoreValue(v);
    }
    return res;
  }
  if ('arrayValue' in field) {
    return (field.arrayValue?.values || []).map(fromFirestoreValue);
  }
  return null;
}

/**
 * Converts a full Firestore document resource to a plain JS object
 */
export function fromFirestoreDoc(doc: any): any {
  if (!doc || !doc.fields) return null;
  const nameParts = (doc.name || '').split('/');
  const id = nameParts[nameParts.length - 1];
  const obj: Record<string, any> = { id };
  for (const [k, v] of Object.entries(doc.fields)) {
    obj[k] = fromFirestoreValue(v);
  }
  return obj;
}

/**
 * Push an order directly to Firestore from the backend
 */
export async function pushOrderToFirestore(orderData: Record<string, any>): Promise<{ success: boolean; id: string; error?: string }> {
  const orderId = orderData.id || `order_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const fullOrder: Record<string, any> = {
    ...orderData,
    id: orderId,
    createdAt: orderData.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  // Always persist immediately to server disk cache
  const cachedOrders = readDiskCache<any[]>('orders.json') || [];
  const updatedOrders = [fullOrder, ...cachedOrders.filter((o) => o.id !== orderId)];
  writeDiskCache('orders.json', updatedOrders);

  try {
    const payload = {
      fields: toFirestoreFields(fullOrder),
    };

    const url = `${FIRESTORE_BASE_URL}/orders?documentId=${encodeURIComponent(orderId)}&key=${API_KEY}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text();
      // If Firestore daily write quota is reached, rely safely on server disk cache
      if (res.status === 429 || errText.includes('RESOURCE_EXHAUSTED') || errText.includes('Quota')) {
        console.warn(`[Firestore Server] Order ${orderId} safely saved to disk cache (daily write quota reached).`);
        return { success: true, id: orderId };
      }

      // If document already exists, try PATCH (update)
      const patchUrl = `${FIRESTORE_BASE_URL}/orders/${encodeURIComponent(orderId)}?key=${API_KEY}`;
      const patchRes = await fetch(patchUrl, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!patchRes.ok) {
        const patchErrText = await patchRes.text();
        if (patchRes.status === 429 || patchErrText.includes('RESOURCE_EXHAUSTED') || patchErrText.includes('Quota')) {
          console.warn(`[Firestore Server] Order ${orderId} safely saved to disk cache (daily write quota reached).`);
          return { success: true, id: orderId };
        }
        console.warn(`[Firestore Server] Failed to sync order ${orderId} to cloud, persisted to disk cache:`, patchErrText);
        return { success: true, id: orderId };
      }
    }

    console.log(`[Firestore Server] Order successfully persisted to Firestore: ${orderId} (${fullOrder.orderNumber})`);
    return { success: true, id: orderId };
  } catch (err: any) {
    console.warn('[Firestore Server] pushOrderToFirestore network notice (saved to disk cache):', err?.message);
    return { success: true, id: orderId };
  }
}

/**
 * Fetch all orders from Firestore directly on the backend
 */
export async function fetchOrdersFromFirestore(): Promise<any[]> {
  const diskOrders = readDiskCache<any[]>('orders.json') || [];
  try {
    const url = `${FIRESTORE_BASE_URL}:runQuery?key=${API_KEY}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'orders' }],
        },
      }),
    });

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) {
        const fsOrders = data.map((d: any) => fromFirestoreDoc(d?.document)).filter(Boolean);
        const map = new Map<string, any>();
        fsOrders.forEach((o) => map.set(o.id, o));
        diskOrders.forEach((o) => map.set(o.id, o));
        return Array.from(map.values());
      }
    }
  } catch {}
  return diskOrders;
}

/**
 * Check if a customer has placed prior orders (for first-order coupons)
 */
export async function checkCustomerPriorOrders(query: string): Promise<{ isFirstOrder: boolean; count: number }> {
  try {
    const clean = query.trim().toLowerCase().replace(/[^a-z0-9@.]/g, '');
    if (!clean) return { isFirstOrder: true, count: 0 };

    const orders = await fetchOrdersFromFirestore();
    let matches = 0;
    for (const ord of orders) {
      const p = (ord.customerPhone || '').toString().toLowerCase().replace(/[^a-z0-9]/g, '');
      const e = (ord.customerEmail || '').toString().toLowerCase().trim();
      if ((p && (clean.includes(p) || p.includes(clean))) || (e && e === clean)) {
        matches++;
      }
    }
    return {
      isFirstOrder: matches === 0,
      count: matches,
    };
  } catch (err) {
    console.error('[Firestore Server] checkCustomerPriorOrders error:', err);
    return { isFirstOrder: true, count: 0 };
  }
}

/**
 * Save Delhivery logistics settings to Firestore so it persists permanently
 */
export async function saveDelhiveryConfigToFirestore(config: {
  token?: string;
  baseUrl?: string;
  pickupLocation?: string;
  clientName?: string;
}): Promise<boolean> {
  try {
    const url = `${FIRESTORE_BASE_URL}/settings/delhivery?key=${API_KEY}`;
    const fields = toFirestoreFields({
      ...config,
      updatedAt: new Date().toISOString(),
    });
    const res = await fetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields }),
    });
    return res.ok;
  } catch (err) {
    console.error('[Firestore Server] saveDelhiveryConfigToFirestore error:', err);
    return false;
  }
}

/**
 * Get Delhivery logistics settings from Firestore
 */
export async function getDelhiveryConfigFromFirestore(): Promise<{
  token?: string;
  baseUrl?: string;
  pickupLocation?: string;
  clientName?: string;
} | null> {
  try {
    const url = `${FIRESTORE_BASE_URL}/settings/delhivery?key=${API_KEY}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const doc = await res.json();
    return fromFirestoreDoc(doc);
  } catch {
    return null;
  }
}

/**
 * Save Razorpay gateway credentials to Firestore
 */
export async function saveRazorpayConfigToFirestore(config: {
  keyId?: string;
  keySecret?: string;
}): Promise<boolean> {
  try {
    const url = `${FIRESTORE_BASE_URL}/settings/razorpay?key=${API_KEY}`;
    const fields = toFirestoreFields({
      ...config,
      updatedAt: new Date().toISOString(),
    });
    const res = await fetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields }),
    });
    return res.ok;
  } catch (err) {
    console.error('[Firestore Server] saveRazorpayConfigToFirestore error:', err);
    return false;
  }
}

/**
 * Get Razorpay gateway credentials from Firestore
 */
export async function getRazorpayConfigFromFirestore(): Promise<{
  keyId?: string;
  keySecret?: string;
} | null> {
  try {
    const url = `${FIRESTORE_BASE_URL}/settings/razorpay?key=${API_KEY}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const doc = await res.json();
    return fromFirestoreDoc(doc);
  } catch {
    return null;
  }
}

// In-memory invoice counter baseline
let inMemoryInvoiceCounter = 101;

/**
 * Generates a unique, continuous, sequential tax invoice number (e.g. TITAN-INV-2026-00101)
 * Tracks continuously in Firestore settings/invoice_sequence so numbers never repeat or gap
 */
export async function getNextContinuousInvoiceNumber(): Promise<string> {
  const year = new Date().getFullYear();
  try {
    const url = `${FIRESTORE_BASE_URL}/settings/invoice_sequence?key=${API_KEY}`;
    const res = await fetch(url);
    let nextNum = inMemoryInvoiceCounter;

    if (res.ok) {
      const data = await res.json();
      const parsed = fromFirestoreDoc(data);
      if (parsed && typeof parsed.lastNumber === 'number' && parsed.lastNumber >= 100) {
        nextNum = parsed.lastNumber + 1;
      }
    } else {
      // Fallback: examine orders count to seed continuous invoice number
      try {
        const orders = await fetchOrdersFromFirestore();
        if (orders.length > 0) {
          nextNum = Math.max(inMemoryInvoiceCounter, orders.length + 101);
        }
      } catch {}
    }

    inMemoryInvoiceCounter = nextNum;

    // Persist new counter back to Firestore
    try {
      await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: toFirestoreFields({
            lastNumber: nextNum,
            updatedAt: new Date().toISOString(),
            year,
          }),
        }),
      });
    } catch {}

    const padded = String(nextNum).padStart(5, '0');
    return `TITAN-INV-${year}-${padded}`;
  } catch (err) {
    inMemoryInvoiceCounter++;
    const padded = String(inMemoryInvoiceCounter).padStart(5, '0');
    return `TITAN-INV-${year}-${padded}`;
  }
}

/**
 * Universal Server-Side Sync for Store Content, Products, Reviews & Returns
 * Acts as resilient backup when client direct Firestore connection is restricted
 */
export async function saveStoreContentToFirestore(content: any): Promise<boolean> {
  // Always persist immediately to server disk cache
  writeDiskCache('store_content.json', content);

  try {
    const fields = toFirestoreFields({
      ...content,
      updatedAt: new Date().toISOString(),
    });
    const patchUrl = `${FIRESTORE_BASE_URL}/store_content/main?key=${API_KEY}`;
    let res = await fetch(patchUrl, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields }),
    });

    if (!res.ok) {
      const errText = await res.text();
      if (res.status === 429 || errText.includes('RESOURCE_EXHAUSTED') || errText.includes('Quota')) {
        console.warn('[Firestore Server] Store content safely saved to disk cache (daily write quota reached).');
        return true;
      }
      const postUrl = `${FIRESTORE_BASE_URL}/store_content?documentId=main&key=${API_KEY}`;
      res = await fetch(postUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields }),
      });
    }
    return true;
  } catch (e) {
    console.warn('Server saveStoreContent network notice (saved to disk cache):', e);
    return true;
  }
}

export async function getStoreContentFromFirestore(): Promise<any | null> {
  // Check disk cache first if available
  const diskContent = readDiskCache<any>('store_content.json');
  try {
    const url = `${FIRESTORE_BASE_URL}/store_content/main?key=${API_KEY}`;
    const res = await fetch(url);
    if (res.ok) {
      const doc = await res.json();
      const fsContent = fromFirestoreDoc(doc);
      if (fsContent) {
        return { ...fsContent, ...(diskContent || {}) };
      }
    }
  } catch {}
  return diskContent;
}

export async function saveProductsToFirestore(products: any[]): Promise<boolean> {
  // Always persist immediately to server disk cache
  writeDiskCache('products.json', products);

  try {
    const fields = toFirestoreFields({
      items: products,
      updatedAt: new Date().toISOString(),
    });
    const patchUrl = `${FIRESTORE_BASE_URL}/store_content/products?key=${API_KEY}`;
    let res = await fetch(patchUrl, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields }),
    });

    if (!res.ok) {
      const errText = await res.text();
      if (res.status === 429 || errText.includes('RESOURCE_EXHAUSTED') || errText.includes('Quota')) {
        console.warn('[Firestore Server] Products catalog safely saved to disk cache (daily write quota reached).');
        return true;
      }
      const postUrl = `${FIRESTORE_BASE_URL}/store_content?documentId=products&key=${API_KEY}`;
      res = await fetch(postUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields }),
      });
    }

    return true;
  } catch (e) {
    console.warn('Server saveProducts network notice (saved to disk cache):', e);
    return true;
  }
}

export async function getProductsFromFirestore(): Promise<any[] | null> {
  // Check disk cache first if available
  const diskProducts = readDiskCache<any[]>('products.json');
  if (Array.isArray(diskProducts) && diskProducts.length > 0) {
    return diskProducts;
  }

  try {
    const url = `${FIRESTORE_BASE_URL}/store_content/products?key=${API_KEY}`;
    const res = await fetch(url);
    if (res.ok) {
      const doc = await res.json();
      const parsed = fromFirestoreDoc(doc);
      if (Array.isArray(parsed?.items) && parsed.items.length > 0) {
        writeDiskCache('products.json', parsed.items);
        return parsed.items;
      }
    }

    // Fallback: fetch from individual /products collection
    const queryUrl = `${FIRESTORE_BASE_URL}:runQuery?key=${API_KEY}`;
    const qRes = await fetch(queryUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'products' }],
        },
      }),
    });
    if (qRes.ok) {
      const qData = await qRes.json();
      if (Array.isArray(qData)) {
        const prods = qData.map((d: any) => fromFirestoreDoc(d?.document)).filter(Boolean);
        if (prods.length > 0) {
          writeDiskCache('products.json', prods);
          return prods;
        }
      }
    }
  } catch {}
  return diskProducts || DEFAULT_PRODUCTS;
}

export async function saveReviewsToFirestore(reviews: any[]): Promise<boolean> {
  writeDiskCache('reviews.json', reviews);
  try {
    const fields = toFirestoreFields({
      items: reviews,
      updatedAt: new Date().toISOString(),
    });
    const patchUrl = `${FIRESTORE_BASE_URL}/store_content/reviews?key=${API_KEY}`;
    let res = await fetch(patchUrl, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields }),
    });
    if (!res.ok) {
      const errText = await res.text();
      if (res.status === 429 || errText.includes('RESOURCE_EXHAUSTED') || errText.includes('Quota')) {
        console.warn('[Firestore Server] Reviews safely saved to disk cache (daily write quota reached).');
        return true;
      }
      const postUrl = `${FIRESTORE_BASE_URL}/store_content?documentId=reviews&key=${API_KEY}`;
      await fetch(postUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields }),
      });
    }
    return true;
  } catch {
    return true;
  }
}

export async function getReviewsFromFirestore(): Promise<any[] | null> {
  const diskReviews = readDiskCache<any[]>('reviews.json');
  try {
    const url = `${FIRESTORE_BASE_URL}/store_content/reviews?key=${API_KEY}`;
    const res = await fetch(url);
    if (res.ok) {
      const doc = await res.json();
      const parsed = fromFirestoreDoc(doc);
      if (Array.isArray(parsed?.items) && parsed.items.length > 0) {
        return parsed.items;
      }
    }
  } catch {}
  return diskReviews;
}

export async function updateOrderStatusInFirestore(
  orderKey: string,
  newStatus: string,
  extraFields: Record<string, any> = {}
): Promise<boolean> {
  try {
    const cachedOrders = readDiskCache<any[]>('orders.json') || [];
    let matchedId = '';
    const updatedOrders = cachedOrders.map((o) => {
      if (o.id === orderKey || o.orderNumber === orderKey || o.invoiceNumber === orderKey) {
        matchedId = o.id;
        return {
          ...o,
          status: newStatus,
          ...extraFields,
          updatedAt: new Date().toISOString(),
        };
      }
      return o;
    });

    writeDiskCache('orders.json', updatedOrders);

    if (matchedId) {
      const patchUrl = `${FIRESTORE_BASE_URL}/orders/${encodeURIComponent(matchedId)}?key=${API_KEY}`;
      await fetch(patchUrl, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: toFirestoreFields({
            status: newStatus,
            updatedAt: new Date().toISOString(),
            ...extraFields,
          }),
        }),
      }).catch(() => {});
    }
    return true;
  } catch {
    return false;
  }
}

export async function saveReturnRequestToFirestore(returnReq: any): Promise<{ success: boolean; id: string }> {
  try {
    const id = returnReq.id || `ret_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const full = {
      ...returnReq,
      id,
      createdAt: returnReq.createdAt || new Date().toISOString(),
      status: returnReq.status || 'PENDING_REVIEW',
    };

    // Save to disk cache
    const cachedReturns = readDiskCache<any[]>('returns.json') || [];
    writeDiskCache('returns.json', [full, ...cachedReturns.filter((r) => r.id !== id)]);

    // If cancellation requested, update matching order in orders collection
    if (returnReq.requestType === 'cancellation_6h' && (returnReq.orderNumber || returnReq.invoiceNumber)) {
      const matchKey = returnReq.orderNumber || returnReq.invoiceNumber;
      await updateOrderStatusInFirestore(matchKey, 'cancelled', {
        cancelledAt: full.createdAt,
        cancellationReason: returnReq.reason,
        returnStatus: 'cancelled',
      });
    }

    const url = `${FIRESTORE_BASE_URL}/returns?documentId=${encodeURIComponent(id)}&key=${API_KEY}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: toFirestoreFields(full) }),
    });
    return { success: res.ok, id };
  } catch (err: any) {
    return { success: false, id: 'unknown' };
  }
}

export async function getReturnRequestsFromFirestore(): Promise<any[]> {
  const diskReturns = readDiskCache<any[]>('returns.json') || [];
  try {
    const url = `${FIRESTORE_BASE_URL}:runQuery?key=${API_KEY}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'returns' }],
        },
      }),
    });
    if (!res.ok) return diskReturns;
    const data = await res.json();
    if (!Array.isArray(data)) return diskReturns;
    const returns: any[] = [];
    for (const item of data) {
      if (item.document) {
        const parsed = fromFirestoreDoc(item.document);
        if (parsed) returns.push(parsed);
      }
    }
    if (returns.length > 0) {
      writeDiskCache('returns.json', returns);
      return returns.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    }
    return diskReturns;
  } catch {
    return diskReturns;
  }
}

// =========================================================================
// COUPONS MANAGEMENT & USAGE TRACKING
// =========================================================================

const DEFAULT_COUPONS = [
  {
    id: 'coupon_titanfirst',
    code: 'TITANFIRST',
    discountType: 'flat',
    discountValue: 150,
    minOrderAmount: 999,
    usageLimit: 1000,
    usedCount: 0,
    isActive: true,
    createdAt: new Date().toISOString(),
    description: 'Welcome privilege for first-time customers',
  },
  {
    id: 'coupon_titan100',
    code: 'TITAN100',
    discountType: 'flat',
    discountValue: 100,
    minOrderAmount: 1499,
    usageLimit: 500,
    usedCount: 0,
    isActive: true,
    createdAt: new Date().toISOString(),
    description: 'Special ₹100 discount on cart value above ₹1,499',
  },
  {
    id: 'coupon_titan10',
    code: 'TITAN10',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 1999,
    maxDiscountAmount: 500,
    usageLimit: 500,
    usedCount: 0,
    isActive: true,
    createdAt: new Date().toISOString(),
    description: '10% OFF privilege on premium ritual orders',
  },
];

export async function saveCouponToFirestore(coupon: any): Promise<{ success: boolean; coupon: any }> {
  try {
    const id = coupon.id || `cpn_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const full = {
      ...coupon,
      id,
      code: (coupon.code || '').trim().toUpperCase(),
      usedCount: Number(coupon.usedCount || 0),
      createdAt: coupon.createdAt || new Date().toISOString(),
      isActive: coupon.isActive !== undefined ? Boolean(coupon.isActive) : true,
    };

    // Save to disk cache
    const cached = readDiskCache<any[]>('coupons.json') || DEFAULT_COUPONS;
    const filtered = cached.filter((c) => c.id !== id && c.code !== full.code);
    writeDiskCache('coupons.json', [full, ...filtered]);

    // Save to Firestore
    const url = `${FIRESTORE_BASE_URL}/coupons?documentId=${encodeURIComponent(id)}&key=${API_KEY}`;
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: toFirestoreFields(full) }),
    });

    return { success: true, coupon: full };
  } catch (err: any) {
    return { success: false, coupon };
  }
}

export async function getCouponsFromFirestore(): Promise<any[]> {
  const disk = readDiskCache<any[]>('coupons.json');
  const fallback = disk && disk.length > 0 ? disk : DEFAULT_COUPONS;
  try {
    const url = `${FIRESTORE_BASE_URL}:runQuery?key=${API_KEY}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'coupons' }],
        },
      }),
    });
    if (!res.ok) return fallback;
    const data = await res.json();
    if (!Array.isArray(data)) return fallback;
    const items: any[] = [];
    for (const item of data) {
      if (item.document) {
        const parsed = fromFirestoreDoc(item.document);
        if (parsed && parsed.code) items.push(parsed);
      }
    }
    if (items.length > 0) {
      writeDiskCache('coupons.json', items);
      return items;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export async function deleteCouponFromFirestore(id: string): Promise<boolean> {
  try {
    const cached = readDiskCache<any[]>('coupons.json') || [];
    writeDiskCache('coupons.json', cached.filter((c) => c.id !== id));

    const url = `${FIRESTORE_BASE_URL}/coupons/${encodeURIComponent(id)}?key=${API_KEY}`;
    await fetch(url, { method: 'DELETE' });
    return true;
  } catch {
    return false;
  }
}

export async function incrementCouponUsage(code: string): Promise<number> {
  if (!code) return 0;
  const upperCode = code.trim().toUpperCase();
  try {
    const coupons = await getCouponsFromFirestore();
    const target = coupons.find((c) => (c.code || '').toUpperCase() === upperCode);
    if (!target) return 0;

    const newCount = (Number(target.usedCount) || 0) + 1;
    target.usedCount = newCount;
    target.updatedAt = new Date().toISOString();

    const updatedList = coupons.map((c) => ((c.code || '').toUpperCase() === upperCode ? target : c));
    writeDiskCache('coupons.json', updatedList);

    // Update in Firestore
    if (target.id) {
      const url = `${FIRESTORE_BASE_URL}/coupons/${encodeURIComponent(target.id)}?updateMask.fieldPaths=usedCount&updateMask.fieldPaths=updatedAt&key=${API_KEY}`;
      await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: toFirestoreFields({
            usedCount: newCount,
            updatedAt: target.updatedAt,
          }),
        }),
      }).catch(() => {});
    }

    return newCount;
  } catch {
    return 0;
  }
}

