import "dotenv/config";
import express from "express";
import compression from "compression";
import helmet from "helmet";
import fs from "fs";
import path from "path";
import { pingDb } from "./db.js";
import {
  buildCorsMiddleware,
  blockSensitivePathsMiddleware,
  buildProductionLoggerMiddleware,
  rateLimit,
} from "./middleware/auth.js";
import productsRouter from "./routes/products.js";
import ordersRouter from "./routes/orders.js";
import usersRouter from "./routes/users.js";
import storeRouter, { serveUploadedMediaFallback } from "./routes/store.js";
import pushRouter from "./routes/push.js";
import {
  LINK_HEADER_VALUE,
  isKnownFrontendRoute,
  prefersMarkdown,
  isViteInternalPath,
  getMcpServerCard,
  handleMcpRequest,
  buildMarkdownForPath,
  build404Html,
  readPublicTextFile,
  normalizePathname,
  injectRouteSeoIntoHtml,
  buildMerchantFeedXml,
  buildSitemapXml,
} from "./seo.js";
import { getRuntimeProducts } from "./runtimeStore.js";

export function createServerApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  // Block dotfiles (.env, .git), server source, and package manifests immediately
  app.use(blockSensitivePathsMiddleware);

  // Structured production request logger (omits auth headers, cookies, and request bodies)
  app.use(buildProductionLoggerMiddleware());

  // Gzip compression for API JSON, JS, CSS, and HTML responses (>1KB) to speed up mobile networks
  app.use(compression({ threshold: 1024 }));

  const isProd = process.env.NODE_ENV === "production";

  // Security headers via Helmet (compatible with Razorpay, GA4, Meta Pixel, Google Workspace, & AI Studio iframe)
  app.use(
    helmet({
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
      crossOriginResourcePolicy: { policy: "cross-origin" },
      xFrameOptions: false,
      referrerPolicy: { policy: "strict-origin-when-cross-origin" },
      hsts: isProd ? { maxAge: 15552000, includeSubDomains: true } : false,
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          baseUri: ["'self'"],
          objectSrc: ["'none'"],
          scriptSrc: [
            "'self'",
            "'unsafe-inline'",
            "https://checkout.razorpay.com",
            "https://www.googletagmanager.com",
            "https://connect.facebook.net",
            "https://apis.google.com",
            "https://accounts.google.com",
          ],
          styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          fontSrc: ["'self'", "data:", "https://fonts.gstatic.com"],
          imgSrc: ["'self'", "data:", "blob:", "https:"],
          connectSrc: [
            "'self'",
            ...(isProd ? [] : ["ws:", "wss:"]),
            "https://api.razorpay.com",
            "https://lumberjack.razorpay.com",
            "https://www.googletagmanager.com",
            "https://analytics.google.com",
            "https://www.google-analytics.com",
            "https://region1.google-analytics.com",
            "https://www.facebook.com",
            "https://sheets.googleapis.com",
            "https://www.googleapis.com",
            "https://oauth2.googleapis.com",
            "https://identitytoolkit.googleapis.com",
            "https://securetoken.googleapis.com",
            "https://firestore.googleapis.com",
            "https://*.firebaseapp.com",
            "https://dns.google",
          ],
          frameSrc: [
            "'self'",
            "https://api.razorpay.com",
            "https://checkout.razorpay.com",
            "https://www.googletagmanager.com",
            "https://accounts.google.com",
            "https://docs.google.com",
            "https://drive.google.com",
            "https://*.firebaseapp.com",
          ],
          frameAncestors: [
            "'self'",
            "https://aistudio.google.com",
            "https://*.google.com",
            "https://*.googleusercontent.com",
            "https://*.run.app",
          ],
          formAction: ["'self'", "https://api.razorpay.com"],
          upgradeInsecureRequests: isProd ? [] : null,
        },
      },
    })
  );

  // Restricted CORS allowlist + preflight handling
  app.use(buildCorsMiddleware());

  // Global API rate limit: generous headroom for legitimate traffic while protecting mutations & auth endpoints
  const globalApiLimiter = rateLimit({ windowMs: 60_000, max: 1200, keyPrefix: "global_api" });
  const PUBLIC_CACHEABLE_API_GETS = new Set([
    "/health",
    "/store-content",
    "/store-settings",
    "/products",
    "/sale",
    "/lab-reports",
    "/push/latest",
  ]);
  app.use("/api", (req, res, next) => {
    if (req.method === "GET" && PUBLIC_CACHEABLE_API_GETS.has(req.path)) {
      return next();
    }
    return globalApiLimiter(req, res, next);
  });

  // Route-scoped body size limits: large limit ONLY for image/lab-report upload & CMS sync, strict 256kb default elsewhere
  app.use("/api/upload-image", express.json({ limit: "25mb" }));
  app.use("/api/lab-reports/upload", express.json({ limit: "25mb" }));
  app.use("/api/store-content/save", express.json({ limit: "5mb" }));
  app.use("/api/store-content/products", express.json({ limit: "5mb" }));
  app.use("/api/sale/save", express.json({ limit: "5mb" }));
  app.use(express.json({ limit: "256kb" }));
  app.use(express.urlencoded({ extended: false, limit: "256kb" }));

  // Serve Hostinger local product image storage with strict nosniff, CORP cross-origin, and dotfile deny
  const uploadsDir = path.resolve(
    process.cwd(),
    process.env.UPLOADS_DIR || "public/uploads"
  );
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  const staticUploadOpts = {
    maxAge: "1h",
    dotfiles: "deny",
    index: false,
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    },
  };
  const uploadRoots = Array.from(
    new Set([
      uploadsDir,
      path.resolve(process.cwd(), "public/uploads"),
      path.resolve(process.cwd(), "dist/uploads"),
      path.resolve(process.cwd(), "uploads"),
    ])
  );
  for (const dir of uploadRoots) {
    if (fs.existsSync(dir)) {
      app.use("/uploads", express.static(dir, staticUploadOpts));
    }
  }
  // Hydrate missing /uploads files from Hostinger MariaDB uploaded_media before 404 (never fall through to SPA HTML)
  app.use("/uploads", serveUploadedMediaFallback);

  // Also ensure /assets (logos, hero_resin_stone.png, static illustrations) always resolve cleanly
  const publicAssetsDir = path.resolve(process.cwd(), "public/assets");
  const distAssetsDir = path.resolve(process.cwd(), "dist/assets");
  for (const assetDir of [distAssetsDir, publicAssetsDir]) {
    if (fs.existsSync(assetDir)) {
      app.use("/assets", express.static(assetDir, staticUploadOpts));
    }
  }

  // Health endpoint — strictly checks Hostinger MariaDB connectivity without exposing credentials
  app.get("/api/health", async (_req, res) => {
    const dbStatus = await pingDb();
    const distExists = fs.existsSync(path.join(process.cwd(), "dist", "index.html"));
    const payload = {
      ok: dbStatus.ok,
      service: "titan-shilajit-api",
      runtime: "hostinger-nodejs",
      database: dbStatus.ok
        ? "connected"
        : dbStatus.configured
        ? "unreachable"
        : "not_configured",
      errorCode: dbStatus.ok ? null : dbStatus.errorCode || null,
      missingVars: dbStatus.ok ? [] : dbStatus.missingVars || [],
      schemaReady: Boolean(dbStatus.schemaReady),
      frontendBuilt: distExists,
      timestamp: new Date().toISOString(),
    };
    return res.status(dbStatus.ok ? 200 : 503).json(payload);
  });

  // Core REST & Agentic MCP endpoints
  app.all("/api/mcp", handleMcpRequest);
  app.use("/api/products", productsRouter);
  app.use("/api/orders", ordersRouter);
  app.use("/api/users", usersRouter);
  app.use("/api/push", pushRouter);
  app.use("/api", storeRouter);

  // Explicit 404 for unknown /api routes
  app.use("/api/*", (_req, res) => {
    return res.status(404).json({ success: false, error: "API endpoint not found." });
  });

  // Machine-readable Discovery, SEO & Agentic Web endpoints
  app.get("/.well-known/mcp/server-card.json", (req, res) => {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=300");
    res.setHeader("Link", LINK_HEADER_VALUE);
    return res.status(200).json(getMcpServerCard(req));
  });

  app.get("/robots.txt", (_req, res) => {
    const content =
      readPublicTextFile("robots.txt") ||
      "User-agent: *\nAllow: /\nContent-Signal: search=yes, ai-train=no\nSitemap: https://srtwellbeing.com/sitemap.xml\n";
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Link", LINK_HEADER_VALUE);
    return res.status(200).send(content);
  });

  app.get("/sitemap.xml", (_req, res) => {
    const xml = buildSitemapXml(getRuntimeProducts());
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=1800");
    res.setHeader("Link", LINK_HEADER_VALUE);
    return res.status(200).send(xml);
  });

  app.get("/faqs", (_req, res) => {
    return res.redirect(301, "/faq");
  });

  app.get("/llms.txt", (_req, res) => {
    const content = readPublicTextFile("llms.txt");
    if (!content) return res.status(404).end();
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Link", LINK_HEADER_VALUE);
    return res.status(200).send(content);
  });

  app.get("/index.md", (_req, res) => {
    const md = buildMarkdownForPath("/");
    res.setHeader("Content-Type", "text/markdown; charset=utf-8");
    res.setHeader("Vary", "Accept");
    res.setHeader("Link", LINK_HEADER_VALUE);
    return res.status(200).send(md);
  });

  app.get("/merchant-feed.xml", (_req, res) => {
    const xml = buildMerchantFeedXml(getRuntimeProducts());
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=1800");
    return res.status(200).send(xml);
  });

  // Serve favicon.ico and meta.json cleanly across dev and production
  app.get("/favicon.ico", (_req, res, next) => {
    for (const candidate of [
      path.resolve(process.cwd(), "dist/favicon.ico"),
      path.resolve(process.cwd(), "public/favicon.ico"),
    ]) {
      if (fs.existsSync(candidate)) {
        res.setHeader("Content-Type", "image/x-icon");
        res.setHeader("Cache-Control", "public, max-age=604800");
        return res.sendFile(candidate);
      }
    }
    return next();
  });

  app.get("/meta.json", (_req, res, next) => {
    for (const candidate of [
      path.resolve(process.cwd(), "dist/meta.json"),
      path.resolve(process.cwd(), "public/meta.json"),
    ]) {
      if (fs.existsSync(candidate)) {
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Cache-Control", "public, max-age=3600");
        return res.sendFile(candidate);
      }
    }
    return next();
  });

  // Redirect legacy short path /a cleanly to homepage (prevents 404 spikes in access logs)
  app.get("/a", (_req, res) => {
    return res.redirect(301, "/");
  });

  // Enforce RFC 8288 Link header, Accept: text/markdown negotiation, and real HTTP 404 on unknown routes
  app.use(async (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    const pathname = normalizePathname(req.path);
    if (pathname.startsWith("/api") || isViteInternalPath(pathname)) {
      return next();
    }

    // Pass through genuine existing files in public/ or dist/ (e.g. favicon, icons)
    const rel = pathname.replace(/^\/+/, "");
    if (rel) {
      const pubCandidate = path.resolve(process.cwd(), "public", rel);
      const distCandidate = path.resolve(process.cwd(), "dist", rel);
      if (
        (fs.existsSync(pubCandidate) && fs.statSync(pubCandidate).isFile()) ||
        (fs.existsSync(distCandidate) && fs.statSync(distCandidate).isFile())
      ) {
        return next();
      }
    }

    res.setHeader("Link", LINK_HEADER_VALUE);
    res.setHeader("Vary", "Accept");

    const known = await isKnownFrontendRoute(pathname);
    if (!known) {
      res.setHeader("Cache-Control", "no-store");
      if (prefersMarkdown(req)) {
        res.setHeader("Content-Type", "text/markdown; charset=utf-8");
        return res.status(404).send(`# 404 — Page Not Found\n\nThe requested path \`${pathname}\` was not found on Titan Shilajit.\n`);
      }
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.status(404).send(build404Html(pathname));
    }

    if (prefersMarkdown(req)) {
      const md = buildMarkdownForPath(pathname);
      if (!md) {
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("Content-Type", "text/markdown; charset=utf-8");
        return res.status(404).send(`# 404 — Page Not Found\n`);
      }
      res.setHeader("Content-Type", "text/markdown; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache");
      return res.status(200).send(md);
    }

    return next();
  });

  // Centralized error handler (handles JSON syntax errors, 413 payload limits, and internal errors without stack leaks)
  app.use((err, _req, res, _next) => {
    if (err?.type === "entity.too.large" || err?.status === 413) {
      return res.status(413).json({
        success: false,
        error: "Request payload exceeds maximum allowed size.",
      });
    }
    if (err?.type === "entity.parse.failed" || (err instanceof SyntaxError && err?.status === 400)) {
      return res.status(400).json({
        success: false,
        error: "Malformed JSON request body.",
      });
    }
    const status = err?.status || err?.statusCode || 500;
    console.error("[Server Error]:", status, err?.message || "Unexpected error");
    return res.status(status).json({
      success: false,
      error:
        process.env.NODE_ENV === "production" || status >= 500
          ? "Internal server error."
          : err?.message || "Request failed.",
    });
  });

  return app;
}

export function mountStaticFrontend(app) {
  if (app.locals.__staticFrontendMounted) return;
  app.locals.__staticFrontendMounted = true;

  const distPath = path.join(process.cwd(), "dist");
  const distAssetsPath = path.join(distPath, "assets");
  const publicAssetsPath = path.resolve(process.cwd(), "public/assets");
  const distIndex = path.join(distPath, "index.html");
  if (fs.existsSync(distIndex)) {
    if (fs.existsSync(distAssetsPath)) {
      app.use(
        "/assets",
        express.static(distAssetsPath, {
          maxAge: "365d",
          immutable: true,
          dotfiles: "deny",
          setHeaders: (res) => {
            res.setHeader("X-Content-Type-Options", "nosniff");
            res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
          },
        })
      );
    }
    if (fs.existsSync(publicAssetsPath)) {
      app.use(
        "/assets",
        express.static(publicAssetsPath, {
          maxAge: "7d",
          dotfiles: "deny",
          setHeaders: (res) => {
            res.setHeader("X-Content-Type-Options", "nosniff");
            res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
          },
        })
      );
    }
    app.use(
      express.static(distPath, {
        maxAge: "1h",
        dotfiles: "deny",
        setHeaders: (res, filePath) => {
          if (filePath.endsWith(".html")) {
            res.setHeader("Cache-Control", "no-cache");
          }
        },
      })
    );
    // Return crisp 404 for missing asset files instead of SPA index.html
    app.use("/assets", (_req, res) => res.status(404).end());
    app.get("*", async (req, res) => {
      const pathname = normalizePathname(req.path);
      const known = await isKnownFrontendRoute(pathname);
      res.setHeader("Link", LINK_HEADER_VALUE);
      res.setHeader("Vary", "Accept");
      if (!known) {
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        return res.status(404).send(build404Html(pathname));
      }
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      try {
        const rawHtml = fs.readFileSync(distIndex, "utf8");
        const seoHtml = injectRouteSeoIntoHtml(rawHtml, pathname, getRuntimeProducts());
        return res.status(200).send(seoHtml);
      } catch {
        return res.sendFile(distIndex);
      }
    });
  } else {
    app.get("*", (_req, res) => {
      res.status(503).send(
        "Titan Shilajit frontend build not found (dist/index.html). Run 'npm run build' on Hostinger and restart the Node.js application."
      );
    });
  }
}

export async function mountStaticFrontendAndStart(app) {
  mountStaticFrontend(app);
  const rawPort = process.env.PORT;
  const port = rawPort && !Number.isNaN(Number(rawPort)) ? Number(rawPort) : 3000;
  return new Promise((resolve) => {
    const server = app.listen(port, "0.0.0.0", () => {
      console.log(`Titan Shilajit Hostinger API running on port ${port}`);
      resolve(server);
    });
  });
}
