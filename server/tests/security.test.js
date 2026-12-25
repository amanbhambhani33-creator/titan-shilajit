import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createServerApp } from "../app.js";
import {
  hashPassword,
  verifyPassword,
  timingSafeEqualStr,
  resolveSafeUploadPath,
  validateSafeImageUrl,
  isPrivateOrLoopbackIp,
  createEnvRootSessionToken,
  verifyEnvRootSessionToken,
} from "../middleware/auth.js";
import {
  countCustomerActiveOrders,
  computeOrderPricing,
  cancelOrderInTransaction,
} from "../routes/orders.js";
import {
  detectImageFormatFromBytes,
  isValidPdfBuffer,
  normalizeReviewDateSql,
  resolveReviewProductId,
} from "../routes/store.js";
import { injectRouteSeoIntoHtml } from "../seo.js";
import { MASTER_PRODUCTS } from "../masterData.js";

process.env.NODE_ENV = "test";
process.env.DISABLE_REQUEST_LOGS = "true";

async function startTestServer() {
  const app = createServerApp();
  return new Promise((resolve) => {
    const server = app.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ app, server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

test("Helmet security headers are set and X-Powered-By is stripped", async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.headers.get("x-powered-by"), null);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.equal(res.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
    assert.ok(res.headers.get("content-security-policy"));
  } finally {
    server.close();
  }
});

test("Sensitive files (.env, .git, package.json, server source) are blocked with 404", async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    for (const target of [
      "/.env",
      "/.env.example",
      "/.git/config",
      "/package.json",
      "/package-lock.json",
      "/server/db.js",
      "/database/schema.sql",
    ]) {
      const res = await fetch(`${baseUrl}${target}`);
      assert.equal(res.status, 404, `Expected 404 for ${target}, got ${res.status}`);
    }
  } finally {
    server.close();
  }
});

test("Strict CORS blocks unauthorized cross-origin preflight and API mutations", async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const preflight = await fetch(`${baseUrl}/api/orders`, {
      method: "OPTIONS",
      headers: { Origin: "https://untrusted-evil-site.example" },
    });
    assert.equal(preflight.status, 403);

    const post = await fetch(`${baseUrl}/api/coupons/validate`, {
      method: "POST",
      headers: {
        Origin: "https://untrusted-evil-site.example",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ code: "FIRST50" }),
    });
    assert.equal(post.status, 403);
  } finally {
    server.close();
  }
});

test("Unauthenticated admin endpoints reject access with 401", async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    for (const [method, url] of [
      ["GET", "/api/orders"],
      ["GET", "/api/users"],
      ["GET", "/api/users/admins"],
      ["GET", "/api/coupons"],
      ["POST", "/api/upload-image"],
    ]) {
      const res = await fetch(`${baseUrl}${url}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: method === "POST" ? JSON.stringify({}) : undefined,
      });
      assert.equal(res.status, 401, `Expected 401 for ${method} ${url}`);
    }
  } finally {
    server.close();
  }
});

test("Request payload limits (256kb default) and malformed JSON return 413 / 400", async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const oversized = await fetch(`${baseUrl}/api/users/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "a@b.com", password: "x".repeat(320 * 1024) }),
    });
    assert.equal(oversized.status, 413);

    const malformed = await fetch(`${baseUrl}/api/users/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json",
    });
    assert.equal(malformed.status, 400);
  } finally {
    server.close();
  }
});

test("SSRF guards block loopback, link-local metadata, private IPv4, and IPv6 ULA/loopback", async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    assert.equal(isPrivateOrLoopbackIp("127.0.0.1"), true);
    assert.equal(isPrivateOrLoopbackIp("::ffff:127.0.0.1"), true);
    assert.equal(isPrivateOrLoopbackIp("169.254.169.254"), true);
    assert.equal(isPrivateOrLoopbackIp("10.0.0.5"), true);
    assert.equal(isPrivateOrLoopbackIp("192.168.1.1"), true);
    assert.equal(isPrivateOrLoopbackIp("8.8.8.8"), false);

    assert.throws(() => validateSafeImageUrl("http://127.0.0.1:3306/"));
    assert.throws(() => validateSafeImageUrl("http://169.254.169.254/latest/meta-data/"));
    assert.throws(() => validateSafeImageUrl("file:///etc/passwd"));

    const res = await fetch(
      `${baseUrl}/api/proxy-image?url=${encodeURIComponent("http://127.0.0.1:3306/")}`
    );
    assert.equal(res.status, 400);
  } finally {
    server.close();
  }
});

test("Path confinement blocks directory traversal on upload paths", () => {
  const uploadsRoot = path.resolve(process.cwd(), "public", "uploads");
  assert.throws(() => resolveSafeUploadPath(uploadsRoot, "../../.env"));
  assert.throws(() => resolveSafeUploadPath(uploadsRoot, "../server.js"));
  const safePath = resolveSafeUploadPath(uploadsRoot, "products/resin.webp");
  assert.ok(safePath.startsWith(uploadsRoot + path.sep));
});

test("Scrypt password hashing, timingSafeEqualStr, and signed session tokens work reliably", () => {
  const hash = hashPassword("StrongPass#2026");
  assert.equal(verifyPassword("StrongPass#2026", hash), true);
  assert.equal(verifyPassword("WrongPass#2026", hash), false);
  assert.equal(timingSafeEqualStr("abc123", "abc123"), true);
  assert.equal(timingSafeEqualStr("abc123", "abc124"), false);

  const prevSecret = process.env.ADMIN_BOOTSTRAP_PASSWORD;
  process.env.ADMIN_BOOTSTRAP_PASSWORD = "test-bootstrap-value";
  try {
    const { token } = createEnvRootSessionToken();
    assert.equal(verifyEnvRootSessionToken(token), true);
    assert.equal(verifyEnvRootSessionToken(`${token}tampered`), false);
  } finally {
    if (prevSecret === undefined) delete process.env.ADMIN_BOOTSTRAP_PASSWORD;
    else process.env.ADMIN_BOOTSTRAP_PASSWORD = prevSecret;
  }
});

test("countCustomerActiveOrders builds collation-safe SQL without literal-to-parameter comparisons", async () => {
  const captured = [];
  const mockDb = {
    async execute(sql, params) {
      captured.push({ sql, params });
      return [[{ cnt: 1 }]];
    },
  };

  assert.equal(await countCustomerActiveOrders(mockDb, { phone: "", email: "" }), 0);
  assert.equal(captured.length, 0);

  const count = await countCustomerActiveOrders(mockDb, {
    phone: "+91 98765-43210",
    email: "Test@Example.com",
  });
  assert.equal(count, 1);
  assert.equal(captured.length, 1);
  assert.ok(!captured[0].sql.includes("? != ''"), "Must never compare bound param to empty string in SQL");
  assert.ok(!captured[0].sql.includes("REGEXP_REPLACE"), "Must use standard REPLACE for wide MariaDB/MySQL compatibility");
  assert.deepEqual(captured[0].params, ["9876543210", "test@example.com"]);
});

test("Static /uploads serves seeded product JPEGs and returns 404 (never HTML) for missing uploads", async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const okRes = await fetch(`${baseUrl}/uploads/products/titan-shilajit-resin/banner.jpg`);
    assert.equal(okRes.status, 200);
    assert.match(okRes.headers.get("content-type") || "", /^image\/jpeg/);
    assert.equal(okRes.headers.get("x-content-type-options"), "nosniff");
    assert.equal(okRes.headers.get("cross-origin-resource-policy"), "cross-origin");

    const missRes = await fetch(`${baseUrl}/uploads/does-not-exist-image.jpg`);
    assert.equal(missRes.status, 404);
  } finally {
    server.close();
  }
});

test("detectImageFormatFromBytes recognizes JPEG, PNG, WEBP, AVIF, and HEIF signatures", () => {
  assert.equal(detectImageFormatFromBytes(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), "jpeg");
  assert.equal(detectImageFormatFromBytes(Buffer.from([0x89, 0x50, 0x4e, 0x47])), "png");
  assert.equal(detectImageFormatFromBytes(Buffer.from("RIFF1234WEBP")), "webp");
  assert.equal(detectImageFormatFromBytes(Buffer.from("\x00\x00\x00\x1cftypavif\x00\x00\x00\x00avifmif1")), "avif");
  assert.equal(detectImageFormatFromBytes(Buffer.from("\x00\x00\x00\x1cftypmif1\x00\x00\x00\x00mif1avif")), "avif");
  assert.equal(detectImageFormatFromBytes(Buffer.from("\x00\x00\x00\x18ftypheic\x00\x00\x00\x00")), "heif");
});

test("isValidPdfBuffer strictly validates %PDF- magic signature", () => {
  assert.equal(isValidPdfBuffer(Buffer.from("%PDF-1.4\n%test")), true);
  assert.equal(isValidPdfBuffer(Buffer.from("<html>not a pdf</html>")), false);
  assert.equal(isValidPdfBuffer(Buffer.from("")), false);
  assert.equal(isValidPdfBuffer(null), false);
});

test("Lab reports API enforces auth on upload, returns 404 JSON when missing, and serves genuine PDFs securely", async () => {
  const { server, baseUrl } = await startTestServer();
  const labDir = path.resolve(process.cwd(), "public", "uploads", "lab-reports");
  const testPdfPath = path.join(labDir, "__test_qa__.pdf");
  const dirExistedBefore = fs.existsSync(labDir);

  try {
    const listRes = await fetch(`${baseUrl}/api/lab-reports`);
    assert.equal(listRes.status, 200);
    const listJson = await listRes.json();
    assert.equal(listJson.success, true);
    assert.equal(typeof listJson.reports, "object");

    for (const slug of [
      "titan-shilajit-resin",
      "titan-honey-sticks-classic",
      "titan-honey-sticks-dark-chocolate",
      "titan-honey-sticks-strawberry",
    ]) {
      const entry = listJson.reports[slug];
      assert.equal(entry?.available, true, `Expected published COA for ${slug}`);
      assert.ok(entry?.reportNumber, `Expected reportNumber for ${slug}`);
      assert.ok(entry?.batchNumber, `Expected batchNumber for ${slug}`);
      assert.ok(entry?.previewImageUrl, `Expected previewImageUrl for ${slug}`);
      const coaDl = await fetch(`${baseUrl}/api/lab-reports/${slug}/download`);
      assert.equal(coaDl.status, 200);
      assert.equal(coaDl.headers.get("content-type"), "application/pdf");
    }

    const missRes = await fetch(`${baseUrl}/api/lab-reports/non-existent-product-slug/download`);
    assert.equal(missRes.status, 404);
    const missJson = await missRes.json();
    assert.equal(missJson.available, false);

    const traversalRes = await fetch(`${baseUrl}/api/lab-reports/${encodeURIComponent("../../.env")}/download`);
    assert.ok([400, 404].includes(traversalRes.status));

    const unauthUpload = await fetch(`${baseUrl}/api/lab-reports/upload`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: "__test_qa__", base64Data: Buffer.from("%PDF-1.4\n%%EOF\n").toString("base64") }),
    });
    assert.equal(unauthUpload.status, 401);

    fs.mkdirSync(labDir, { recursive: true });
    fs.writeFileSync(testPdfPath, Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n"));

    const populatedList = await fetch(`${baseUrl}/api/lab-reports`).then((r) => r.json());
    assert.equal(populatedList.reports.__test_qa__?.available, true);

    const dlRes = await fetch(`${baseUrl}/api/lab-reports/__test_qa__/download`);
    assert.equal(dlRes.status, 200);
    assert.equal(dlRes.headers.get("content-type"), "application/pdf");
    assert.equal(dlRes.headers.get("x-content-type-options"), "nosniff");
    assert.equal(dlRes.headers.get("cross-origin-resource-policy"), "same-origin");
    assert.match(dlRes.headers.get("content-disposition") || "", /^attachment; filename="Titan-Shilajit-__test_qa__-Lab-Report\.pdf"/);

    const previewRes = await fetch(`${baseUrl}/api/lab-reports/__test_qa__/download?preview=1`);
    assert.equal(previewRes.status, 200);
    assert.match(previewRes.headers.get("content-disposition") || "", /^inline;/);
  } finally {
    if (fs.existsSync(testPdfPath)) fs.unlinkSync(testPdfPath);
    if (!dirExistedBefore && fs.existsSync(labDir)) {
      try { fs.rmdirSync(labDir); } catch {}
    }
    server.close();
  }
});

test("SEO & Agentic endpoints serve Content-Signal, lastmod, llms.txt, Markdown, Link header, MCP card, and real 404s", async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const robots = await fetch(`${baseUrl}/robots.txt`);
    assert.equal(robots.status, 200);
    const robotsText = await robots.text();
    assert.match(robotsText, /Content-Signal:\s*search=yes,\s*ai-train=no/);

    const sitemap = await fetch(`${baseUrl}/sitemap.xml`);
    assert.equal(sitemap.status, 200);
    const sitemapText = await sitemap.text();
    const urlCount = (sitemapText.match(/<url>/g) || []).length;
    const lastmodCount = (sitemapText.match(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g) || []).length;
    assert.ok(urlCount >= 10);
    assert.equal(lastmodCount, urlCount);
    assert.ok(!sitemapText.includes("/faqs</loc>"), "Duplicate /faqs must not appear in sitemap.xml");

    const faqsRedirect = await fetch(`${baseUrl}/faqs`, { redirect: "manual" });
    assert.equal(faqsRedirect.status, 301);
    assert.equal(faqsRedirect.headers.get("location"), "/faq");

    const llms = await fetch(`${baseUrl}/llms.txt`);
    assert.equal(llms.status, 200);
    const llmsText = await llms.text();
    assert.match(llmsText, /^# Titan Shilajit/m);
    assert.match(llmsText, /^> /m);
    assert.match(llmsText, /\[About Us\]\(https:\/\/srtwellbeing\.com\/about\)/);
    assert.match(llmsText, /\[Contact Us\]\(https:\/\/srtwellbeing\.com\/contact\)/);

    const mdHome = await fetch(`${baseUrl}/`, { headers: { Accept: "text/markdown" } });
    assert.equal(mdHome.status, 200);
    assert.match(mdHome.headers.get("content-type") || "", /^text\/markdown/);
    assert.match(mdHome.headers.get("link") || "", /rel="alternate"/);
    const mdBody = await mdHome.text();
    assert.match(mdBody, /^# Titan Shilajit/m);

    const card = await fetch(`${baseUrl}/.well-known/mcp/server-card.json`);
    assert.equal(card.status, 200);
    const cardJson = await card.json();
    assert.ok(cardJson.name);
    assert.ok(cardJson.version);
    assert.ok(cardJson.endpoint);
    assert.ok(cardJson.capabilities?.tools);

    const mcpList = await fetch(`${baseUrl}/api/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    assert.equal(mcpList.status, 200);
    const mcpListJson = await mcpList.json();
    assert.ok(Array.isArray(mcpListJson.result?.tools));
    assert.ok(mcpListJson.result.tools.length >= 3);

    const notFound = await fetch(`${baseUrl}/non-existent-route-qa-404`);
    assert.equal(notFound.status, 404);
    assert.match(notFound.headers.get("link") || "", /\/llms\.txt/);

    const missingProduct = await fetch(`${baseUrl}/product/non-existent-slug-qa`);
    assert.equal(missingProduct.status, 404);
  } finally {
    server.close();
  }
});

test("Visitor push cookies, sale endpoint, and admin auth guards work as expected", async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const subRes = await fetch(`${baseUrl}/api/push/subscribe`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cookieConsent: true,
        notificationPermission: "granted",
        landingPath: "/new-year-sale",
      }),
    });
    assert.equal(subRes.status, 200);
    const subJson = await subRes.json();
    assert.equal(subJson.success, true);
    assert.ok(subJson.visitorId);

    const setCookieHeader = subRes.headers.get("set-cookie") || "";
    assert.match(setCookieHeader, /titan_visitor_id=/);
    assert.match(setCookieHeader, /titan_cookie_consent=accepted/);

    const latestRes = await fetch(`${baseUrl}/api/push/latest`);
    assert.equal(latestRes.status, 200);
    const latestJson = await latestRes.json();
    assert.equal(latestJson.success, true);

    const unauthStats = await fetch(`${baseUrl}/api/push/stats`);
    assert.equal(unauthStats.status, 401);

    const unauthSend = await fetch(`${baseUrl}/api/push/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Sale", message: "Live now" }),
    });
    assert.equal(unauthSend.status, 401);

    const saleRes = await fetch(`${baseUrl}/api/sale`);
    assert.equal(saleRes.status, 200);
    const saleJson = await saleRes.json();
    assert.equal(saleJson.success, true);

    const unauthSaleSave = await fetch(`${baseUrl}/api/sale/save`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sale: { enabled: false, isHidden: true } }),
    });
    assert.equal(unauthSaleSave.status, 401);

    const saleCouponRes = await fetch(`${baseUrl}/api/coupons/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: "FIRST50",
        cartTotal: 849,
        hasNewYearSaleItem: true,
      }),
    });
    assert.equal(saleCouponRes.status, 400);
    const saleCouponJson = await saleCouponRes.json();
    assert.match(saleCouponJson.error || "", /New Year/i);
  } finally {
    server.close();
  }
});

test("computeOrderPricing disables prepaid discount and coupon codes for New Year Sale items", async () => {
  const activeSalePayload = JSON.stringify({
    enabled: true,
    isHidden: false,
    startTime: "2026-01-01T00:00:00+05:30",
    endTime: "2030-01-01T23:59:59+05:30",
    products: [
      {
        id: "nys-strawberry",
        productId: "titan-honey-sticks-strawberry",
        packId: "trial",
        salePrice: 799,
      },
    ],
  });
  const mockConn = {
    async execute(sql, params) {
      if (sql.includes("store_offers")) return [[]];
      if (sql.includes("new_year_sale")) {
        return [[{ setting_key: "new_year_sale", setting_value: activeSalePayload }]];
      }
      if (sql.includes("FROM products")) {
        return [[{ id: "titan-honey-sticks-strawberry", name: "Strawberry", slug: "titan-honey-sticks-strawberry", price: 899, mrp: 1599, in_stock: 1, stock_qty: 20 }]];
      }
      if (sql.includes("FROM inventory")) return [[{ id: 1, stock_qty: 20 }]];
      if (sql.includes("FROM product_variants")) {
        return [[{ id: 1, pack_key: "trial", name: "Trial Pack", price: 899, mrp: 1599, is_popular: 0, image_path: "/uploads/products/titan-honey-sticks-strawberry/trial.jpg" }]];
      }
      if (sql.includes("FROM product_images")) return [[]];
      if (sql.includes("FROM coupons")) {
        const code = String(params?.[0] || "").toUpperCase();
        if (code === "FIRST50") {
          return [[{
            id: "coupon-first50",
            code: "FIRST50",
            discount_type: "flat",
            discount_value: 50,
            min_order_amount: 0,
            max_discount_amount: 50,
            usage_limit: null,
            used_count: 0,
            first_order_only: 1,
            is_active: 1,
            expires_at: null,
          }]];
        }
        if (code === "SAVE10") {
          return [[{
            id: "coupon-save10",
            code: "SAVE10",
            discount_type: "percentage",
            discount_value: 10,
            min_order_amount: 0,
            max_discount_amount: 0,
            usage_limit: 0,
            used_count: 5,
            first_order_only: 0,
            is_active: 1,
            expires_at: null,
          }]];
        }
        return [[]];
      }
      if (sql.includes("FROM orders WHERE status")) return [[{ cnt: 0 }]];
      return [[]];
    },
  };

  // Standard catalog checkout with FIRST50 during an active New Year Sale MUST succeed
  const standardOnline = await computeOrderPricing(mockConn, {
    items: [{ productId: "titan-honey-sticks-strawberry", packId: "trial", quantity: 1, isNewYearSale: false }],
    paymentMethod: "online",
    couponCode: "FIRST50",
    customerPhone: "9876543210",
  });
  assert.equal(standardOnline.subtotal, 899);
  assert.equal(standardOnline.prepaidDiscount, 50);
  assert.equal(standardOnline.couponDiscount, 50);
  assert.equal(standardOnline.total, 799);

  // Percentage coupon with max_discount_amount = 0 / usage_limit = 0 acts as uncapped/unlimited
  const standardPercent = await computeOrderPricing(mockConn, {
    items: [{ productId: "titan-honey-sticks-strawberry", packId: "trial", quantity: 1, isNewYearSale: false }],
    paymentMethod: "cash_on_delivery",
    couponCode: "SAVE10",
  });
  assert.equal(standardPercent.couponDiscount, 89.9);
  assert.equal(standardPercent.total, 809.1);

  // Explicit New Year Sale checkout uses sale price and disables prepaid discount & coupons
  const saleOnline = await computeOrderPricing(mockConn, {
    items: [{ productId: "titan-honey-sticks-strawberry", packId: "trial", quantity: 1, isNewYearSale: true }],
    paymentMethod: "online",
  });
  assert.equal(saleOnline.subtotal, 799);
  assert.equal(saleOnline.prepaidDiscount, 0);
  assert.equal(saleOnline.total, 799);

  await assert.rejects(
    computeOrderPricing(mockConn, {
      items: [{ productId: "titan-honey-sticks-strawberry", packId: "trial", quantity: 1, isNewYearSale: true }],
      paymentMethod: "online",
      couponCode: "FIRST50",
    }),
    /New Year/i
  );
});

test("Catalog product images are strictly scoped to their own product and cache-busted", async () => {
  const strawberry = MASTER_PRODUCTS.find((p) => p.id === "titan-honey-sticks-strawberry");
  assert.ok(strawberry);
  assert.equal(
    strawberry.image,
    "/uploads/products/titan-honey-sticks-strawberry/banner.jpg?v=20261215c"
  );
  assert.equal(
    strawberry.homepageImages.trialImage,
    "/uploads/products/titan-honey-sticks-strawberry/trial.jpg?v=20261215c"
  );
  for (const prod of MASTER_PRODUCTS) {
    const urls = [
      prod.image,
      ...(prod.images || []),
      prod.homepageImages?.coverImage,
      prod.homepageImages?.trialImage,
      prod.homepageImages?.popularImage,
      ...(prod.packs || []).map((pk) => pk.image),
    ].filter(Boolean);
    for (const url of urls) {
      assert.ok(!url.includes("_1dd8421e"), `Legacy thumbnail leaked in ${prod.id}: ${url}`);
      if (prod.id !== "titan-shilajit-resin") {
        assert.ok(
          !url.includes("/titan-shilajit-resin/"),
          `Cross-product Resin fallback leaked into ${prod.id}: ${url}`
        );
      }
    }
  }

  const { server, baseUrl } = await startTestServer();
  try {
    const saleRes = await fetch(`${baseUrl}/api/sale`);
    assert.equal(saleRes.status, 200);
    assert.match(saleRes.headers.get("cache-control") || "", /no-store/);
    const saleJson = await saleRes.json();
    const strawberrySale = (saleJson.sale?.products || []).find(
      (p) => p.productId === "titan-honey-sticks-strawberry"
    );
    assert.ok(strawberrySale);
    assert.equal(
      strawberrySale.image,
      "/uploads/products/titan-honey-sticks-strawberry/trial.jpg?v=20261215c"
    );
  } finally {
    server.close();
  }
});

test("Runtime store persists product edits (safetyNotes/details) and New Year Sale image/detail updates without reverting", async () => {
  const prevSecret = process.env.ADMIN_BOOTSTRAP_PASSWORD;
  process.env.ADMIN_BOOTSTRAP_PASSWORD = "test-admin-secret-2026";
  const { server, baseUrl } = await startTestServer();

  try {
    const { token } = createEnvRootSessionToken();
    const adminCookie = `titan_admin_session=${token}`;
    const adminHeaders = {
      "Content-Type": "application/json",
      Cookie: adminCookie,
      "X-Requested-With": "XMLHttpRequest",
    };

    // 1. Update Strawberry product details & safetyNotes (returnPolicy stale should NOT win)
    const prodSaveRes = await fetch(`${baseUrl}/api/products/titan-honey-sticks-strawberry`, {
      method: "PUT",
      headers: adminHeaders,
      body: JSON.stringify({
        id: "titan-honey-sticks-strawberry",
        name: "Titan Shilajit Honey Sticks — Strawberry",
        slug: "titan-honey-sticks-strawberry",
        category: "honey-sticks",
        price: 949,
        mrp: 1599,
        shortDescription: "Fresh strawberry honey sticks batch description.",
        description: "Complete edited description for strawberry sticks.",
        safetyNotes: "Store in a cool dark cupboard below 25C.",
        returnPolicy: "Legacy stale return policy text",
        ingredients: ["Pure Himalayan Shilajit", "Wildflower Honey", "Natural Strawberry Extract"],
        qualityNotes: ["NABL Lab Tested"],
        usage: [{ step: "Step 1", instruction: "Take 1 stick daily after breakfast." }],
      }),
    });
    assert.equal(prodSaveRes.status, 200);
    const prodSaveJson = await prodSaveRes.json();
    assert.equal(prodSaveJson.success, true);

    const getProdRes = await fetch(`${baseUrl}/api/products/titan-honey-sticks-strawberry`);
    assert.equal(getProdRes.status, 200);
    const getProdJson = await getProdRes.json();
    assert.equal(getProdJson.product.price, 949);
    assert.equal(getProdJson.product.safetyNotes, "Store in a cool dark cupboard below 25C.");
    assert.equal(getProdJson.product.description, "Complete edited description for strawberry sticks.");

    // 2. Save >300KB sale payload, verify expired fbcdn.net URL self-heals & legacy promoCodeNote rewrites
    const longNote = "D".repeat(310 * 1024);
    const saleRes1 = await fetch(`${baseUrl}/api/sale/save`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        sale: {
          enabled: true,
          isHidden: false,
          promoCodeNote:
            "Combine festive savings with Extra ₹50 OFF Prepaid & Code FIRST50 on your first order.",
          products: [
            {
              id: "nys-strawberry",
              productId: "titan-honey-sticks-strawberry",
              packId: "trial",
              name: "Titan Shilajit Honey Sticks — Strawberry",
              qty: "30 Sticks Festive Tin",
              dosage: "1 stick daily with warm water.",
              details: longNote,
              image: "https://scontent.fdel27-5.fna.fbcdn.net/v/t39.30808-6/expired_test.jpg",
              customImage: true,
              salePrice: 799,
              mrp: 1599,
              stockLimit: 40,
              claimedCount: 8,
            },
          ],
        },
      }),
    });
    assert.equal(saleRes1.status, 200);
    const saleJson1 = await saleRes1.json();
    assert.equal(saleJson1.success, true);
    assert.equal(
      saleJson1.sale.products[0].image,
      "/uploads/products/titan-honey-sticks-strawberry/trial.jpg?v=20261215c"
    );
    assert.equal(saleJson1.sale.products[0].dosage, "1 stick daily with warm water.");
    assert.match(saleJson1.sale.promoCodeNote, /No coupon codes/i);

    // 3. Valid custom /uploads/... URL persists with customImage: true
    const saleRes2 = await fetch(`${baseUrl}/api/sale/save`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        sale: {
          enabled: true,
          isHidden: false,
          products: [
            {
              id: "nys-strawberry",
              productId: "titan-honey-sticks-strawberry",
              packId: "trial",
              name: "Titan Shilajit Honey Sticks — Strawberry",
              qty: "30 Sticks Festive Pack",
              dosage: "Take 1 stick post lunch.",
              details: "Edited clean sale details.",
              image: "/uploads/products/titan-honey-sticks-strawberry/banner.jpg?v=20261215c",
              customImage: true,
              salePrice: 829,
              mrp: 1599,
            },
          ],
        },
      }),
    });
    assert.equal(saleRes2.status, 200);
    const saleGet2 = await fetch(`${baseUrl}/api/sale`).then((r) => r.json());
    assert.equal(
      saleGet2.sale.products[0].image,
      "/uploads/products/titan-honey-sticks-strawberry/banner.jpg?v=20261215c"
    );
    assert.equal(saleGet2.sale.products[0].customImage, true);
    assert.equal(saleGet2.sale.products[0].dosage, "Take 1 stick post lunch.");
    assert.equal(saleGet2.sale.products[0].qty, "30 Sticks Festive Pack");
  } finally {
    if (prevSecret === undefined) delete process.env.ADMIN_BOOTSTRAP_PASSWORD;
    else process.env.ADMIN_BOOTSTRAP_PASSWORD = prevSecret;
    server.close();
  }
});

test("Lossless image upload preserves exact original bytes, honors prefix/folder, and lists uploaded assets", async () => {
  const prevSecret = process.env.ADMIN_BOOTSTRAP_PASSWORD;
  process.env.ADMIN_BOOTSTRAP_PASSWORD = "test-admin-secret-2026";
  const { server, baseUrl } = await startTestServer();
  const qaDirPublic = path.resolve(process.cwd(), "public", "uploads", "qa-test-uploads");
  const qaDirDist = path.resolve(process.cwd(), "dist", "uploads", "qa-test-uploads");

  try {
    const { token } = createEnvRootSessionToken();
    const adminHeaders = {
      "Content-Type": "application/json",
      Cookie: `titan_admin_session=${token}`,
      "X-Requested-With": "XMLHttpRequest",
    };

    const pngBuf = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      "base64"
    );
    const expectedHash = crypto.createHash("sha256").update(pngBuf).digest("hex");

    const uploadRes = await fetch(`${baseUrl}/api/upload-image`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        dataUrl: `data:image/png;base64,${pngBuf.toString("base64")}`,
        filename: "hero-hq-sample.png",
        prefix: "qa-test-uploads",
      }),
    });
    assert.equal(uploadRes.status, 200);
    const uploadJson = await uploadRes.json();
    assert.equal(uploadJson.success, true);
    assert.equal(uploadJson.storedOnHostinger, true);
    assert.equal(uploadJson.mimeType, "image/png");
    assert.equal(uploadJson.sizeBytes, pngBuf.length);
    assert.match(uploadJson.url, /^\/uploads\/qa-test-uploads\/hero-hq-sample-.*\.png$/);

    const fetchedRes = await fetch(`${baseUrl}${uploadJson.url}`);
    assert.equal(fetchedRes.status, 200);
    assert.equal(fetchedRes.headers.get("content-type"), "image/png");
    assert.equal(fetchedRes.headers.get("x-content-type-options"), "nosniff");
    assert.equal(fetchedRes.headers.get("cross-origin-resource-policy"), "cross-origin");
    const fetchedBuf = Buffer.from(await fetchedRes.arrayBuffer());
    const fetchedHash = crypto.createHash("sha256").update(fetchedBuf).digest("hex");
    assert.equal(fetchedHash, expectedHash);

    const listRes = await fetch(`${baseUrl}/api/uploads/list`, {
      headers: { Cookie: adminHeaders.Cookie },
    });
    assert.equal(listRes.status, 200);
    const listJson = await listRes.json();
    assert.equal(listJson.success, true);
    assert.ok(listJson.files.some((f) => f.url === uploadJson.url));
  } finally {
    fs.rmSync(qaDirPublic, { recursive: true, force: true });
    fs.rmSync(qaDirDist, { recursive: true, force: true });
    if (prevSecret === undefined) delete process.env.ADMIN_BOOTSTRAP_PASSWORD;
    else process.env.ADMIN_BOOTSTRAP_PASSWORD = prevSecret;
    server.close();
  }
});

test("/uploads fallback hydrates missing disk files from MariaDB uploaded_media and rejects invalid blobs or traversal", async () => {
  const { app, server, baseUrl } = await startTestServer();
  const qaHydratedDir = path.resolve(process.cwd(), "public", "uploads", "qa-hydrated");
  const pngBuf = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64"
  );
  const expectedHash = crypto.createHash("sha256").update(pngBuf).digest("hex");

  app.locals.testUploadedMediaResolver = async (relPath) => {
    if (relPath === "qa-hydrated/photo.png") {
      return { mime_type: "image/png", data_blob: pngBuf };
    }
    if (relPath === "qa-hydrated/evil.png") {
      return { mime_type: "image/png", data_blob: Buffer.from("<html><script>alert(1)</script></html>") };
    }
    return null;
  };

  try {
    fs.rmSync(qaHydratedDir, { recursive: true, force: true });

    const hitRes = await fetch(`${baseUrl}/uploads/qa-hydrated/photo.png`);
    assert.equal(hitRes.status, 200);
    assert.equal(hitRes.headers.get("content-type"), "image/png");
    assert.equal(hitRes.headers.get("x-content-type-options"), "nosniff");
    assert.equal(hitRes.headers.get("cross-origin-resource-policy"), "cross-origin");
    assert.equal(hitRes.headers.get("cache-control"), "public, max-age=31536000");

    const hitBuf = Buffer.from(await hitRes.arrayBuffer());
    assert.equal(crypto.createHash("sha256").update(hitBuf).digest("hex"), expectedHash);
    assert.equal(
      fs.existsSync(path.join(qaHydratedDir, "photo.png")),
      true,
      "Expected disk write-through hydration in public/uploads/qa-hydrated/photo.png"
    );

    const evilRes = await fetch(`${baseUrl}/uploads/qa-hydrated/evil.png`);
    assert.equal(evilRes.status, 404);

    for (const badPath of [
      "/uploads/../.env",
      "/uploads/%2e%2e/package.json",
      "/uploads/.hidden.png",
    ]) {
      const badRes = await fetch(`${baseUrl}${badPath}`);
      assert.equal(badRes.status, 404, `Expected 404 for ${badPath}`);
    }
  } finally {
    delete app.locals.testUploadedMediaResolver;
    fs.rmSync(qaHydratedDir, { recursive: true, force: true });
    server.close();
  }
});

test("Store content product and CMS picture endpoints preserve distinct gallery/pack images and CMS media across reload", async () => {
  const prevSecret = process.env.ADMIN_BOOTSTRAP_PASSWORD;
  process.env.ADMIN_BOOTSTRAP_PASSWORD = "test-admin-secret-2026";
  const { server, baseUrl } = await startTestServer();

  try {
    const { token } = createEnvRootSessionToken();
    const adminHeaders = {
      "Content-Type": "application/json",
      Cookie: `titan_admin_session=${token}`,
      "X-Requested-With": "XMLHttpRequest",
    };

    const customProducts = [
      {
        ...MASTER_PRODUCTS[0],
        image: "/uploads/products/titan-shilajit-resin/custom-cover.png",
        images: [
          "/uploads/products/titan-shilajit-resin/custom-cover.png",
          "/uploads/products/titan-shilajit-resin/custom-gallery-2.png",
        ],
        packs: [
          {
            id: "trial",
            name: "Trial Pack (10g)",
            label: "Trial Pack",
            quantityText: "10g",
            price: 1199,
            mrp: 1999,
            image: "/uploads/products/titan-shilajit-resin/packs/trial-pack.png",
          },
          {
            id: "popular",
            name: "Popular Pack (20g)",
            label: "Popular Pack",
            quantityText: "20g",
            price: 1899,
            mrp: 2999,
            image: "/uploads/products/titan-shilajit-resin/packs/popular-pack.png",
          },
        ],
      },
      ...MASTER_PRODUCTS.slice(1),
    ];

    const prodSaveRes = await fetch(`${baseUrl}/api/store-content/products`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({ products: customProducts }),
    });
    assert.equal(prodSaveRes.status, 200);

    const cmsSaveRes = await fetch(`${baseUrl}/api/store-content/save`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        content: {
          logo: { imageUrl: "/uploads/brand-logo/qa-logo.png", width: 150, height: 48 },
          hero: {
            pictures: [
              {
                id: "slide-1",
                imageUrl: "/uploads/hero-slides/qa-hero-1.png",
                title: "QA Hero Slide",
              },
            ],
          },
          launchBanner: {
            enabled: true,
            imageUrl: "/uploads/launch-banner/qa-launch.png",
          },
          brandStory: {
            imageUrl: "/uploads/brand-story/qa-story.png",
          },
          qualityTrust: {
            cards: [
              {
                id: "card-1",
                title: "Purity",
                imageUrl: "/uploads/quality-cards/qa-card-1.png",
              },
            ],
          },
        },
      }),
    });
    assert.equal(cmsSaveRes.status, 200);

    const reloadedRes = await fetch(`${baseUrl}/api/store-content`);
    assert.equal(reloadedRes.status, 200);
    const reloaded = await reloadedRes.json();

    const firstProd = reloaded.products.find((p) => p.id === MASTER_PRODUCTS[0].id);
    assert.ok(firstProd);
    assert.equal(firstProd.image, "/uploads/products/titan-shilajit-resin/custom-cover.png");
    assert.deepEqual(firstProd.images, [
      "/uploads/products/titan-shilajit-resin/custom-cover.png",
      "/uploads/products/titan-shilajit-resin/custom-gallery-2.png",
    ]);
    assert.equal(
      firstProd.packs[0].image,
      "/uploads/products/titan-shilajit-resin/packs/trial-pack.png"
    );
    assert.equal(
      firstProd.packs[1].image,
      "/uploads/products/titan-shilajit-resin/packs/popular-pack.png"
    );

    assert.equal(reloaded.content.logo.imageUrl, "/uploads/brand-logo/qa-logo.png");
    assert.equal(
      reloaded.content.hero.pictures[0].imageUrl,
      "/uploads/hero-slides/qa-hero-1.png"
    );
    assert.equal(
      reloaded.content.launchBanner.imageUrl,
      "/uploads/launch-banner/qa-launch.png"
    );
    assert.equal(reloaded.content.brandStory.imageUrl, "/uploads/brand-story/qa-story.png");
    assert.equal(
      reloaded.content.qualityTrust.cards[0].imageUrl,
      "/uploads/quality-cards/qa-card-1.png"
    );
  } finally {
    if (prevSecret === undefined) delete process.env.ADMIN_BOOTSTRAP_PASSWORD;
    else process.env.ADMIN_BOOTSTRAP_PASSWORD = prevSecret;
    server.close();
  }
});

test("Review FK productId mapping and date normalization prevent 500 errors", async () => {
  assert.equal(normalizeReviewDateSql("August 14, 2026"), "2026-08-14");
  assert.equal(normalizeReviewDateSql("2026-07-19"), "2026-07-19");
  assert.match(normalizeReviewDateSql("Recently"), /^\d{4}-\d{2}-\d{2}$/);

  const validLookup = new Map([
    ["titan-shilajit-resin", "titan-shilajit-resin"],
    ["titan-honey-sticks-dark-chocolate", "titan-honey-sticks-dark-chocolate"],
  ]);
  assert.equal(resolveReviewProductId(validLookup, "titan-resin-20g"), "titan-shilajit-resin");
  assert.equal(
    resolveReviewProductId(validLookup, "titan-honey-chocolate"),
    "titan-honey-sticks-dark-chocolate"
  );
  assert.equal(resolveReviewProductId(validLookup, "nonexistent-legacy-id"), null);

  const prevSecret = process.env.ADMIN_BOOTSTRAP_PASSWORD;
  process.env.ADMIN_BOOTSTRAP_PASSWORD = "TestAdminPassword_Reviews_123!";
  const { server, baseUrl } = await startTestServer();
  try {
    const { token } = createEnvRootSessionToken();
    const adminHeaders = {
      "Content-Type": "application/json",
      Cookie: `titan_admin_session=${token}`,
      "X-Requested-With": "XMLHttpRequest",
    };

    const res = await fetch(`${baseUrl}/api/store-content/reviews`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        reviews: [
          {
            id: "rev-qa-1",
            productId: "titan-resin-20g",
            productName: "Titan Resin",
            name: "Vikram",
            location: "Delhi",
            rating: 5,
            review: "Excellent pure resin.",
            verifiedPurchase: true,
            date: "August 14, 2026",
          },
          {
            id: "rev-qa-2",
            productId: "titan-missing-deleted-id",
            productName: "Ritual Box",
            name: "Sameer",
            location: "Mumbai",
            rating: 5,
            review: "Great quality.",
            verifiedPurchase: true,
            date: "Recently",
          },
        ],
      }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.reviews[0].productId, "titan-shilajit-resin");
    assert.equal(body.reviews[0].date, "2026-08-14");
    assert.equal(body.reviews[1].productId, undefined);
    assert.match(body.reviews[1].date, /^\d{4}-\d{2}-\d{2}$/);
  } finally {
    if (prevSecret === undefined) delete process.env.ADMIN_BOOTSTRAP_PASSWORD;
    else process.env.ADMIN_BOOTSTRAP_PASSWORD = prevSecret;
    server.close();
  }
});

test("Missing static routes (/favicon.ico, /meta.json, /assets/hero_resin_stone.png, /sitemap.xml, /a) resolve cleanly", async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const faviconRes = await fetch(`${baseUrl}/favicon.ico`);
    assert.equal(faviconRes.status, 200);

    const metaRes = await fetch(`${baseUrl}/meta.json`);
    assert.equal(metaRes.status, 200);
    const metaJson = await metaRes.json();
    assert.ok(metaJson.name);

    const heroRes = await fetch(`${baseUrl}/assets/hero_resin_stone.png`);
    assert.equal(heroRes.status, 200);
    assert.match(heroRes.headers.get("content-type") || "", /^image\/png/i);

    const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`);
    assert.equal(sitemapRes.status, 200);
    assert.match(sitemapRes.headers.get("content-type") || "", /xml/i);

    const shortARes = await fetch(`${baseUrl}/a`, { redirect: "manual" });
    assert.equal(shortARes.status, 301);
    assert.equal(shortARes.headers.get("location"), "/");
  } finally {
    server.close();
  }
});

test("Website Gallery enforces admin auth, blocks path traversal, allows permanent deletion of any image, and scrubs product references", async () => {
  const prevSecret = process.env.ADMIN_BOOTSTRAP_PASSWORD;
  process.env.ADMIN_BOOTSTRAP_PASSWORD = "TestAdminPassword_Gallery_123!";
  const { server, baseUrl } = await startTestServer();
  const tempFolder = `qa-gallery-${Date.now().toString(36)}`;
  const tempAssetName = `qa-temp-asset-${Date.now().toString(36)}.png`;
  const tempAssetPublicPath = path.resolve(process.cwd(), "public/assets", tempAssetName);

  try {
    const unauthDel = await fetch(`${baseUrl}/api/uploads/delete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "/uploads/sample.png" }),
    });
    assert.equal(unauthDel.status, 401);

    const { token } = createEnvRootSessionToken();
    const adminHeaders = {
      "Content-Type": "application/json",
      Cookie: `titan_admin_session=${token}`,
      "X-Requested-With": "XMLHttpRequest",
    };

    const traversalRes = await fetch(`${baseUrl}/api/uploads/delete`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({ url: "/uploads/../../.env" }),
    });
    assert.equal(traversalRes.status, 400);

    const assetTraversalRes = await fetch(`${baseUrl}/api/uploads/delete`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({ url: "/assets/../../package.json" }),
    });
    assert.equal(assetTraversalRes.status, 400);

    const badExtAssetRes = await fetch(`${baseUrl}/api/uploads/delete`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({ url: "/assets/bad-script.js" }),
    });
    assert.equal(badExtAssetRes.status, 400);

    const tinyPngBase64 =
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=";
    const uploadRes = await fetch(`${baseUrl}/api/upload-image`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        dataUrl: `data:image/png;base64,${tinyPngBase64}`,
        filename: "gallery-item.png",
        folder: tempFolder,
      }),
    });
    assert.equal(uploadRes.status, 200);
    const uploadJson = await uploadRes.json();
    assert.ok(uploadJson.url.startsWith(`/uploads/${tempFolder}/`));

    // Attach uploaded URL onto a live product before deleting from Gallery
    const initialStoreRes = await fetch(`${baseUrl}/api/store-content`);
    assert.equal(initialStoreRes.status, 200);
    const initialStoreJson = await initialStoreRes.json();
    const updatedProducts = (initialStoreJson.products || []).map((p, idx) =>
      idx === 0
        ? {
            ...p,
            image: uploadJson.url,
            images: [uploadJson.url, ...(p.images || []).filter((u) => u !== uploadJson.url)],
            homepageImages: {
              ...(p.homepageImages || {}),
              coverImage: uploadJson.url,
              galleryImages: [uploadJson.url, ...(p.images || []).filter((u) => u !== uploadJson.url)],
            },
          }
        : p
    );
    const saveProdRes = await fetch(`${baseUrl}/api/store-content/products`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({ products: updatedProducts }),
    });
    assert.equal(saveProdRes.status, 200);

    // Create a temporary /assets image to verify asset deletion permanently without touching shipped files
    fs.mkdirSync(path.dirname(tempAssetPublicPath), { recursive: true });
    fs.writeFileSync(tempAssetPublicPath, Buffer.from(tinyPngBase64, "base64"));

    const listRes = await fetch(`${baseUrl}/api/uploads/list`, { headers: adminHeaders });
    assert.equal(listRes.status, 200);
    const listJson = await listRes.json();
    assert.ok(listJson.files.some((f) => f.url === uploadJson.url && f.deletable === true));
    assert.ok(listJson.files.some((f) => f.url === `/assets/${tempAssetName}` && f.deletable === true));

    const delUploadRes = await fetch(`${baseUrl}/api/uploads/delete`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({ url: uploadJson.url }),
    });
    assert.equal(delUploadRes.status, 200);
    const delUploadJson = await delUploadRes.json();
    assert.equal(delUploadJson.success, true);
    assert.ok(delUploadJson.diskDeletedCount >= 1);
    assert.ok(delUploadJson.scrubbedProducts >= 1);

    const afterGetUploadRes = await fetch(`${baseUrl}${uploadJson.url}`);
    assert.equal(afterGetUploadRes.status, 404);

    // Confirm deleted image URL was also permanently scrubbed from live store products
    const postDeleteStoreRes = await fetch(`${baseUrl}/api/store-content`);
    assert.equal(postDeleteStoreRes.status, 200);
    const postDeleteStoreJson = await postDeleteStoreRes.json();
    const firstProdAfter = postDeleteStoreJson.products?.[0];
    assert.notEqual(firstProdAfter?.image, uploadJson.url);
    assert.ok(!(firstProdAfter?.images || []).includes(uploadJson.url));

    // Delete temporary asset from /assets/ permanently
    const delAssetRes = await fetch(`${baseUrl}/api/uploads/delete`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({ url: `/assets/${tempAssetName}` }),
    });
    assert.equal(delAssetRes.status, 200);
    const delAssetJson = await delAssetRes.json();
    assert.equal(delAssetJson.success, true);
    assert.ok(delAssetJson.diskDeletedCount >= 1);
    assert.equal(fs.existsSync(tempAssetPublicPath), false);
  } finally {
    if (prevSecret === undefined) delete process.env.ADMIN_BOOTSTRAP_PASSWORD;
    else process.env.ADMIN_BOOTSTRAP_PASSWORD = prevSecret;
    for (const targetPath of [
      path.resolve(process.cwd(), "public/uploads", tempFolder),
      path.resolve(process.cwd(), "dist/uploads", tempFolder),
      tempAssetPublicPath,
    ]) {
      try {
        if (fs.existsSync(targetPath)) fs.rmSync(targetPath, { recursive: true, force: true });
      } catch {
        // ignore cleanup error
      }
    }
    server.close();
  }
});

test("Product uploaded cover, gallery, and pack images survive sequential Save + Sync persistence without reverting", async () => {
  const prevSecret = process.env.ADMIN_BOOTSTRAP_PASSWORD;
  process.env.ADMIN_BOOTSTRAP_PASSWORD = "TestAdminPassword_ProdSync_123!";
  const { server, baseUrl } = await startTestServer();
  const tempFolder = `qa-prodsync-${Date.now().toString(36)}`;

  try {
    const { token } = createEnvRootSessionToken();
    const adminHeaders = {
      "Content-Type": "application/json",
      Cookie: `titan_admin_session=${token}`,
      "X-Requested-With": "XMLHttpRequest",
    };

    const tinyPngBase64 =
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=";
    const uploadCoverRes = await fetch(`${baseUrl}/api/upload-image`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        dataUrl: `data:image/png;base64,${tinyPngBase64}`,
        filename: "custom-cover.png",
        folder: tempFolder,
      }),
    });
    assert.equal(uploadCoverRes.status, 200);
    const uploadCover = await uploadCoverRes.json();

    const uploadPackRes = await fetch(`${baseUrl}/api/upload-image`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        dataUrl: `data:image/png;base64,${tinyPngBase64}`,
        filename: "custom-trial-pack.png",
        folder: tempFolder,
      }),
    });
    assert.equal(uploadPackRes.status, 200);
    const uploadPack = await uploadPackRes.json();

    const storeRes = await fetch(`${baseUrl}/api/store-content`);
    const storeJson = await storeRes.json();
    const targetProd = storeJson.products.find((p) => p.id === "titan-shilajit-resin") || storeJson.products[0];

    const editedPacks = (targetProd.packs || []).map((pk, idx) =>
      idx === 0 ? { ...pk, image: uploadPack.url } : pk
    );
    const editedProducts = storeJson.products.map((p) =>
      p.id === targetProd.id
        ? {
            ...p,
            image: uploadCover.url,
            images: [uploadCover.url, uploadPack.url],
            packs: editedPacks,
            homepageImages: {
              ...(p.homepageImages || {}),
              coverImage: uploadCover.url,
              trialImage: uploadPack.url,
              galleryImages: [uploadCover.url, uploadPack.url],
            },
          }
        : p
    );

    const prodSaveRes = await fetch(`${baseUrl}/api/store-content/products`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({ products: editedProducts }),
    });
    assert.equal(prodSaveRes.status, 200);
    const prodSaveJson = await prodSaveRes.json();
    assert.equal(prodSaveJson.success, true);

    const cmsSaveRes = await fetch(`${baseUrl}/api/store-content/save`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        content: {
          ...(storeJson.content || {}),
          homepageProducts: {
            ...((storeJson.content || {}).homepageProducts || {}),
            [targetProd.id]: {
              coverImage: uploadCover.url,
              trialImage: uploadPack.url,
              galleryImages: [uploadCover.url, uploadPack.url],
            },
          },
        },
      }),
    });
    assert.equal(cmsSaveRes.status, 200);

    const afterSyncStoreRes = await fetch(`${baseUrl}/api/store-content`);
    assert.equal(afterSyncStoreRes.status, 200);
    const afterSyncJson = await afterSyncStoreRes.json();
    const persisted = afterSyncJson.products.find((p) => p.id === targetProd.id);
    assert.equal(persisted.image, uploadCover.url);
    assert.equal(persisted.packs[0].image, uploadPack.url);
    assert.deepEqual(persisted.images.slice(0, 2), [uploadCover.url, uploadPack.url]);
  } finally {
    if (prevSecret === undefined) delete process.env.ADMIN_BOOTSTRAP_PASSWORD;
    else process.env.ADMIN_BOOTSTRAP_PASSWORD = prevSecret;
    for (const dirRoot of [
      path.resolve(process.cwd(), "public/uploads", tempFolder),
      path.resolve(process.cwd(), "dist/uploads", tempFolder),
    ]) {
      try {
        if (fs.existsSync(dirRoot)) fs.rmSync(dirRoot, { recursive: true, force: true });
      } catch {
        // ignore cleanup error
      }
    }
    server.close();
  }
});

test("cancelOrderInTransaction enforces phone check, 6h window, delivered guard, restocks inventory, and is idempotent", async () => {
  const executed = [];
  let orderRow = {
    id: "ord-test-1",
    order_number: "TN-555111",
    invoice_number: "INV-2612-555111",
    customer_phone: "+91 98765 43210",
    customer_name: "Aarav Sharma",
    customer_email: "aarav@example.com",
    status: "confirmed",
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
  };

  const mockConn = {
    async execute(sql, params) {
      executed.push({ sql, params });
      if (sql.includes("SELECT * FROM orders")) {
        return [orderRow ? [orderRow] : []];
      }
      if (sql.includes("UPDATE orders")) {
        orderRow = { ...orderRow, status: "cancelled", return_status: "cancelled" };
        return [{ affectedRows: 1 }];
      }
      if (sql.includes("SELECT product_id, quantity FROM order_items")) {
        return [[{ product_id: "titan-shilajit-resin", quantity: 2 }]];
      }
      return [{ affectedRows: 1 }];
    },
  };

  // Wrong phone -> 403
  await assert.rejects(
    cancelOrderInTransaction(mockConn, {
      key: "TN-555111",
      phone: "9999999999",
      reason: "Changed mind",
      isAdmin: false,
    }),
    (err) => err.statusCode === 403 && /Mobile number/i.test(err.message)
  );

  // Delivered order -> 400 for customer
  orderRow = { ...orderRow, status: "delivered" };
  await assert.rejects(
    cancelOrderInTransaction(mockConn, {
      key: "TN-555111",
      phone: "9876543210",
      reason: "Changed mind",
      isAdmin: false,
    }),
    (err) => err.statusCode === 400 && /delivered/i.test(err.message)
  );

  // Expired 6h window -> 400 for customer
  orderRow = {
    ...orderRow,
    status: "confirmed",
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
  };
  await assert.rejects(
    cancelOrderInTransaction(mockConn, {
      key: "TN-555111",
      phone: "9876543210",
      reason: "Changed mind",
      isAdmin: false,
    }),
    (err) => err.statusCode === 400 && /6-hour/i.test(err.message)
  );

  // Within 6h + normalized phone -> cancels & restocks
  orderRow = {
    ...orderRow,
    status: "confirmed",
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 1).toISOString(),
  };
  executed.length = 0;
  const cancelled = await cancelOrderInTransaction(mockConn, {
    key: "TN-555111",
    phone: "+91-9876543210",
    reason: "Ordered by mistake",
    isAdmin: false,
  });
  assert.equal(cancelled.alreadyCancelled, false);
  assert.equal(cancelled.orderId, "ord-test-1");
  assert.ok(executed.some((e) => e.sql.includes("UPDATE orders") && e.sql.includes("status = 'cancelled'")));
  assert.ok(executed.some((e) => e.sql.includes("UPDATE inventory") && e.params[0] === 2));
  assert.ok(executed.some((e) => e.sql.includes("UPDATE products") && e.params[0] === 2));

  // Calling again is idempotent (no duplicate restock)
  executed.length = 0;
  const repeat = await cancelOrderInTransaction(mockConn, {
    key: "TN-555111",
    phone: "9876543210",
    reason: "Duplicate click",
    isAdmin: false,
  });
  assert.equal(repeat.alreadyCancelled, true);
  assert.ok(!executed.some((e) => e.sql.includes("UPDATE inventory")));

  // Missing order -> 404
  orderRow = null;
  await assert.rejects(
    cancelOrderInTransaction(mockConn, {
      key: "TN-000000",
      phone: "9876543210",
      reason: "Not found",
      isAdmin: false,
    }),
    (err) => err.statusCode === 404 && /Order not found/i.test(err.message)
  );
});

test("Route-specific SEO HTML injection and /merchant-feed.xml produce accurate canonicals, schema, and product variants", async () => {
  const sampleHtml = fs.readFileSync(path.resolve(process.cwd(), "index.html"), "utf8");

  // Product page gets unique title, self-canonical, og:type=product, and Product + BreadcrumbList schema
  const productHtml = injectRouteSeoIntoHtml(sampleHtml, "/product/titan-honey-sticks-strawberry");
  assert.match(productHtml, /<title>Titan Shilajit Honey Sticks — Strawberry — Price, Packs &amp; Details \| Titan Shilajit<\/title>/);
  assert.match(productHtml, /<link rel="canonical" href="https:\/\/srtwellbeing\.com\/product\/titan-honey-sticks-strawberry" \/>/);
  assert.match(productHtml, /<meta property="og:type" content="product" \/>/);
  assert.match(productHtml, /"sku":"titan-honey-sticks-strawberry-trial"/);
  assert.match(productHtml, /titan-honey-sticks-strawberry\/banner\.jpg/);
  assert.match(productHtml, /"@type":"BreadcrumbList"/);

  // /faqs canonicalizes to /faq
  const faqsHtml = injectRouteSeoIntoHtml(sampleHtml, "/faqs");
  assert.match(faqsHtml, /<link rel="canonical" href="https:\/\/srtwellbeing\.com\/faq" \/>/);

  // /checkout is noindex, nofollow
  const checkoutHtml = injectRouteSeoIntoHtml(sampleHtml, "/checkout");
  assert.match(checkoutHtml, /<meta name="robots" content="noindex, nofollow" \/>/);

  // Organization schema in index.html carries confirmed GSTIN
  assert.match(sampleHtml, /"taxID":\s*"07AFQFS1878F1ZG"/);

  // Men's Wellness hub & research articles inject CollectionPage/Article + BreadcrumbList schema
  const hubHtml = injectRouteSeoIntoHtml(sampleHtml, "/mens-wellness");
  assert.match(hubHtml, /"@type":"CollectionPage"/);
  assert.match(hubHtml, /<link rel="canonical" href="https:\/\/srtwellbeing\.com\/mens-wellness" \/>/);
  const researchHtml = injectRouteSeoIntoHtml(sampleHtml, "/shilajit-and-testosterone");
  assert.match(researchHtml, /"@type":"Article"/);
  assert.match(researchHtml, /<meta property="og:type" content="article" \/>/);
  assert.match(researchHtml, /"BreadcrumbList"/);

  // /merchant-feed.xml serves valid XML with product variants
  const { server, baseUrl } = await startTestServer();
  try {
    const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`);
    assert.equal(sitemapRes.status, 200);
    const sitemapXml = await sitemapRes.text();
    for (const p of [
      "/mens-wellness",
      "/testosterone-hormonal-health",
      "/shilajit-and-mens-wellness",
      "/shilajit-and-testosterone",
      "/shilajit-vs-pre-workout",
      "/shilajit-vs-coffee",
      "/pre-workout-without-caffeine",
      "/workout-nutrition-and-recovery",
      "/shilajit-scientific-research",
    ]) {
      assert.ok(sitemapXml.includes(`https://srtwellbeing.com${p}</loc>`), `Missing ${p} in sitemap.xml`);
    }

    const feedRes = await fetch(`${baseUrl}/merchant-feed.xml`);
    assert.equal(feedRes.status, 200);
    assert.match(feedRes.headers.get("content-type") || "", /application\/xml/);
    const xml = await feedRes.text();
    assert.match(xml, /<g:item_group_id>titan-shilajit-resin<\/g:item_group_id>/);
    assert.match(xml, /<g:item_group_id>titan-honey-sticks-strawberry<\/g:item_group_id>/);
    assert.match(xml, /<g:identifier_exists>no<\/g:identifier_exists>/);
    assert.match(xml, /<g:google_product_category>/);
    assert.match(xml, /<g:shipping>/);
    assert.match(xml, /<g:custom_label_0>/);
    assert.match(xml, /<g:custom_label_1>/);
    assert.ok((xml.match(/<item>/g) || []).length >= 4);
    const strawberryItemMatch = xml.match(/<item>(?:(?!<\/item>)[\s\S])*?<g:item_group_id>titan-honey-sticks-strawberry<\/g:item_group_id>[\s\S]*?<\/item>/);
    assert.ok(strawberryItemMatch);
    assert.ok(!strawberryItemMatch[0].includes("/titan-shilajit-resin/"));
  } finally {
    server.close();
  }
});







