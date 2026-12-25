import fs from "fs";
import path from "path";
import crypto from "crypto";
import { MASTER_PRODUCTS, MASTER_STORE_SETTINGS } from "./masterData.js";

const DEFAULT_RUNTIME_FILE = path.resolve(
  process.cwd(),
  "server",
  "data",
  "store-runtime.json"
);

export function getRuntimeStoreFilePath() {
  if (process.env.STORE_RUNTIME_PATH) {
    return path.resolve(process.cwd(), process.env.STORE_RUNTIME_PATH);
  }
  return DEFAULT_RUNTIME_FILE;
}

export function isExpiredSocialCdnUrl(url) {
  if (!url || typeof url !== "string") return false;
  const lower = url.toLowerCase();
  return lower.includes("fbcdn.net") || lower.includes("scontent.");
}

export function hasBrokenLegacyThumb(url) {
  if (!url || typeof url !== "string") return false;
  return url.includes("846612785_122096826897513507_8894283307521825684_n__1__1dd8421e");
}

export function normalizeServerImagePath(url) {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim().replace(/^["']|["']$/g, "");
  if (!trimmed) return "";
  const uploadsIdx = trimmed.indexOf("/uploads/");
  if (uploadsIdx !== -1) {
    return trimmed.slice(uploadsIdx);
  }
  return trimmed;
}

export function isUnusableImageUrl(url) {
  return isExpiredSocialCdnUrl(url) || hasBrokenLegacyThumb(url);
}

export const DEFAULT_NEW_YEAR_SALE_SEED = {
  enabled: true,
  isHidden: false,
  autoOpenOnVisit: true,
  navLabel: "New Year Sale",
  badgeText: "Christmas & New Year Limited Release",
  headline: "New Year & Christmas Vitality Sale",
  subheadline:
    "Celebrate the season with pure 16,000+ ft Himalayan Shilajit Resin and Forest Honey Sticks at exclusive festive vault pricing.",
  curiosityTeaser:
    "Limited festive allocation — once the countdown closes or vault stock is claimed, standard MRP resumes automatically.",
  promoCodeNote:
    "No coupon codes (including FIRST50) or extra prepaid discounts are applicable on New Year & Christmas Sale items.",
  startTime: "2026-12-14T00:00:00+05:30",
  endTime: "2027-01-05T23:59:59+05:30",
  products: [
    {
      id: "nys-resin-trial",
      productId: "titan-shilajit-resin",
      packId: "trial",
      name: "Titan Pure Himalayan Shilajit Resin",
      subtitle: "10g Amber Glass Jar + Steel Spoon · 70%+ Fulvic Acid",
      packLabel: "Trial Pack (10g Jar)",
      qty: "10g Glass Jar",
      servings: "20–40 Servings",
      dosage:
        "Scoop a pea-sized portion (250mg–500mg) using the steel spoon and dissolve in lukewarm water, milk, or green tea once or twice daily.",
      details:
        "100% pure Himalayan Gold Grade Shilajit resin harvested above 16,000 ft, purified via 40-day Surya Tapi Triphala decoction and packed in UV-shielding dark amber glass.",
      origin: "High Himalayas (16,000+ ft)",
      fulvicContent: "70%+ Lab Certified Fulvic Acid · 84+ Trace Minerals",
      ingredients: "100% pure Himalayan Gold Grade Shilajit resin, 84+ ionic trace minerals",
      safetyNote: "NABL lab certified with zero heavy metals. Store in a cool, dry place.",
      image: "/uploads/products/titan-shilajit-resin/trial.jpg?v=20261215",
      customImage: false,
      salePrice: 499,
      mrp: 999,
      badge: "New Year Best Value",
      stockLimit: 40,
      claimedCount: 28,
    },
    {
      id: "nys-honey-classic-trial",
      productId: "titan-honey-sticks-classic",
      packId: "trial",
      name: "Titan Shilajit Honey Sticks — Classic Honey",
      subtitle: "30 Single-Serve Sticks · 600mg Shilajit Each",
      packLabel: "Trial Pack (30 Sticks)",
      qty: "30 Sticks Box (10g each)",
      servings: "30 Servings",
      dosage:
        "Tear open 1 stick daily and squeeze directly into mouth, or stir into warm herbal tea, morning oats, or smoothie bowls.",
      details:
        "Pre-portioned single-serve sticks blending 600mg purified Himalayan Shilajit resin with unprocessed raw wild forest honey for effortless daily vitality.",
      origin: "Himalayan Reserve & Wild Forest Honey",
      fulvicContent: "600mg Purified Himalayan Shilajit per stick",
      ingredients:
        "Unprocessed raw wild forest honey, 600mg purified Himalayan Shilajit resin per stick",
      safetyNote: "Zero refined sugars or artificial additives. Portable on-the-go format.",
      image: "/uploads/products/titan-honey-sticks-classic/trial.jpg?v=20261215b",
      customImage: false,
      salePrice: 679,
      mrp: 1299,
      badge: "Christmas Special",
      stockLimit: 35,
      claimedCount: 21,
    },
    {
      id: "nys-honey-choco-trial",
      productId: "titan-honey-sticks-dark-chocolate",
      packId: "trial",
      name: "Titan Shilajit Honey Sticks — Dark Chocolate",
      subtitle: "30 Single-Serve Sticks · Rich Cacao & Wild Honey",
      packLabel: "Trial Pack (30 Sticks)",
      qty: "30 Sticks Box (10g each)",
      servings: "30 Servings",
      dosage:
        "Take 1 stick directly around 30 minutes before workouts or during afternoon slumps for steady energy without caffeine crashes.",
      details:
        "Antioxidant-rich dark chocolate fused with raw wild forest honey and 600mg purified Himalayan Shilajit resin per stick.",
      origin: "Himalayan Forest Honey & Natural Dark Chocolate",
      fulvicContent: "600mg Purified Himalayan Shilajit per stick",
      ingredients:
        "600mg purified Himalayan Shilajit resin, flavonoid-rich dark chocolate, raw forest honey",
      safetyNote: "NABL lab verified for heavy metals and purity.",
      image: "/uploads/products/titan-honey-sticks-dark-chocolate/trial.jpg?v=20261215d",
      customImage: false,
      salePrice: 799,
      mrp: 1599,
      badge: "Holiday Gift Favorite",
      stockLimit: 25,
      claimedCount: 16,
    },
    {
      id: "nys-honey-strawberry-trial",
      productId: "titan-honey-sticks-strawberry",
      packId: "trial",
      name: "Titan Shilajit Honey Sticks — Strawberry",
      subtitle: "30 Single-Serve Sticks · Natural Strawberry & Forest Honey",
      packLabel: "Trial Pack (30 Sticks)",
      qty: "30 Sticks Box (10g each)",
      servings: "30 Servings",
      dosage:
        "Tear and consume 1 stick directly anytime during the day or pair with light snacks and herbal beverages.",
      details:
        "Smooth natural strawberry flavor combined with raw forest honey and 600mg purified Himalayan Shilajit resin for clean everyday stamina.",
      origin: "Himalayan Forest Honey & Natural Strawberry",
      fulvicContent: "600mg Purified Himalayan Shilajit per stick",
      ingredients:
        "600mg purified Himalayan Shilajit resin, natural forest honey, light natural strawberry taste",
      safetyNote: "Zero synthetic colors or fillers. NABL lab verified purity.",
      image: "/uploads/products/titan-honey-sticks-strawberry/trial.jpg?v=20261215c",
      customImage: false,
      salePrice: 799,
      mrp: 1599,
      badge: "Winter Festive Pick",
      stockLimit: 25,
      claimedCount: 14,
    },
  ],
};

function findMasterProduct(idOrSlug) {
  if (!idOrSlug) return null;
  return MASTER_PRODUCTS.find((m) => m.id === idOrSlug || m.slug === idOrSlug) || null;
}

export function resolveTrialImageForProduct(productId, catalogProducts = MASTER_PRODUCTS) {
  const catalogProd = catalogProducts.find((p) => p.id === productId || p.slug === productId);
  const master = findMasterProduct(productId);
  const prod = catalogProd || master;
  if (!prod) return "";
  const trialPack = prod.packs?.find((pk) => pk.id === "trial") || prod.packs?.[0];
  const candidates = catalogProd
    ? [
        prod.homepageImages?.trialImage,
        trialPack?.image,
        prod.images?.[1],
        prod.image,
        prod.images?.[0],
      ]
    : [
        prod.homepageImages?.trialImage,
        trialPack?.image,
        prod.images?.[1],
        prod.image,
        prod.images?.[0],
        master?.homepageImages?.trialImage,
        master?.image,
      ];
  for (const c of candidates) {
    const clean = normalizeServerImagePath(c);
    if (clean && !isUnusableImageUrl(clean)) return clean;
  }
  return "";
}

export function sanitizeSingleProductForStore(raw) {
  if (!raw || typeof raw !== "object") return raw;
  const master = findMasterProduct(raw.id || raw.slug);
  const masterCover = master?.homepageImages?.coverImage || master?.image || "";
  const masterTrial = master?.homepageImages?.trialImage || master?.packs?.[0]?.image || masterCover;
  const masterPopular = master?.homepageImages?.popularImage || master?.packs?.[1]?.image || masterCover;

  const cleanUrlFor = (u, roleFallback) => {
    const clean = normalizeServerImagePath(u);
    if (!clean) return "";
    if (isUnusableImageUrl(clean)) return roleFallback || "";
    return clean;
  };

  const hp = raw.homepageImages && typeof raw.homepageImages === "object" ? raw.homepageImages : {};
  const explicitRawImage = cleanUrlFor(raw.image, masterCover);
  const hpCover = cleanUrlFor(hp.coverImage, masterCover);
  const rawCover = explicitRawImage || hpCover;
  const rawGallery = (
    Array.isArray(raw.images)
      ? raw.images
      : Array.isArray(hp.galleryImages)
      ? hp.galleryImages
      : []
  )
    .map((u, idx) =>
      cleanUrlFor(
        u,
        idx === 1 ? masterTrial : idx === 2 ? masterPopular : masterCover
      )
    )
    .filter(Boolean);

  const primaryCover = rawCover || rawGallery[0] || "";
  const dedupedGallery = primaryCover
    ? [primaryCover, ...rawGallery.filter((u) => u !== primaryCover)]
    : rawGallery;

  const cleanPacks = Array.isArray(raw.packs)
    ? raw.packs.map((pk, idx) => {
        const masterPack =
          master?.packs?.find((mp) => mp.id === pk.id) || master?.packs?.[idx];
        const fallbackRole =
          pk.id === "trial" || idx === 0
            ? masterTrial
            : pk.id === "popular" || idx === 1
            ? masterPopular
            : masterPack?.image || primaryCover;
        const cleanPkImg = cleanUrlFor(pk.image, fallbackRole);
        return {
          ...pk,
          image: cleanPkImg || primaryCover,
        };
      })
    : [];

  const trialFromHpOrPacks =
    cleanPacks[0]?.image ||
    cleanUrlFor(hp.trialImage, masterTrial) ||
    primaryCover;
  const popularFromHpOrPacks =
    cleanPacks[1]?.image ||
    cleanUrlFor(hp.popularImage, masterPopular) ||
    primaryCover;

  const authoritativeSafety =
    raw.safetyNotes !== undefined
      ? String(raw.safetyNotes)
      : String(raw.returnPolicy ?? "");

  return {
    ...raw,
    image: primaryCover,
    images: dedupedGallery,
    packs: cleanPacks,
    safetyNotes: authoritativeSafety,
    returnPolicy: authoritativeSafety,
    homepageImages: {
      coverImage: primaryCover,
      trialImage: trialFromHpOrPacks,
      popularImage: popularFromHpOrPacks,
      galleryImages: dedupedGallery,
      customBadge: hp.customBadge || undefined,
    },
  };
}

export function sanitizeSaleConfigForStore(rawSale, catalogProducts = MASTER_PRODUCTS) {
  const base = DEFAULT_NEW_YEAR_SALE_SEED;
  if (!rawSale || typeof rawSale !== "object") {
    return structuredClone(base);
  }
  const sourceProducts = Array.isArray(rawSale.products)
    ? rawSale.products
    : base.products;

  const normalizedProducts = sourceProducts.map((item) => {
    const trialImg = resolveTrialImageForProduct(item.productId, catalogProducts);
    const cleanedCandidate = normalizeServerImagePath(item.image || "");
    const brokenOrLegacy =
      !cleanedCandidate ||
      isUnusableImageUrl(cleanedCandidate) ||
      (!item.customImage && cleanedCandidate.includes("/popular.jpg"));
    const keepCustom = Boolean(item.customImage && !brokenOrLegacy);
    const resolvedImage = keepCustom
      ? cleanedCandidate
      : trialImg || (brokenOrLegacy ? "" : cleanedCandidate);

    return {
      ...item,
      image: resolvedImage,
      customImage: keepCustom,
    };
  });

  const rawPromo = String(rawSale.promoCodeNote || "").trim();
  const hasStalePromoCopy =
    /combine festive savings|extra\s*₹?\s*50\s*off\s*prepaid|code\s*first50\s*on\s*your\s*first\s*order/i.test(
      rawPromo
    ) && !/no\s+coupon/i.test(rawPromo);
  const normalizedPromoNote =
    !rawPromo ||
    hasStalePromoCopy ||
    rawPromo ===
      "No coupon codes (including FIRST50) are applicable on New Year & Christmas Sale items."
      ? base.promoCodeNote
      : rawPromo;

  return {
    ...base,
    ...rawSale,
    promoCodeNote: normalizedPromoNote,
    products: normalizedProducts,
  };
}

function buildInitialRuntimeState() {
  return {
    products: MASTER_PRODUCTS.map((p) => sanitizeSingleProductForStore(structuredClone(p))),
    reviews: [],
    storeOffers: { ...MASTER_STORE_SETTINGS },
    newYearSale: structuredClone(DEFAULT_NEW_YEAR_SALE_SEED),
    cmsContent: {},
  };
}

let inMemoryTestStore = null;

function shouldPersistToDisk() {
  return process.env.NODE_ENV !== "test" || Boolean(process.env.STORE_RUNTIME_PATH);
}

function readRuntimeState() {
  if (!shouldPersistToDisk()) {
    if (!inMemoryTestStore) inMemoryTestStore = buildInitialRuntimeState();
    return inMemoryTestStore;
  }
  const filePath = getRuntimeStoreFilePath();
  if (!fs.existsSync(filePath)) {
    const initial = buildInitialRuntimeState();
    writeRuntimeState(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw);
    const base = buildInitialRuntimeState();
    const products =
      Array.isArray(parsed.products) && parsed.products.length > 0
        ? parsed.products.map((p) => sanitizeSingleProductForStore(p))
        : base.products;
    return {
      products,
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      storeOffers: { ...MASTER_STORE_SETTINGS, ...(parsed.storeOffers || {}) },
      newYearSale: sanitizeSaleConfigForStore(parsed.newYearSale, products),
      cmsContent: parsed.cmsContent && typeof parsed.cmsContent === "object" ? parsed.cmsContent : {},
    };
  } catch {
    return buildInitialRuntimeState();
  }
}

function writeRuntimeState(state) {
  if (!shouldPersistToDisk()) {
    inMemoryTestStore = state;
    return;
  }
  const filePath = getRuntimeStoreFilePath();
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${filePath}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), "utf8");
  fs.renameSync(tmpPath, filePath);
}

export function resetTestRuntimeStore() {
  inMemoryTestStore = buildInitialRuntimeState();
}

export function getRuntimeProducts({ includeInactive = false, category = null } = {}) {
  const state = readRuntimeState();
  let list = state.products;
  if (!includeInactive) {
    list = list.filter((p) => p.isActive !== false);
  }
  if (category && category !== "all") {
    list = list.filter((p) => p.category === category);
  }
  return list;
}

export function getRuntimeProductByIdOrSlug(key) {
  const clean = String(key || "").trim();
  const state = readRuntimeState();
  return state.products.find((p) => p.id === clean || p.slug === clean) || null;
}

export function saveRuntimeProducts(nextProducts) {
  const state = readRuntimeState();
  const sanitized = (Array.isArray(nextProducts) ? nextProducts : []).map((p) =>
    sanitizeSingleProductForStore(p)
  );
  state.products = sanitized;
  state.newYearSale = sanitizeSaleConfigForStore(state.newYearSale, sanitized);
  if (state.cmsContent && typeof state.cmsContent === "object") {
    state.cmsContent.newYearSale = state.newYearSale;
  }
  writeRuntimeState(state);
  return sanitized;
}

export function upsertRuntimeProduct(productPayload) {
  const state = readRuntimeState();
  const lookupId = String(productPayload.id || productPayload.slug || "").trim();
  const idx = lookupId
    ? state.products.findIndex((p) => p.id === lookupId || (p.slug && p.slug === lookupId))
    : -1;
  const existing = idx >= 0 ? state.products[idx] : null;
  const merged = existing
    ? {
        ...existing,
        ...productPayload,
        id: existing.id,
        slug: String(productPayload.slug || existing.slug || existing.id).trim(),
        images: productPayload.images !== undefined ? productPayload.images : existing.images,
        packs: productPayload.packs !== undefined ? productPayload.packs : existing.packs,
        homepageImages:
          productPayload.homepageImages !== undefined
            ? { ...(existing.homepageImages || {}), ...productPayload.homepageImages }
            : existing.homepageImages,
      }
    : {
        ...productPayload,
        id: String(productPayload.id || productPayload.slug || `prod-${crypto.randomUUID()}`).trim(),
        slug: String(productPayload.slug || productPayload.id || "").trim(),
      };

  const sanitized = sanitizeSingleProductForStore(merged);
  if (idx >= 0) {
    state.products[idx] = { ...state.products[idx], ...sanitized };
  } else {
    state.products.unshift(sanitized);
  }
  state.newYearSale = sanitizeSaleConfigForStore(state.newYearSale, state.products);
  if (state.cmsContent && typeof state.cmsContent === "object") {
    state.cmsContent.newYearSale = state.newYearSale;
  }
  writeRuntimeState(state);
  return { product: idx >= 0 ? state.products[idx] : sanitized, products: state.products };
}

export function deleteRuntimeProduct(idOrSlug) {
  const clean = String(idOrSlug || "").trim();
  const state = readRuntimeState();
  const before = state.products.length;
  state.products = state.products.filter((p) => p.id !== clean && p.slug !== clean);
  if (state.products.length === before) return false;
  writeRuntimeState(state);
  return true;
}

export function getRuntimeSale() {
  const state = readRuntimeState();
  return sanitizeSaleConfigForStore(state.newYearSale, state.products);
}

export function saveRuntimeSale(salePayload) {
  const state = readRuntimeState();
  const nextSale = sanitizeSaleConfigForStore(salePayload, state.products);
  state.newYearSale = nextSale;
  state.cmsContent = { ...(state.cmsContent || {}), newYearSale: nextSale };
  writeRuntimeState(state);
  return nextSale;
}

export function getRuntimeStoreOffers() {
  const state = readRuntimeState();
  return { ...MASTER_STORE_SETTINGS, ...(state.storeOffers || {}) };
}

export function saveRuntimeStoreOffers(offersPayload) {
  const state = readRuntimeState();
  state.storeOffers = { ...MASTER_STORE_SETTINGS, ...(state.storeOffers || {}), ...(offersPayload || {}) };
  writeRuntimeState(state);
  return state.storeOffers;
}

export function getRuntimeContentBundle() {
  const state = readRuntimeState();
  const sale = sanitizeSaleConfigForStore(state.newYearSale, state.products);
  return {
    products: state.products,
    reviews: state.reviews,
    storeOffers: { ...MASTER_STORE_SETTINGS, ...(state.storeOffers || {}) },
    cmsContent: { ...(state.cmsContent || {}), newYearSale: sale },
  };
}

export function saveRuntimeContentBundle({ cmsContent, storeOffers, products, reviews }) {
  const state = readRuntimeState();
  if (Array.isArray(products) && products.length > 0) {
    state.products = products.map((p) => sanitizeSingleProductForStore(p));
  }
  if (Array.isArray(reviews)) {
    state.reviews = reviews;
  }
  if (storeOffers && typeof storeOffers === "object") {
    state.storeOffers = { ...MASTER_STORE_SETTINGS, ...(state.storeOffers || {}), ...storeOffers };
  }
  if (cmsContent && typeof cmsContent === "object") {
    const mergedCms = { ...(state.cmsContent || {}), ...cmsContent };
    if (mergedCms.newYearSale) {
      mergedCms.newYearSale = sanitizeSaleConfigForStore(mergedCms.newYearSale, state.products);
      state.newYearSale = mergedCms.newYearSale;
    }
    state.cmsContent = mergedCms;
  }
  writeRuntimeState(state);
  return getRuntimeContentBundle();
}

export function getRuntimeReviews() {
  const state = readRuntimeState();
  return state.reviews || [];
}

export function saveRuntimeReviews(reviews) {
  const state = readRuntimeState();
  state.reviews = Array.isArray(reviews) ? reviews : [];
  writeRuntimeState(state);
  return state.reviews;
}

export function addRuntimeReview(review) {
  const state = readRuntimeState();
  state.reviews = [review, ...(state.reviews || [])];
  writeRuntimeState(state);
  return review;
}

export function stripImageUrlQuery(rawUrl) {
  return String(rawUrl || "").split("?")[0].split("#")[0].trim();
}

export function matchesDeletedImageUrl(candidateUrl, deletedBaseUrl) {
  const cleanCandidate = stripImageUrlQuery(normalizeServerImagePath(candidateUrl || ""));
  const cleanTarget = stripImageUrlQuery(normalizeServerImagePath(deletedBaseUrl || ""));
  if (!cleanCandidate || !cleanTarget) return false;
  return cleanCandidate === cleanTarget;
}

export function scrubImageUrlFromCmsObject(cmsObj, deletedBaseUrl) {
  if (!cmsObj || typeof cmsObj !== "object") return { next: cmsObj, changed: false };
  let changed = false;

  const scrubVal = (val) => {
    if (typeof val === "string" && matchesDeletedImageUrl(val, deletedBaseUrl)) {
      changed = true;
      return "";
    }
    return val;
  };

  const walk = (node) => {
    if (Array.isArray(node)) {
      return node.map((item) => walk(item));
    }
    if (node && typeof node === "object") {
      const out = {};
      for (const [k, v] of Object.entries(node)) {
        if (typeof v === "string") {
          out[k] = scrubVal(v);
        } else if (Array.isArray(v) && (k === "galleryImages" || k === "images")) {
          const nextArr = v.filter((u) => {
            if (typeof u === "string" && matchesDeletedImageUrl(u, deletedBaseUrl)) {
              changed = true;
              return false;
            }
            return true;
          });
          out[k] = nextArr;
        } else {
          out[k] = walk(v);
        }
      }
      return out;
    }
    return node;
  };

  const next = walk(cmsObj);
  return { next, changed };
}

export function scrubImageUrlFromProduct(product, deletedBaseUrl) {
  if (!product || typeof product !== "object") return { product, changed: false };
  let changed = false;

  const existingImages = Array.isArray(product.images) ? product.images : [];
  const nextImages = existingImages.filter((u) => {
    if (matchesDeletedImageUrl(u, deletedBaseUrl)) {
      changed = true;
      return false;
    }
    return true;
  });

  let nextCover = String(product.image || "");
  if (matchesDeletedImageUrl(nextCover, deletedBaseUrl)) {
    changed = true;
    nextCover = nextImages[0] || "";
  }

  const nextPacks = Array.isArray(product.packs)
    ? product.packs.map((pk) => {
        if (pk && matchesDeletedImageUrl(pk.image, deletedBaseUrl)) {
          changed = true;
          return { ...pk, image: nextCover || "" };
        }
        return pk;
      })
    : [];

  const hp = product.homepageImages && typeof product.homepageImages === "object"
    ? { ...product.homepageImages }
    : {};
  if (matchesDeletedImageUrl(hp.coverImage, deletedBaseUrl)) {
    changed = true;
    hp.coverImage = nextCover;
  }
  if (matchesDeletedImageUrl(hp.trialImage, deletedBaseUrl)) {
    changed = true;
    hp.trialImage = nextPacks[0]?.image || nextCover || "";
  }
  if (matchesDeletedImageUrl(hp.popularImage, deletedBaseUrl)) {
    changed = true;
    hp.popularImage = nextPacks[1]?.image || nextCover || "";
  }
  if (Array.isArray(hp.galleryImages)) {
    const filteredHpGallery = hp.galleryImages.filter((u) => {
      if (matchesDeletedImageUrl(u, deletedBaseUrl)) {
        changed = true;
        return false;
      }
      return true;
    });
    hp.galleryImages = filteredHpGallery;
  }

  if (!changed) return { product, changed: false };

  return {
    changed: true,
    product: {
      ...product,
      image: nextCover,
      images: nextImages,
      packs: nextPacks,
      homepageImages: hp,
    },
  };
}

export function purgeImageUrlFromRuntimeStore(targetUrl) {
  const deletedBaseUrl = stripImageUrlQuery(normalizeServerImagePath(targetUrl || ""));
  if (!deletedBaseUrl) return { scrubbedProducts: 0, scrubbedContent: false };

  const state = readRuntimeState();
  let scrubbedProducts = 0;
  let scrubbedContent = false;

  state.products = (Array.isArray(state.products) ? state.products : []).map((p) => {
    const res = scrubImageUrlFromProduct(p, deletedBaseUrl);
    if (res.changed) scrubbedProducts += 1;
    return res.product;
  });

  if (state.newYearSale && typeof state.newYearSale === "object") {
    const saleRes = scrubImageUrlFromCmsObject(state.newYearSale, deletedBaseUrl);
    if (saleRes.changed) {
      state.newYearSale = saleRes.next;
      scrubbedContent = true;
    }
  }

  if (state.cmsContent && typeof state.cmsContent === "object") {
    const cmsRes = scrubImageUrlFromCmsObject(state.cmsContent, deletedBaseUrl);
    if (cmsRes.changed) {
      state.cmsContent = cmsRes.next;
      scrubbedContent = true;
    }
  }

  if (scrubbedProducts > 0 || scrubbedContent) {
    writeRuntimeState(state);
  }
  return { scrubbedProducts, scrubbedContent };
}

