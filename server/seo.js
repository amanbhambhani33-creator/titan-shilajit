import fs from "fs";
import path from "path";
import { MASTER_PRODUCTS, MASTER_STORE_SETTINGS } from "./masterData.js";
import { db, isDbConfigured, isDbInCooldown } from "./db.js";

export const SITE_ORIGIN = "https://srtwellbeing.com";
export const INSTAGRAM_OFFICIAL_URL = "https://www.instagram.com/srtwellbeing.official?gwpx=NGV3OWgxOHVybnJy";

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
      "Read-only Model Context Protocol server for Titan Pure Himalayan Shilajit Resin and Honey Sticks product catalog, pack pricing (INR), NABL purity info, and Pan-India Delhivery serviceability.",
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
          "Retrieve full pack pricing, Fulvic Acid content, ingredients, and NABL certification notes for a product slug.",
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
      `> NABL lab-certified Grade-A Pure Himalayan Shilajit Resin (70%+ Fulvic Acid, 84+ trace minerals) and single-serve Shilajit Honey Sticks harvested above 16,000 ft and purified via the 40-day Surya Tapi Triphala Shodhana method.\n\n` +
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
      `Limited-time New Year & Christmas festive offer on NABL-certified Pure Himalayan Shilajit Resin and Honey Sticks.\n\n` +
      `- [View Sale & Shop Collection](${SITE_ORIGIN}/new-year-sale)\n` +
      `- [All Products](${SITE_ORIGIN}/shop)\n`
    );
  }

  if (p === "/about") {
    return (
      `# About Titan Shilajit (SRT Wellbeing)\n\n` +
      `Titan Shilajit (operated by Shiv Ram Traders, Delhi, India - 110006) sources authentic Himalayan Shilajit above 16,000 ft in Ladakh & Kashmir, purified via classical 40-day Surya Tapi Triphala Shodhana and verified at NABL-accredited laboratories for 70%+ Fulvic Acid and zero heavy metals.\n\n` +
      `- Headquarters: Shiv Ram Traders, Delhi, India - 110006\n` +
      `- Customer Care: ${MASTER_STORE_SETTINGS.supportPhone}\n` +
      `- Email: ${MASTER_STORE_SETTINGS.supportEmail}\n`
    );
  }

  if (p === "/contact") {
    return (
      `# Contact Titan Shilajit\n\n` +
      `- **Customer Care & WhatsApp**: ${MASTER_STORE_SETTINGS.supportPhone} (https://wa.me/919958474229)\n` +
      `- **Email**: ${MASTER_STORE_SETTINGS.supportEmail}\n` +
      `- **Address**: Shiv Ram Traders, Delhi, India - 110006\n` +
      `- **Business Hours**: Monday – Saturday: 9:00 AM – 8:00 PM IST\n` +
      `- **Instagram**: ${INSTAGRAM_OFFICIAL_URL}\n`
    );
  }

  if (p === "/terms-and-conditions") {
    return (
      `# Terms & Conditions — Titan Shilajit (SRT Wellbeing)\n\n` +
      `Orders placed on srtwellbeing.com are fulfilled by Shiv Ram Traders (Delhi, India). Customers receive a 6-hour instant cancellation window after order placement and a 24-hour post-delivery return guarantee for transit damage or broken seals.\n`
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
