import "dotenv/config";
import { createServerApp, mountStaticFrontendAndStart } from "./server/app.js";

export { createServerApp, mountStaticFrontendAndStart };

// Start immediately when invoked directly as `node server.js`
if (
  typeof process !== "undefined" &&
  process.argv[1] &&
  (process.argv[1].endsWith("server.js") || process.argv[1].endsWith("/server"))
) {
  const app = createServerApp();
  mountStaticFrontendAndStart(app);
}

const defaultApp = createServerApp();
export default defaultApp;
