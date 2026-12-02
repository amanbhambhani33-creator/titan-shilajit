import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { pingDb } from "./db.js";
import { buildCorsMiddleware } from "./middleware/auth.js";
import productsRouter from "./routes/products.js";
import ordersRouter from "./routes/orders.js";
import usersRouter from "./routes/users.js";
import storeRouter from "./routes/store.js";

export function createServerApp() {
  const app = express();
  app.set("trust proxy", 1);

  // Restricted CORS allowlist + preflight handling
  app.use(buildCorsMiddleware());
  app.use(express.json({ limit: "15mb" }));
  app.use(express.urlencoded({ extended: true, limit: "15mb" }));

  // Serve Hostinger local product image storage
  const uploadsDir = path.resolve(
    process.cwd(),
    process.env.UPLOADS_DIR || "public/uploads"
  );
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  app.use("/uploads", express.static(uploadsDir, { maxAge: "7d" }));
  const fallbackUploadsDir = path.resolve(process.cwd(), "uploads");
  if (fallbackUploadsDir !== uploadsDir && fs.existsSync(fallbackUploadsDir)) {
    app.use("/uploads", express.static(fallbackUploadsDir, { maxAge: "7d" }));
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

  // Core REST endpoints
  app.use("/api/products", productsRouter);
  app.use("/api/orders", ordersRouter);
  app.use("/api/users", usersRouter);
  app.use("/api", storeRouter);

  // Explicit 404 for unknown /api routes
  app.use("/api/*", (_req, res) => {
    return res.status(404).json({ success: false, error: "API endpoint not found." });
  });

  // Global error handler (no stack traces or secrets leaked in production)
  app.use((err, _req, res, _next) => {
    console.error("[Server Error]:", err?.message || err);
    return res.status(err?.status || 500).json({
      success: false,
      error:
        process.env.NODE_ENV === "production"
          ? "Internal server error."
          : err?.message || "Internal server error.",
    });
  });

  return app;
}

export function mountStaticFrontend(app) {
  if (app.locals.__staticFrontendMounted) return;
  app.locals.__staticFrontendMounted = true;

  const distPath = path.join(process.cwd(), "dist");
  const distIndex = path.join(distPath, "index.html");
  if (fs.existsSync(distIndex)) {
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(distIndex);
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
