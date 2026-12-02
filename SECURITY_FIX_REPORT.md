# Security Audit & Hardening Report — Titan Shilajit (`srtwellbeing.com`)

**Audit Date:** 2026-12-02  
**Audit Scope:** Node.js Express API (`server.js`, `server/*`), serverless route wrappers (`api/*`), frontend build & metadata (`index.html`, `public/*`), and npm dependency tree (`package.json`, `package-lock.json`).

> **Important Security Notice:** Software security is an ongoing operational discipline, not a one-time guarantee. New vulnerabilities are disclosed continuously in upstream packages and runtimes; therefore, **no application has "lifetime security"**, and regular monthly maintenance is required.

---

## 1. Dependency & Vulnerability Audit Summary

1. **Before Hardening (Baseline Lockfile & Packages):**
   - Earlier `package-lock.json` and unpatched dependencies flagged advisories across `express` sub-packages (`proxy-addr`, `body-parser`, `qs`), `react-router-dom` / `react-router`, `vite`, `follow-redirects`, `ws`, `source-map-js`, `re2js`, `websocket-driver`, and `@grpc/grpc-js`.
   - `helmet` was not yet installed and `package.json` lacked `test`, `security:audit`, and `security:outdated` scripts.
2. **Fixes Applied Without Destructive Major Breaks (`npm audit fix --force` avoided):**
   - Upgraded direct dependencies cleanly: `express@4.22.3`, `react-router-dom@7.18.7`, `vite@6.4.6` (dev-only), `firebase@12.19.0`, and installed `helmet@^8.3.0`.
   - Added semver-safe `overrides` in `package.json` (`@grpc/grpc-js@^1.13.7`, `body-parser@^1.20.9`, `proxy-addr@^2.0.8`, `qs@^6.17.1`, `follow-redirects@^1.16.3`, `re2js@^2.10.0`, `source-map-js@^1.3.0`, `websocket-driver@^0.8.3`, `ws@^8.23.1`).
   - Regenerated `package-lock.json` cleanly via npm.
   - Added `start` (`node server.js`), `test`, `security:audit`, and `security:outdated` scripts to `package.json`.
3. **Post-Fix Verification Results:**
   - `npm audit --audit-level=moderate`: **0 vulnerabilities** (`0 info, 0 low, 0 moderate, 0 high, 0 critical`).
   - `npm test` (`node --test server/tests/security.test.js`): **8 / 8 tests passed**.
   - `npm run build` & `tsc --noEmit`: **Succeeded with 0 errors**.

---

## 2. Application Security Controls Verified & Added

| Security Control | Implementation Details | Files |
|---|---|---|
| **Security Headers & CSP (`helmet`)** | Enabled `helmet` with strict Content Security Policy (allowing Razorpay, Google Analytics, Meta Pixel, Google Fonts, Google Workspace, and AI Studio frame ancestors), disabled `X-Powered-By`, enforced `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff`, and production `HSTS`. | `server/app.js` |
| **Strict CORS Allowlist** | Restricted CORS to configured `ALLOWED_ORIGINS`, `APP_URL`, `https://srtwellbeing.com`, `https://www.srtwellbeing.com`, and matching host; blocks unauthorized cross-origin `OPTIONS` and `/api/*` requests with `403`. Removed wildcard `*` headers from `/api/*.ts` wrappers. | `server/middleware/auth.js`, `api/index.ts`, `api/create-order.ts`, `api/verify-payment.ts`, `api/orders/confirm.ts` |
| **`.env`, Dotfile & Source Protection** | Early middleware blocks `/.env*`, `/.git*`, `/package*.json`, `/bun.lock`, `/server/*`, `/database/*`, `/src/*`, and internal config files with `404`. Static file mounts also enforce `dotfiles: "deny"`. | `server/middleware/auth.js`, `server/app.js` |
| **Rate Limiting** | Added global baseline limiter (`200 req/min/IP` on `/api`) alongside strict route limiters on login (`20/15m`), bootstrap (`10/15m`), checkout/orders (`20/min`), coupon validation (`30/min`), return requests (`15/10m`), and image proxy (`120/min`). | `server/app.js`, `server/routes/*.js` |
| **Scoped Request Payload Limits** | Tightened global JSON and URL-encoded body limits to `256kb` (mitigating large-body DoS), permitting `15mb` strictly on `/api/upload-image` and `2mb` strictly on admin CMS save routes. | `server/app.js` |
| **Secure Session Cookies & Auth** | Salted `crypto.scryptSync` password hashing + `timingSafeEqualStr` comparison; HMAC-SHA256 signed session tokens stored as `HttpOnly`, `Secure`, `SameSite`, `Partitioned` cookies with CSRF origin checks. Admin credentials loaded strictly from environment variables (`ADMIN_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD`). | `server/middleware/auth.js`, `server/routes/users.js`, `.env.example` |
| **SSRF & Unsafe Upload Prevention** | `fetchWithSsrfGuard` validates protocol (`http`/`https`), resolves DNS records to block loopback (`127.0.0.1`, `::1`), RFC1918, CGNAT, link-local metadata (`169.254.169.254`), and IPv6 ULA ranges across up to 3 manual redirects. Image uploads/proxy restrict payloads strictly to magic-byte verified raster formats (JPEG, PNG, WebP, GIF, AVIF), block SVG/HTML XSS, confine paths via `resolveSafeUploadPath`, and return `nosniff` + sandbox headers. | `server/middleware/auth.js`, `server/routes/store.js`, `server/app.js` |
| **SQL Injection & Input Validation** | Parameterized `mysql2/promise` prepared `?` queries throughout; transactional order creation (`withTransaction`); server-side price, coupon, prepaid discount, and stock enforcement; strict email, 10-digit phone, 6-digit PIN, item count, coupon range, and enum status validation. | `server/db.js`, `server/routes/orders.js`, `server/routes/users.js`, `server/routes/store.js`, `server/routes/products.js` |
| **Centralized Error Handling & Logging** | Structured JSON request logs in production omitting secrets/cookies/auth headers/bodies; centralized error middleware returns clean `400`/`413`/`403`/`500` JSON without stack traces in production. | `server/app.js`, `server/middleware/auth.js` |

---

## 3. SEO, GEO & AEO Enhancements

- **`index.html`:** Updated title, meta description, high-intent wellness/gym/protein/comparison keywords, OpenGraph & Twitter Cards, and Schema.org `@graph` JSON-LD (`Organization`/`OnlineStore`, `WebSite` `SearchAction`, `Product` aggregate offers, `HowTo`, and `FAQPage`).
- **`src/data/content.ts`:** Added matching visible buyer AEO FAQs for gym/protein stacking, men's endurance/vitality, and transparent product comparisons.
- **`public/robots.txt`, `public/sitemap.xml`, `public/llms.txt`:** Added search crawl rules (excluding admin & checkout endpoints), full product/page XML sitemap, and structured GEO/AEO product & usage reference for generative answer engines.

---

## 4. Changed & Added Files

- **Security & Server:** `package.json`, `package-lock.json`, `server/app.js`, `server/middleware/auth.js`, `server/db.js`, `server/routes/users.js`, `server/routes/orders.js`, `server/routes/store.js`, `api/index.ts`, `api/create-order.ts`, `api/verify-payment.ts`, `api/orders/confirm.ts`, `server/tests/security.test.js`
- **Admin UI & Auth:** `src/context/AuthContext.tsx`, `src/components/AdminLoginGate.tsx`, `src/components/AdminHostingerSection.tsx`
- **SEO / GEO / AEO & Documentation:** `index.html`, `src/data/content.ts`, `public/robots.txt`, `public/sitemap.xml`, `public/llms.txt`, `SECURITY_FIX_REPORT.md`, `walkthrough.md`

---

## 5. Exact Hostinger Deployment & Verification Commands

Run these steps on your deployment server / local release branch:

```bash
cp package.json package.json.backup
cp package-lock.json package-lock.json.backup

npm ci
npm audit --audit-level=moderate
npm outdated
npm dedupe
npm test
npm run build
npm audit --audit-level=moderate
npm start
```

Set these required secrets in **Hostinger hPanel -> Node.js -> Environment Variables** (never commit `.env`):
- `NODE_ENV=production`
- `APP_URL=https://srtwellbeing.com`
- `ALLOWED_ORIGINS=https://srtwellbeing.com,https://www.srtwellbeing.com`
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`
- `ADMIN_EMAIL=amanbhambhani33@gmail.com`
- `ADMIN_BOOTSTRAP_PASSWORD` (your chosen admin login password)
- `SESSION_SECRET` (64+ char random hex string)
- `API_KEY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `DELHIVERY_API_TOKEN`

---

## 6. Monthly Security Update Process

Perform the following checklist on the 1st week of every month:

1. **Backup manifests:** `cp package.json package.json.backup && cp package-lock.json package-lock.json.backup`.
2. **Audit dependencies:** Run `npm run security:audit` (`npm audit --audit-level=moderate`) and `npm run security:outdated` (`npm outdated`).
3. **Apply safe patches:** Run `npm audit fix` and update minor/patch packages; review changelogs before any major-version upgrade (only use `--force` in a feature branch after full regression testing).
4. **Re-verify:** Run `npm dedupe && npm test && npm run lint && npm run build`.
5. **Rotate secrets quarterly / on staff change:** Rotate `SESSION_SECRET`, `API_KEY`, `ADMIN_BOOTSTRAP_PASSWORD`, database passwords, and shipping/payment API tokens if any team member leaves or credentials are exposed.
6. **Review server logs & access:** Inspect Hostinger Node.js logs for unusual `401`/`403`/`429` spikes and revoke unused accounts inside `/supreme-titanadmin`.
