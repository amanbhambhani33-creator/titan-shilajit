import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { createServerApp, mountStaticFrontend } from "./server/app.js";

const app = createServerApp();

async function startDevOrProdServer() {
  const distIndex = path.join(process.cwd(), "dist", "index.html");
  const isDevServer =
    process.env.NODE_ENV !== "production" &&
    (!fs.existsSync(distIndex) || process.env.NODE_ENV === "development");

  if (isDevServer && !process.env.VERCEL) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    mountStaticFrontend(app);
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
