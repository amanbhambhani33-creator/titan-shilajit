import "dotenv/config";
import { createServerApp, mountStaticFrontend, mountStaticFrontendAndStart } from "./server/app.js";

export { createServerApp, mountStaticFrontend, mountStaticFrontendAndStart };

const app = createServerApp();

if (!process.env.VERCEL) {
  // Always serve the built React SPA and bind to Hostinger's PORT regardless of process runner
  // (works under `node server.js`, PM2 ProcessContainerFork, and Hostinger hPanel `lsnode`).
  if (!globalThis.__titanHostingerStarted) {
    globalThis.__titanHostingerStarted = true;
    mountStaticFrontendAndStart(app);
  }
}

export default app;
