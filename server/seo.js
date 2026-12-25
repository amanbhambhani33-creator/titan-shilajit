import fs from "fs";
import path from "path";
import { MASTER_PRODUCTS, MASTER_STORE_SETTINGS } from "./masterData.js";
import { db, isDbConfigured, isDbInCooldown } from "./db.js";

export const SITE_ORIGIN = "https://srtwellbeing.com";
export const INSTAGRAM_OFFICIAL_URL = "https://www.instagram.com/srtwellbeing.official/";

export const LINK_HEADER_VALUE = [
  '</llms.txt>; rel="alternate"; type="text/plain"',
  '</index.md>; rel="alternate"; type="text/markdown"',
  '</.well-known/mcp/server-card.json>; rel="describedby"; type="application/json"',
].join(", ");

export const KNOWN_STATIC_ROUTES = new Set([
  "/",
  "/index.md",
  "/shop",
  "/new-year-sale",
  "/why-titan",
  "/shilajit-guide",
  "/wellness-assessment",
  "/mens-wellness",
  "/testosterone-hormonal-health",
  "/shilajit-and-mens-wellness",
  "/shilajit-and-testosterone",
  "/shilajit-vs-pre-workout",
  "/shilajit-vs-coffee",
  "/pre-workout-without-caffeine",
  "/workout-nutrition-and-recovery",
  "/shilajit-scientific-research",
  "/about",
  "/contact",
  "/faq",
  "/faqs",
  "/checkout",
  "/billing",
  "/order-confirmation",
  "/shipping-policy",
  "/refund-policy",
  "/privacy-policy",
  "/terms-and-conditions",
  "/disclaimer",
  "/admin",
  "/admin-desk",
]);

export function normalizePathname(rawPath = "/") {
  const clean = String(rawPath || "/").split("?")[0].split("#")[0] || "/";
  if (clean.length > 1 && clean.endsWith("/")) {
    return clean.slice(0, -1);
  }
  return clean;
}

export async function getKnownProductSlugs() {
  const slugs = new Set(MASTER_PRODUCTS.map((p) => p.slug));
  try {
    if (isDbConfigured() && !isDbInCooldown()) {
      const [rows] = await db.execute("SELECT slug FROM products");
      if (Array.isArray(rows)) {
        for (const r of rows) {
          if (r?.slug) slugs.add(String(r.slug));
        }
      }
    }
  } catch {
    // Fallback gracefully to MASTER_PRODUCTS when DB is offline
  }
  return slugs;
}

export async function isKnownFrontendRoute(rawPath) {
  const p = normalizePathname(rawPath);
  if (KNOWN_STATIC_ROUTES.has(p)) return true;
  if (p === "/supreme-titanadmin" || p.startsWith("/supreme-titanadmin/")) {
    return true;
  }
  if (p.startsWith("/product/")) {
    const slug = p.slice("/product/".length);
    if (!slug || slug.includes("/")) return false;
    const slugs = await getKnownProductSlugs();
    return slugs.has(decodeURIComponent(slug));
  }
  return false;
}

export function prefersMarkdown(req) {
  const accept = String(req.headers?.accept || "").toLowerCase();
  if (!accept) return false;
  return accept.includes("text/markdown") || accept.includes("text/x-markdown");
}

export function isViteInternalPath(pathname) {
  return (
    pathname.startsWith("/@vite") ||
    pathname.startsWith("/@fs") ||
    pathname.startsWith("/@id") ||
    pathname.startsWith("/@react-refresh") ||
    pathname.startsWith("/src/") ||
    pathname.startsWith("/node_modules/") ||
    pathname.startsWith("/assets/") ||
    pathname.startsWith("/uploads/")
  );
}

export function hasFileExtension(pathname) {
  const lastSeg = pathname.split("/").pop() || "";
  return /\.[a-z0-9]{1,8}$/i.test(lastSeg);
}

export function getMcpServerCard(req) {
  const host = req?.get?.("host");
  const proto = req?.protocol || "https";
  const baseUrl = host ? `${proto}://${host}` : SITE_ORIGIN;
  const publicBase = host && !host.includes("127.0.0.1") && !host.includes("localhost") ? baseUrl : SITE_ORIGIN;

  return {
    $schema: "https://modelcontextprotocol.io/schemas/server-card/v1.json",
    name: "titan-shilajit-storefront",
    title: "Titan Shilajit (SRT Wellbeing) Catalog & Serviceability MCP Server",
    version: "1.0.0",
    protocolVersion: "2025-03-26",
    description:
      "Read-only Model Context Protocol server for Titan Pure Himalayan Shilajit Resin and Honey Sticks product catalog, pack pricing (INR), Herbified Healthcare COA testing details, and Pan-India Delhivery serviceability.",
    endpoint: `${publicBase}/api/mcp`,
    transport: {
      type: "streamable-http",
      endpoint: `${publicBase}/api/mcp`,
    },
    serverInfo: {
      name: "titan-shilajit-storefront",
      version: "1.0.0",
    },
    homepage: `${publicBase}/`,
    documentationUrl: `${publicBase}/llms.txt`,
    capabilities: {
      tools: { listChanged: false },
      resources: { subscribe: false, listChanged: false },
    },
    authentication: { required: false },
    tools: [
      {
        name: "search_products",
        description:
          "Search Titan Shilajit catalog products by name, category (resin, honey-sticks), or wellness benefit.",
        inputSchema: {
          type: "object",
          properties: {
            query: { type: "string", description: "Search keyword e.g. resin, honey, chocolate, stamina" },
            category: { type: "string", description: "Optional filter: resin, honey-sticks, or all" },
          },
        },
      },
      {
        name: "get_product_details",
        description:
          "Retrieve full pack pricing, Fulvic Acid content, ingredients, and Certificate of Analysis (COA) details for a product slug.",
        inputSchema: {
          type: "object",
          properties: {
            slug: { type: "string", description: "Product slug e.g. titan-shilajit-resin" },
          },
          required: ["slug"],
        },
      },
      {
        name: "check_delivery_pincode",
        description: "Check Delhivery Pan-India serviceability and shipping estimate for a 6-digit Indian PIN code.",
        inputSchema: {
          type: "object",
          properties: {
            pincode: { type: "string", description: "6-digit Indian postal code e.g. 110006" },
          },
          required: ["pincode"],
        },
      },
    ],
  };
}

export async function handleMcpRequest(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Link", LINK_HEADER_VALUE);

  if (req.method === "GET") {
    return res.status(200).json(getMcpServerCard(req));
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body = req.body || {};
  const id = body.id ?? null;
  const method = body.method;
  const params = body.params || {};

  if (method === "initialize") {
    return res.status(200).json({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2025-03-26",
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "titan-shilajit-storefront", version: "1.0.0" },
      },
    });
  }

  if (method === "tools/list") {
    const card = getMcpServerCard(req);
    return res.status(200).json({
      jsonrpc: "2.0",
      id,
      result: { tools: card.tools },
    });
  }

  if (method === "tools/call") {
    const toolName = params.name;
    const args = params.arguments || {};

    if (toolName === "search_products") {
      const q = String(args.query || "").trim().toLowerCase();
      const cat = String(args.category || "").trim().toLowerCase();
      const matches = MASTER_PRODUCTS.filter((p) => {
        if (cat && cat !== "all" && p.category !== cat) return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.tagline.toLowerCase().includes(q)
        );
      }).map((p) => ({
        slug: p.slug,
        name: p.name,
        category: p.category,
        priceInr: p.price,
        mrpInr: p.mrp,
        rating: p.rating,
        reviewCount: p.reviewCount,
        url: `${SITE_ORIGIN}/product/${p.slug}`,
        packs: (p.packs || []).map((pk) => ({
          id: pk.id,
          name: pk.name,
          quantity: pk.quantityText,
          priceInr: pk.price,
          mrpInr: pk.mrp,
        })),
      }));

      return res.status(200).json({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(matches, null, 2) }],
        },
      });
    }

    if (toolName === "get_product_details") {
      const slug = String(args.slug || "").trim();
      const product = MASTER_PRODUCTS.find((p) => p.slug === slug);
      if (!product) {
        return res.status(200).json({
          jsonrpc: "2.0",
          id,
          result: {
            isError: true,
            content: [{ type: "text", text: `Product '${slug}' not found.` }],
          },
        });
      }
      return res.status(200).json({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(product, null, 2) }],
        },
      });
    }

    if (toolName === "check_delivery_pincode") {
      const pin = String(args.pincode || "").trim();
      if (!/^[1-9][0-9]{5}$/.test(pin)) {
        return res.status(200).json({
          jsonrpc: "2.0",
          id,
          result: {
            isError: true,
            content: [{ type: "text", text: "Invalid 6-digit Indian PIN code." }],
          },
        });
      }
      const isMetroPrefix = ["11", "40", "56", "50", "60", "70", "12", "20"].some((prefix) =>
        pin.startsWith(prefix)
      );
      return res.status(200).json({
        jsonrpc: "2.0",
        id,
        result: {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  pincode: pin,
                  serviceable: true,
                  carrier: "Delhivery Express",
                  shippingFeeInr: 0,
                  codAvailable: true,
                  prepaidDiscountInr: 50,
                  estimatedDelivery: isMetroPrefix ? "1-3 business days" : "3-5 business days",
                },
                null,
                2
              ),
            },
          ],
        },
      });
    }

    return res.status(200).json({
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Unknown tool: ${toolName}` },
    });
  }

  return res.status(200).json({
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Unsupported MCP method: ${method}` },
  });
}

export function buildMarkdownForPath(rawPath) {
  const p = normalizePathname(rawPath);

  if (p === "/" || p === "/index.md") {
    const productLines = MASTER_PRODUCTS.map(
      (prod) =>
        `### [${prod.name}](${SITE_ORIGIN}/product/${prod.slug})\n` +
        `- **Starting Price**: ₹${prod.price} (MRP ₹${prod.mrp} — ${prod.discount})\n` +
        `- **Pack Options**: ${(prod.packs || []).map((pk) => `${pk.name} (${pk.quantityText}): ₹${pk.price}`).join(" | ")}\n` +
        `- **Rating**: ${prod.rating}/5 (${prod.reviewCount} verified reviews)\n` +
        `- **Summary**: ${prod.shortDescription}\n`
    ).join("\n");

    return (
      `# Titan Shilajit — Pure Himalayan Shilajit Resin & Honey Sticks\n\n` +
      `> Grade-A Pure Himalayan Shilajit Resin (74.4% w/w Fulvic Acid on Batch HHC-SRSR-09/26-01 COA) and single-serve 600mg Shilajit Honey Sticks harvested above 16,000 ft and batch COA tested by Herbified Healthcare (ICP-MS heavy metals).\n\n` +
      `## Key Store Offers\n` +
      `- Free Express Pan-India Delivery via Delhivery\n` +
      `- Extra ₹50 OFF Prepaid Orders + Code \`FIRST50\` for ₹50 off first order\n` +
      `- 6-Hour Instant Order Cancellation & 24-Hour Return Window upon Delivery\n\n` +
      `## Product Collection\n\n${productLines}\n` +
      `## Trust, Contact & Legal\n` +
      `- [About Titan Shilajit](${SITE_ORIGIN}/about)\n` +
      `- [Contact Us](${SITE_ORIGIN}/contact) — ${MASTER_STORE_SETTINGS.supportPhone} | ${MASTER_STORE_SETTINGS.supportEmail}\n` +
      `- [Instagram @srtwellbeing.official](${INSTAGRAM_OFFICIAL_URL})\n` +
      `- [Why Titan](${SITE_ORIGIN}/why-titan) | [Shilajit Guide](${SITE_ORIGIN}/shilajit-guide) | [FAQ](${SITE_ORIGIN}/faq)\n` +
      `- [Terms & Conditions](${SITE_ORIGIN}/terms-and-conditions) | [Privacy Policy](${SITE_ORIGIN}/privacy-policy) | [Shipping Policy](${SITE_ORIGIN}/shipping-policy) | [Returns & Cancellations](${SITE_ORIGIN}/refund-policy)\n`
    );
  }

  if (p.startsWith("/product/")) {
    const slug = decodeURIComponent(p.slice("/product/".length));
    const prod = MASTER_PRODUCTS.find((item) => item.slug === slug);
    if (!prod) return null;
    return (
      `# ${prod.name}\n\n` +
      `> ${prod.tagline}\n\n` +
      `- **Price**: ₹${prod.price} INR (MRP ₹${prod.mrp} INR — ${prod.discount})\n` +
      `- **Origin**: ${prod.origin}\n` +
      `- **Actives**: ${prod.fulvicAcidContent}\n` +
      `- **Rating**: ${prod.rating}/5 (${prod.reviewCount} reviews)\n\n` +
      `## Available Packs\n` +
      (prod.packs || [])
        .map((pk) => `- **${pk.name}** (${pk.quantityText}): ₹${pk.price} (MRP ₹${pk.mrp}, ${pk.savings})`)
        .join("\n") +
      `\n\n## Description\n${prod.description}\n\n` +
      `## Usage\n` +
      (prod.usage || []).map((u) => `- **${u.step}**: ${u.instruction}`).join("\n") +
      `\n\n[Order on Titan Shilajit](${SITE_ORIGIN}/product/${prod.slug})\n`
    );
  }

  if (p === "/shop") {
    return (
      `# Shop Titan Shilajit Catalog\n\n` +
      MASTER_PRODUCTS.map(
        (prod) =>
          `- [${prod.name}](${SITE_ORIGIN}/product/${prod.slug}) — ₹${prod.price} (MRP ₹${prod.mrp}) — ${prod.tagline}`
      ).join("\n") +
      `\n`
    );
  }

  if (p === "/new-year-sale") {
    return (
      `# Titan Shilajit — New Year & Christmas Vitality Sale\n\n` +
      `Limited-time New Year & Christmas festive offer on COA-verified Pure Himalayan Shilajit Resin and 600mg Shilajit Honey Sticks.\n\n` +
      `- [View Sale & Shop Collection](${SITE_ORIGIN}/new-year-sale)\n` +
      `- [All Products](${SITE_ORIGIN}/shop)\n`
    );
  }

  if (p === "/about") {
    return (
      `# About Titan Shilajit (SRT Wellbeing)\n\n` +
      `Titan Shilajit (operated by Shri Ram Traders, Delhi, India - 110006) sources Himalayan Shilajit above 16,000 ft, purified via classical 40-day Surya Tapi Triphala Shodhana, with batch Certificates of Analysis (COA) issued by Herbified Healthcare (New Delhi-110020) including ICP-MS heavy metals compliance.\n\n` +
      `- Headquarters: Shri Ram Traders, Delhi, India - 110006\n` +
      `- Customer Care: ${MASTER_STORE_SETTINGS.supportPhone}\n` +
      `- Email: ${MASTER_STORE_SETTINGS.supportEmail}\n`
    );
  }

  if (p === "/contact") {
    return (
      `# Contact Titan Shilajit\n\n` +
      `- **Customer Care & WhatsApp**: ${MASTER_STORE_SETTINGS.supportPhone} (https://wa.me/919958474229)\n` +
      `- **Email**: ${MASTER_STORE_SETTINGS.supportEmail}\n` +
      `- **Address**: Shri Ram Traders, Delhi, India - 110006\n` +
      `- **Business Hours**: Monday – Saturday: 9:00 AM – 8:00 PM IST\n` +
      `- **Instagram**: ${INSTAGRAM_OFFICIAL_URL}\n`
    );
  }

  if (p === "/terms-and-conditions") {
    return (
      `# Terms & Conditions — Titan Shilajit (SRT Wellbeing)\n\n` +
      `Orders placed on srtwellbeing.com are fulfilled by Shri Ram Traders (Delhi, India). Customers receive a 6-hour instant cancellation window after order placement and a 24-hour post-delivery return guarantee for transit damage or broken seals.\n`
    );
  }

  return (
    `# Titan Shilajit — ${p.replace("/", "").replace(/-/g, " ").toUpperCase()}\n\n` +
    `Visit [Titan Shilajit](${SITE_ORIGIN}${p}) for complete details.\n`
  );
}

export function build404Html(reqPath = "/") {
  const safePath = String(reqPath || "/").replace(/[<>&"']/g, "");
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, nofollow" />
    <title>404 — Page Not Found | Titan Shilajit</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; background: #F7F5EF; color: #292D29; margin: 0; padding: 3rem 1.25rem; display: flex; align-items: center; justify-content: center; min-height: 100vh; }
      main { max-width: 560px; width: 100%; background: #fff; border: 1px solid #E8E6DE; border-radius: 12px; padding: 2.5rem; }
      .code { font-size: 0.75rem; font-weight: 700; letter-spacing: 0.2em; text-transform: uppercase; color: #B89A63; }
      h1 { font-size: 1.875rem; margin: 0.5rem 0 0.75rem; color: #254735; }
      p { color: #747970; line-height: 1.6; margin: 0 0 1.5rem; }
      .links { display: flex; flex-wrap: wrap; gap: 0.75rem; }
      a { display: inline-block; padding: 0.65rem 1.15rem; border-radius: 6px; text-decoration: none; font-size: 0.8125rem; font-weight: 600; }
      a.primary { background: #254735; color: #fff; }
      a.secondary { background: #F7F5EF; color: #254735; border: 1px solid #E8E6DE; }
    </style>
  </head>
  <body>
    <main>
      <div class="code">HTTP 404 • PAGE NOT FOUND</div>
      <h1>404 — Page Not Found</h1>
      <p>The page <strong>${safePath}</strong> could not be found on Titan Shilajit (srtwellbeing.com).</p>
      <nav class="links">
        <a class="primary" href="/">Go to Homepage</a>
        <a class="secondary" href="/shop">Shop Collection</a>
        <a class="secondary" href="/about">About Us</a>
        <a class="secondary" href="/contact">Contact Us</a>
      </nav>
    </main>
  </body>
</html>`;
}

export function readPublicTextFile(relPath) {
  const candidates = [
    path.resolve(process.cwd(), "public", relPath),
    path.resolve(process.cwd(), "dist", relPath),
  ];
  for (const full of candidates) {
    if (fs.existsSync(full)) {
      return fs.readFileSync(full, "utf8");
    }
  }
  return null;
}

function escapeHtmlAttr(val) {
  return String(val || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeXml(val) {
  return String(val || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toAbsoluteAssetUrl(rawUrl) {
  const defaultImg = `${SITE_ORIGIN}/uploads/products/titan-shilajit-resin/banner.jpg`;
  if (!rawUrl) return defaultImg;
  const clean = String(rawUrl).split("?")[0].trim();
  if (!clean) return defaultImg;
  if (/^https?:\/\//i.test(clean)) return clean;
  return `${SITE_ORIGIN}${clean.startsWith("/") ? "" : "/"}${clean}`;
}

export function getServerRouteMeta(rawPath = "/", products = MASTER_PRODUCTS) {
  const p = normalizePathname(rawPath);
  const defaultImg = `${SITE_ORIGIN}/uploads/products/titan-shilajit-resin/banner.jpg`;

  if (p === "/") {
    return {
      title: "Titan Shilajit — Pure Himalayan Shilajit Resin & Honey Sticks",
      description:
        "Shop Titan Pure Himalayan Shilajit Resin and single-serve Honey Sticks (Classic, Dark Chocolate & Strawberry). Free Pan-India delivery and COD available.",
      canonicalPath: "/",
      robots: "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1",
      ogType: "website",
      ogImage: defaultImg,
      routeSchema: null,
    };
  }

  if (p === "/shop") {
    return {
      title: "Shop Pure Himalayan Shilajit Resin & Honey Sticks | Titan Shilajit",
      description:
        "Browse the complete Titan Shilajit catalog: pure Himalayan Shilajit resin jars (10g–30g packs) and Classic, Dark Chocolate & Strawberry honey sticks.",
      canonicalPath: "/shop",
      robots: "index, follow",
      ogType: "website",
      ogImage: defaultImg,
      routeSchema: {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "CollectionPage",
            "@id": `${SITE_ORIGIN}/shop#webpage`,
            url: `${SITE_ORIGIN}/shop`,
            name: "Shop Titan Shilajit",
            isPartOf: { "@id": `${SITE_ORIGIN}/#website` },
            inLanguage: "en-IN",
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_ORIGIN}/` },
              { "@type": "ListItem", position: 2, name: "Shop", item: `${SITE_ORIGIN}/shop` },
            ],
          },
        ],
      },
    };
  }

  if (p === "/new-year-sale") {
    return {
      title: "New Year & Festive Sale — Titan Shilajit Resin & Honey Sticks",
      description:
        "Explore seasonal offers on Titan Pure Himalayan Shilajit Resin and Honey Sticks. Free Pan-India delivery with Cash on Delivery.",
      canonicalPath: "/new-year-sale",
      robots: "index, follow",
      ogType: "website",
      ogImage: defaultImg,
      routeSchema: {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "CollectionPage",
            "@id": `${SITE_ORIGIN}/new-year-sale#webpage`,
            url: `${SITE_ORIGIN}/new-year-sale`,
            name: "New Year & Festive Sale — Titan Shilajit",
            isPartOf: { "@id": `${SITE_ORIGIN}/#website` },
            inLanguage: "en-IN",
          },
        ],
      },
    };
  }

  if (p.startsWith("/product/")) {
    const slug = decodeURIComponent(p.slice("/product/".length));
    const product = (products || MASTER_PRODUCTS).find((item) => item.slug === slug);
    if (!product) {
      return {
        title: "Product Not Found | Titan Shilajit",
        description: "The requested product could not be found on Titan Shilajit.",
        canonicalPath: p,
        robots: "noindex, nofollow",
        ogType: "website",
        ogImage: defaultImg,
        routeSchema: null,
      };
    }

    const productUrl = `${SITE_ORIGIN}/product/${product.slug}`;
    const rawDesc =
      product.shortDescription ||
      product.description ||
      `Buy ${product.name} online at Titan Shilajit with free Pan-India delivery.`;
    const description = rawDesc.length > 158 ? `${rawDesc.slice(0, 155).trim()}...` : rawDesc;
    const ogImage = toAbsoluteAssetUrl(product.image);
    const packs = Array.isArray(product.packs) && product.packs.length > 0 ? product.packs : [];
    const offers =
      packs.length > 0
        ? packs.map((pk) => ({
            "@type": "Offer",
            sku: `${product.slug}-${pk.id}`,
            name: `${product.name} — ${pk.name} (${pk.quantityText})`,
            priceCurrency: "INR",
            price: pk.price,
            availability:
              product.inStock !== false
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock",
            url: productUrl,
            itemCondition: "https://schema.org/NewCondition",
            seller: { "@id": `${SITE_ORIGIN}/#organization` },
          }))
        : [
            {
              "@type": "Offer",
              sku: product.slug,
              priceCurrency: "INR",
              price: product.price,
              availability:
                product.inStock !== false
                  ? "https://schema.org/InStock"
                  : "https://schema.org/OutOfStock",
              url: productUrl,
              itemCondition: "https://schema.org/NewCondition",
              seller: { "@id": `${SITE_ORIGIN}/#organization` },
            },
          ];

    const prices = offers.map((o) => Number(o.price)).filter((n) => Number.isFinite(n) && n > 0);
    return {
      title: `${product.name} — Price, Packs & Details | Titan Shilajit`,
      description,
      canonicalPath: `/product/${product.slug}`,
      robots: "index, follow, max-image-preview:large",
      ogType: "product",
      ogImage,
      routeSchema: {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Product",
            "@id": `${productUrl}#product`,
            name: product.name,
            sku: product.slug,
            description: product.shortDescription || product.description,
            image: [ogImage],
            url: productUrl,
            category: product.category === "resin" ? "Shilajit Resin" : "Shilajit Honey Sticks",
            brand: { "@type": "Brand", name: "Titan Shilajit" },
            offers:
              offers.length > 1
                ? {
                    "@type": "AggregateOffer",
                    priceCurrency: "INR",
                    lowPrice: Math.min(...prices),
                    highPrice: Math.max(...prices),
                    offerCount: offers.length,
                    availability:
                      product.inStock !== false
                        ? "https://schema.org/InStock"
                        : "https://schema.org/OutOfStock",
                    url: productUrl,
                    offers,
                  }
                : offers[0],
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_ORIGIN}/` },
              { "@type": "ListItem", position: 2, name: "Shop", item: `${SITE_ORIGIN}/shop` },
              { "@type": "ListItem", position: 3, name: product.name, item: productUrl },
            ],
          },
        ],
      },
    };
  }

  if (p === "/mens-wellness") {
    const title = "Men's Wellness, Testosterone & Fitness Library | Titan Shilajit";
    const description =
      "Evidence-based guides on men's wellness, testosterone research, pre-workout comparisons, caffeine-free routines, and Shilajit batch testing.";
    return {
      title,
      description,
      canonicalPath: "/mens-wellness",
      robots: "index, follow",
      ogType: "website",
      ogImage: defaultImg,
      routeSchema: {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "CollectionPage",
            "@id": `${SITE_ORIGIN}/mens-wellness#webpage`,
            url: `${SITE_ORIGIN}/mens-wellness`,
            name: title,
            description,
            isPartOf: { "@id": `${SITE_ORIGIN}/#website` },
            about: { "@id": `${SITE_ORIGIN}/#organization` },
            inLanguage: "en-IN",
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_ORIGIN}/` },
              { "@type": "ListItem", position: 2, name: "Men's Wellness", item: `${SITE_ORIGIN}/mens-wellness` },
            ],
          },
        ],
      },
    };
  }

  const editorialMap = {
    "/testosterone-hormonal-health": [
      "Testosterone & Hormonal Health Guide for Men | Titan Shilajit",
      "Understand what testosterone is, signs and causes of low testosterone, and evidence-backed sleep, nutrition, and exercise habits for men.",
      "Testosterone & Hormonal Health",
    ],
    "/shilajit-and-mens-wellness": [
      "Shilajit and Men's Wellness — Research & Lifestyle Guide | Titan",
      "Explore what research says about Shilajit, men's wellness, libido, and reproductive health — plus sleep, stress, nutrition, and when to see a doctor.",
      "Shilajit and Men's Wellness",
    ],
    "/shilajit-and-testosterone": [
      "Does Shilajit Increase Testosterone? Research Explained | Titan",
      "An honest, evidence-based breakdown of purified Shilajit testosterone research (Pandit et al., 2016), study design, limitations, and why results vary.",
      "Shilajit & Testosterone Research",
    ],
    "/shilajit-vs-pre-workout": [
      "Shilajit vs Pre-Workout Supplements — Honest Comparison | Titan",
      "Compare Shilajit and conventional pre-workout supplements by caffeine, ingredients, timing, sleep impact, and purpose before hitting the gym.",
      "Shilajit vs Pre-Workout",
    ],
    "/shilajit-vs-coffee": [
      "Shilajit vs Coffee — Can Shilajit Replace Coffee? | Titan Shilajit",
      "Compare Shilajit and coffee honestly: caffeine effects, afternoon sleep disruption (Drake et al., 2013), and whether Shilajit can replace coffee.",
      "Shilajit vs Coffee",
    ],
    "/pre-workout-without-caffeine": [
      "Pre-Workout Without Caffeine — Evening & Gym Routine Guide | Titan",
      "Build a reliable caffeine-free pre-workout routine using carbs, hydration, electrolytes, warm-ups, and non-stimulant options—especially for evening training.",
      "Pre-Workout Without Caffeine",
    ],
    "/workout-nutrition-and-recovery": [
      "Workout Nutrition & Recovery Guide for Men | Titan Shilajit",
      "Master gym recovery fundamentals: daily protein, pre/post-workout nutrition, hydration, sleep hygiene, and how supplements realistically fit in.",
      "Workout Nutrition & Recovery",
    ],
    "/shilajit-scientific-research": [
      "Shilajit Scientific Research, Clinical Trials & COAs | Titan",
      "Review peer-reviewed human studies on Shilajit (testosterone, fatigue, spermatogenesis) alongside study limitations and Titan batch Certificates of Analysis.",
      "Scientific Research & Evidence",
    ],
  };

  if (editorialMap[p]) {
    const [title, description, breadcrumb] = editorialMap[p];
    return {
      title,
      description,
      canonicalPath: p,
      robots: "index, follow, max-snippet:-1, max-image-preview:large",
      ogType: "article",
      ogImage: defaultImg,
      routeSchema: {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Article",
            "@id": `${SITE_ORIGIN}${p}#webpage`,
            url: `${SITE_ORIGIN}${p}`,
            name: title,
            headline: title,
            description,
            datePublished: "2026-12-25",
            dateModified: "2026-12-25",
            isPartOf: { "@id": `${SITE_ORIGIN}/#website` },
            publisher: { "@id": `${SITE_ORIGIN}/#organization` },
            author: { "@id": `${SITE_ORIGIN}/#organization` },
            inLanguage: "en-IN",
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_ORIGIN}/` },
              { "@type": "ListItem", position: 2, name: "Men's Wellness", item: `${SITE_ORIGIN}/mens-wellness` },
              { "@type": "ListItem", position: 3, name: breadcrumb, item: `${SITE_ORIGIN}${p}` },
            ],
          },
        ],
      },
    };
  }

  const staticMap = {
    "/why-titan": [
      "Why Titan Shilajit — Sourcing, Purification & Quality Standards",
      "Learn how Titan Shilajit sources Himalayan resin, follows Surya Tapi Triphala purification, and verifies quality standards.",
    ],
    "/shilajit-guide": [
      "Complete Shilajit Guide — Usage, Purity Tests & Storage | Titan",
      "Read our practical guide to what Shilajit is, how to dissolve resin properly, how to store it, and what buyers should check before purchasing.",
    ],
    "/wellness-assessment": [
      "Shilajit Wellness Assessment — Find Resin or Honey Sticks | Titan",
      "Answer a few quick questions to compare Titan Pure Himalayan Shilajit Resin and single-serve Honey Sticks for your daily routine.",
    ],
    "/about": [
      "About Titan Shilajit (SRT Wellbeing) — Our Story & Standards",
      "Discover the story behind Titan Shilajit (SRT Wellbeing), our sourcing philosophy, Delhi dispatch desk, and customer care commitments.",
    ],
    "/contact": [
      "Contact Titan Shilajit — Phone, WhatsApp & Support Desk",
      "Reach Titan Shilajit customer care by phone, WhatsApp, or email for product questions, pack sizing, lab report requests, or order support.",
    ],
    "/faq": [
      "Frequently Asked Questions — Usage, Testing & Orders | Titan Shilajit",
      "Get answers on consuming Shilajit resin and honey sticks, delivery timelines, Cash on Delivery, lab testing, and return policies.",
    ],
    "/faqs": [
      "Frequently Asked Questions — Usage, Testing & Orders | Titan Shilajit",
      "Get answers on consuming Shilajit resin and honey sticks, delivery timelines, Cash on Delivery, lab testing, and return policies.",
      "/faq",
    ],
    "/shipping-policy": [
      "Shipping & Delivery Policy | Titan Shilajit",
      "Complimentary Pan-India express delivery timelines, 24–48 hour dispatch details, and shipment tracking information from Titan Shilajit.",
    ],
    "/refund-policy": [
      "Cancellation & Returns Policy | Titan Shilajit",
      "Review our 6-hour order cancellation window and 24-hour post-delivery return policy for transit damage or broken seals.",
    ],
    "/privacy-policy": [
      "Privacy Policy | Titan Shilajit (SRT Wellbeing)",
      "Read how Titan Shilajit collects, uses, and protects customer contact and order information.",
    ],
    "/terms-and-conditions": [
      "Terms & Conditions | Titan Shilajit (SRT Wellbeing)",
      "Terms of sale, pricing, festive offer rules, cancellations, and responsible supplement use policies for srtwellbeing.com.",
    ],
    "/disclaimer": [
      "Health & Medical Disclaimer | Titan Shilajit",
      "Important wellness supplement notice and physician consultation guidance for Titan Shilajit products.",
    ],
  };

  if (staticMap[p]) {
    const [title, description, canonicalOverride] = staticMap[p];
    const canonicalPath = canonicalOverride || p;
    return {
      title,
      description,
      canonicalPath,
      robots: "index, follow",
      ogType: p === "/shilajit-guide" ? "article" : "website",
      ogImage: defaultImg,
      routeSchema: {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": p === "/shilajit-guide" ? "Article" : "WebPage",
            "@id": `${SITE_ORIGIN}${canonicalPath}#webpage`,
            url: `${SITE_ORIGIN}${canonicalPath}`,
            name: title,
            description,
            isPartOf: { "@id": `${SITE_ORIGIN}/#website` },
            about: { "@id": `${SITE_ORIGIN}/#organization` },
            inLanguage: "en-IN",
            ...(p === "/shilajit-guide"
              ? {
                  headline: title,
                  datePublished: "2026-09-01",
                  dateModified: "2026-12-25",
                  publisher: { "@id": `${SITE_ORIGIN}/#organization` },
                  author: { "@id": `${SITE_ORIGIN}/#organization` },
                }
              : {}),
          },
        ],
      },
    };
  }

  return {
    title: p.startsWith("/supreme-titanadmin")
      ? "Admin Desk | Titan Shilajit"
      : "Secure Checkout | Titan Shilajit",
    description: "Titan Shilajit order checkout and store portal.",
    canonicalPath: p,
    robots: "noindex, nofollow",
    ogType: "website",
    ogImage: defaultImg,
    routeSchema: null,
  };
}

export function injectRouteSeoIntoHtml(htmlTemplate, rawPath = "/", products = MASTER_PRODUCTS) {
  const meta = getServerRouteMeta(rawPath, products);
  const canonicalUrl = `${SITE_ORIGIN}${meta.canonicalPath}`;
  let out = String(htmlTemplate || "");

  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlAttr(meta.title)}</title>`);
  out = out.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtmlAttr(meta.description)}" />`
  );
  out = out.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${escapeHtmlAttr(meta.robots)}" />`
  );
  out = out.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`
  );
  out = out.replace(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="${escapeHtmlAttr(meta.ogType)}" />`
  );
  out = out.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />`
  );
  out = out.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtmlAttr(meta.title)}" />`
  );
  out = out.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtmlAttr(meta.description)}" />`
  );
  out = out.replace(
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${escapeHtmlAttr(meta.ogImage)}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image" content="${escapeHtmlAttr(meta.ogImage)}" />`
  );

  if (meta.routeSchema) {
    const schemaTag = `<script id="titan-route-schema" type="application/ld+json">${JSON.stringify(meta.routeSchema)}</script>`;
    out = out.replace("</head>", `  ${schemaTag}\n  </head>`);
  }

  return out;
}

export function buildMerchantFeedXml(products = MASTER_PRODUCTS) {
  const items = [];
  for (const product of products || []) {
    const packs = Array.isArray(product.packs) && product.packs.length > 0 ? product.packs : null;
    const availability = product.inStock !== false ? "in_stock" : "out_of_stock";
    const productLink = `${SITE_ORIGIN}/product/${product.slug}`;
    const desc = String(product.shortDescription || product.description || "").trim();

    if (packs) {
      for (const pk of packs) {
        const imgUrl = toAbsoluteAssetUrl(pk.image || product.image);
        items.push(`    <item>
      <g:id>${escapeXml(`${product.slug}-${pk.id}`)}</g:id>
      <g:item_group_id>${escapeXml(product.slug)}</g:item_group_id>
      <g:title>${escapeXml(`${product.name} — ${pk.name} (${pk.quantityText})`)}</g:title>
      <g:description>${escapeXml(desc)}</g:description>
      <g:link>${escapeXml(productLink)}</g:link>
      <g:image_link>${escapeXml(imgUrl)}</g:image_link>
      <g:availability>${availability}</g:availability>
      <g:price>${escapeXml(`${Number(pk.price).toFixed(2)} INR`)}</g:price>
      <g:brand>Titan Shilajit</g:brand>
      <g:condition>new</g:condition>
      <g:identifier_exists>no</g:identifier_exists>
      <g:google_product_category>Health &amp; Beauty &gt; Health Care &gt; Fitness &amp; Nutrition &gt; Vitamins &amp; Supplements</g:google_product_category>
      <g:product_type>${escapeXml(product.category === "resin" ? "Health & Wellness > Herbal Supplements > Shilajit Resin" : "Health & Wellness > Herbal Supplements > Shilajit Honey Sticks")}</g:product_type>
      <g:shipping>
        <g:country>IN</g:country>
        <g:service>Pan-India Express Delivery</g:service>
        <g:price>0.00 INR</g:price>
      </g:shipping>
      <g:custom_label_0>${escapeXml(product.category || "shilajit")}</g:custom_label_0>
      <g:custom_label_1>${escapeXml(pk.id || "pack")}</g:custom_label_1>
    </item>`);
      }
    } else {
      items.push(`    <item>
      <g:id>${escapeXml(product.slug)}</g:id>
      <g:title>${escapeXml(product.name)}</g:title>
      <g:description>${escapeXml(desc)}</g:description>
      <g:link>${escapeXml(productLink)}</g:link>
      <g:image_link>${escapeXml(toAbsoluteAssetUrl(product.image))}</g:image_link>
      <g:availability>${availability}</g:availability>
      <g:price>${escapeXml(`${Number(product.price).toFixed(2)} INR`)}</g:price>
      <g:brand>Titan Shilajit</g:brand>
      <g:condition>new</g:condition>
      <g:identifier_exists>no</g:identifier_exists>
    </item>`);
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Titan Shilajit — SRT Wellbeing Product Catalog</title>
    <link>${SITE_ORIGIN}/</link>
    <description>Official product feed for Titan Shilajit (srtwellbeing.com)</description>
${items.join("\n")}
  </channel>
</rss>`;
}

export function buildSitemapXml(products = MASTER_PRODUCTS) {
  const today = new Date().toISOString().slice(0, 10);
  const staticEntries = [
    { path: "/", changefreq: "daily", priority: "1.0" },
    { path: "/shop", changefreq: "daily", priority: "0.9" },
    { path: "/new-year-sale", changefreq: "daily", priority: "0.9" },
    { path: "/why-titan", changefreq: "weekly", priority: "0.8" },
    { path: "/shilajit-guide", changefreq: "weekly", priority: "0.8" },
    { path: "/mens-wellness", changefreq: "weekly", priority: "0.8" },
    { path: "/testosterone-hormonal-health", changefreq: "monthly", priority: "0.7" },
    { path: "/shilajit-and-mens-wellness", changefreq: "monthly", priority: "0.7" },
    { path: "/shilajit-and-testosterone", changefreq: "monthly", priority: "0.8" },
    { path: "/shilajit-vs-pre-workout", changefreq: "monthly", priority: "0.8" },
    { path: "/shilajit-vs-coffee", changefreq: "monthly", priority: "0.8" },
    { path: "/pre-workout-without-caffeine", changefreq: "monthly", priority: "0.7" },
    { path: "/workout-nutrition-and-recovery", changefreq: "monthly", priority: "0.7" },
    { path: "/shilajit-scientific-research", changefreq: "monthly", priority: "0.8" },
    { path: "/wellness-assessment", changefreq: "weekly", priority: "0.7" },
    { path: "/about", changefreq: "monthly", priority: "0.7" },
    { path: "/contact", changefreq: "monthly", priority: "0.7" },
    { path: "/faq", changefreq: "weekly", priority: "0.7" },
    { path: "/shipping-policy", changefreq: "monthly", priority: "0.4" },
    { path: "/refund-policy", changefreq: "monthly", priority: "0.4" },
    { path: "/privacy-policy", changefreq: "monthly", priority: "0.4" },
    { path: "/terms-and-conditions", changefreq: "monthly", priority: "0.4" },
    { path: "/disclaimer", changefreq: "monthly", priority: "0.4" },
  ];

  const seen = new Set();
  const urls = [];

  for (const entry of staticEntries) {
    seen.add(entry.path);
    urls.push(`  <url>
    <loc>${escapeXml(`${SITE_ORIGIN}${entry.path}`)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`);
  }

  for (const product of products || []) {
    const slug = String(product?.slug || "").trim();
    if (!slug) continue;
    const p = `/product/${slug}`;
    if (seen.has(p)) continue;
    seen.add(p);
    const updatedDate =
      product?.updatedAt && /^\d{4}-\d{2}-\d{2}/.test(String(product.updatedAt))
        ? String(product.updatedAt).slice(0, 10)
        : today;
    urls.push(`  <url>
    <loc>${escapeXml(`${SITE_ORIGIN}${p}`)}</loc>
    <lastmod>${updatedDate}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>`);
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`;
}

