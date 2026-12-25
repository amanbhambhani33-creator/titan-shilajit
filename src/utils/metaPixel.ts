/**
 * Analytics & Conversion Tracking Utility
 * - Google Analytics 4 (Measurement ID: G-W32TD4X6VZ)
 * - Meta (Facebook) Pixel (Pixel ID: 2259396398250591)
 *
 * Full e-commerce funnel with duplicate-purchase prevention:
 * - page_view / PageView
 * - view_item_list
 * - select_item
 * - view_item / ViewContent
 * - add_to_cart / AddToCart
 * - view_cart
 * - begin_checkout / InitiateCheckout
 * - add_payment_info / AddPaymentInfo
 * - purchase / Purchase (strictly deduplicated per transaction_id)
 */

export const META_PIXEL_ID = '2259396398250591';
export const GA_MEASUREMENT_ID = 'G-W32TD4X6VZ';
const PURCHASE_DEDUP_KEY = 'titan_tracked_purchases_v1';
const trackedPurchaseMemory = new Set<string>();

declare global {
  interface Window {
    fbq?: (...args: any[]) => void;
    _fbq?: any;
    dataLayer?: any[];
    gtag?: (...args: any[]) => void;
  }
}

function hasTrackedPurchase(orderId: string): boolean {
  if (trackedPurchaseMemory.has(orderId)) return true;
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(PURCHASE_DEDUP_KEY);
    if (!raw) return false;
    const list = JSON.parse(raw);
    return Array.isArray(list) && list.includes(orderId);
  } catch {
    return false;
  }
}

function markPurchaseTracked(orderId: string): void {
  trackedPurchaseMemory.add(orderId);
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(PURCHASE_DEDUP_KEY);
    const prev = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(prev) ? prev.filter((x) => typeof x === 'string') : [];
    if (!list.includes(orderId)) {
      list.push(orderId);
      // Keep last 50 order IDs to avoid unbounded storage growth
      window.localStorage.setItem(PURCHASE_DEDUP_KEY, JSON.stringify(list.slice(-50)));
    }
  } catch {
    // Non-fatal storage restriction
  }
}

/**
 * Safely invokes window.fbq if initialized
 */
export const trackFbq = (
  action: string,
  eventName: string,
  params?: Record<string, any>,
  options?: Record<string, any>
) => {
  if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
    try {
      if (params && options) {
        window.fbq(action, eventName, params, options);
      } else if (params) {
        window.fbq(action, eventName, params);
      } else {
        window.fbq(action, eventName);
      }
    } catch (err) {
      console.warn('[Meta Pixel] Error tracking event:', eventName, err);
    }
  }
};

/**
 * Safely invokes window.gtag if initialized
 */
export const trackGtag = (...args: any[]) => {
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    try {
      window.gtag(...args);
    } catch (err) {
      console.warn('[Google Analytics] Error tracking event:', err);
    }
  }
};

/**
 * Track PageView event (SPA route transitions)
 */
export const trackPageView = (url?: string) => {
  trackFbq('track', 'PageView');
  if (typeof window !== 'undefined') {
    trackGtag('event', 'page_view', {
      page_path: url || window.location.pathname + window.location.search,
      page_title: document.title,
    });
  }
};

/**
 * Track view_item_list when browsing catalog pages
 */
export const trackViewItemList = (
  listName: string,
  products: Array<{ id?: string; slug?: string; name?: string; price?: number; category?: string }>
) => {
  if (!Array.isArray(products) || products.length === 0) return;
  trackGtag('event', 'view_item_list', {
    item_list_name: listName,
    items: products.map((p, idx) => ({
      item_id: p.id || p.slug || `item-${idx}`,
      item_name: p.name || 'Titan Shilajit',
      item_brand: 'Titan Shilajit',
      item_category: p.category || 'Shilajit',
      price: Number(p.price || 0),
      index: idx,
    })),
  });
};

/**
 * Track select_item when clicking a product card
 */
export const trackSelectItem = (
  listName: string,
  product: { id?: string; slug?: string; name?: string; price?: number; category?: string }
) => {
  trackGtag('event', 'select_item', {
    item_list_name: listName,
    items: [
      {
        item_id: product.id || product.slug || 'product',
        item_name: product.name || 'Titan Shilajit',
        item_brand: 'Titan Shilajit',
        item_category: product.category || 'Shilajit',
        price: Number(product.price || 0),
      },
    ],
  });
};

/**
 * Track ViewContent / view_item when viewing a product page
 */
export const trackViewContent = (product: {
  id?: string;
  name?: string;
  price?: number;
  category?: string;
  slug?: string;
}) => {
  const prodId = product.id || product.slug || 'product';
  const prodPrice = Number(product.price || 0);

  trackFbq('track', 'ViewContent', {
    content_name: product.name,
    content_ids: [prodId],
    content_type: 'product',
    value: prodPrice,
    currency: 'INR',
  });

  trackGtag('event', 'view_item', {
    currency: 'INR',
    value: prodPrice,
    items: [
      {
        item_id: prodId,
        item_name: product.name,
        item_brand: 'Titan Shilajit',
        price: prodPrice,
        item_category: product.category || 'Shilajit',
      },
    ],
  });
};

/**
 * Track AddToCart / add_to_cart event
 */
export const trackAddToCart = (item: {
  id?: string;
  name?: string;
  price: number;
  quantity?: number;
  packName?: string;
}) => {
  const qty = item.quantity || 1;
  const name = item.name ? `${item.name}${item.packName ? ` (${item.packName})` : ''}` : 'Titan Product';
  const itemId = item.id || 'item';
  const unitPrice = Number(item.price || 0);

  trackFbq('track', 'AddToCart', {
    content_name: name,
    content_ids: [itemId],
    content_type: 'product',
    value: unitPrice * qty,
    currency: 'INR',
    num_items: qty,
  });

  trackGtag('event', 'add_to_cart', {
    currency: 'INR',
    value: unitPrice * qty,
    items: [
      {
        item_id: itemId,
        item_name: name,
        item_brand: 'Titan Shilajit',
        item_variant: item.packName,
        price: unitPrice,
        quantity: qty,
      },
    ],
  });
};

/**
 * Track view_cart when the cart drawer opens with items
 */
export const trackViewCart = (
  items: Array<{ id?: string; productId?: string; name?: string; price?: number; quantity?: number }>,
  totalAmount: number
) => {
  if (!Array.isArray(items) || items.length === 0) return;
  trackGtag('event', 'view_cart', {
    currency: 'INR',
    value: Number(totalAmount || 0),
    items: items.map((it) => ({
      item_id: it.productId || it.id || 'item',
      item_name: it.name || 'Titan Shilajit',
      item_brand: 'Titan Shilajit',
      price: Number(it.price || 0),
      quantity: Number(it.quantity || 1),
    })),
  });
};

/**
 * Track InitiateCheckout / begin_checkout event
 */
export const trackInitiateCheckout = (
  totalAmount: number,
  numItems: number,
  items?: Array<{ id?: string; productId?: string; name?: string; price?: number; quantity?: number }>
) => {
  trackFbq('track', 'InitiateCheckout', {
    value: Number(totalAmount || 0),
    currency: 'INR',
    num_items: numItems,
  });

  trackGtag('event', 'begin_checkout', {
    currency: 'INR',
    value: Number(totalAmount || 0),
    items: Array.isArray(items)
      ? items.map((it) => ({
          item_id: it.productId || it.id || 'item',
          item_name: it.name || 'Titan Shilajit',
          item_brand: 'Titan Shilajit',
          price: Number(it.price || 0),
          quantity: Number(it.quantity || 1),
        }))
      : undefined,
  });
};

/**
 * Track add_payment_info / AddPaymentInfo when shopper selects COD or Prepaid
 */
export const trackAddPaymentInfo = (
  paymentType: string,
  totalAmount: number,
  items?: Array<{ id?: string; productId?: string; name?: string; price?: number; quantity?: number }>
) => {
  trackFbq('track', 'AddPaymentInfo', {
    value: Number(totalAmount || 0),
    currency: 'INR',
    content_type: 'product',
  });

  trackGtag('event', 'add_payment_info', {
    currency: 'INR',
    value: Number(totalAmount || 0),
    payment_type: paymentType,
    items: Array.isArray(items)
      ? items.map((it) => ({
          item_id: it.productId || it.id || 'item',
          item_name: it.name || 'Titan Shilajit',
          item_brand: 'Titan Shilajit',
          price: Number(it.price || 0),
          quantity: Number(it.quantity || 1),
        }))
      : undefined,
  });
};

/**
 * Track Purchase / purchase event strictly ONCE per order ID to prevent duplicate revenue reporting
 */
export const trackPurchase = (order: {
  orderNumber?: string;
  id?: string;
  total?: number;
  items?: Array<{ name?: string; id?: string; quantity?: number; price?: number }>;
}) => {
  const orderId = String(order.orderNumber || order.id || '').trim();
  if (!orderId) return;
  if (hasTrackedPurchase(orderId)) return;
  markPurchaseTracked(orderId);

  const totalVal = Number(order.total || 0);
  const safeItems = Array.isArray(order.items) ? order.items : [];

  trackFbq(
    'track',
    'Purchase',
    {
      content_type: 'product',
      content_ids: safeItems.map((i) => i.id || i.name || 'item'),
      value: totalVal,
      currency: 'INR',
      num_items: safeItems.reduce((acc, i) => acc + (i.quantity || 1), 0),
      order_id: orderId,
    },
    { eventID: orderId }
  );

  trackGtag('event', 'purchase', {
    transaction_id: orderId,
    value: totalVal,
    currency: 'INR',
    items: safeItems.map((i) => ({
      item_id: i.id || 'item',
      item_name: i.name || 'Titan Shilajit',
      item_brand: 'Titan Shilajit',
      price: Number(i.price || 0),
      quantity: Number(i.quantity || 1),
    })),
  });
};

/**
 * Track custom event
 */
export const trackCustomEvent = (eventName: string, params?: Record<string, any>) => {
  trackFbq('trackCustom', eventName, params);
  trackGtag('event', eventName, params);
};
