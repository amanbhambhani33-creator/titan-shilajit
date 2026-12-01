import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { createServerApp } from "./server/app.js";

const app = createServerApp();

async function startDevOrProdServer() {
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd && !process.env.VERCEL) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  const rawPort = process.env.PORT;
  const port = rawPort && !Number.isNaN(Number(rawPort)) ? Number(rawPort) : 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`Titan Shilajit server running at http://0.0.0.0:${port}`);
  });
}

if (!process.env.VERCEL) {
  startDevOrProdServer();
}

export default app;
