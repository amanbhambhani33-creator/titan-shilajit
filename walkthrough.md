# Security Summary

- **Files audited:** 10 files across the Node.js API, MariaDB pool, authentication middleware, storefront image proxy/caching routes, admin auth UI, and dependency manifest (`package.json`, `.env.example`, `server/db.js`, `server/app.js`, `server/middleware/auth.js`, `server/routes/store.js`, `server/routes/users.js`, `src/context/AuthContext.tsx`, `src/components/AdminLoginGate.tsx`, `src/components/AdminHostingerSection.tsx`).
- **Dependency audit status:** Resolved all package advisories (0 critical, 0 high, 0 moderate, 0 low across `npm audit`) by upgrading direct dependencies (`express@4.22.3`, `react-router-dom@7.18.7`, `vite@6.4.6`, `firebase@12.19.0`), removing duplicate `vite` from production `dependencies`, and pinning patched transitive versions (`@grpc/grpc-js`, `body-parser`, `proxy-addr`, `qs`, `follow-redirects`, `re2js`, `source-map-js`, `websocket-driver`, `ws`).
- **Key protections applied:** Added DNS-resolving and redirect-safe outbound fetch checks, restricted the image proxy to validated raster image formats with sandboxed response headers, preserved environment-based admin credential configuration (no hardcoded passwords in source), and eliminated `window.confirm` browser dialog calls.

## Issues Found & Resolved

| Area | Finding | Resolution | Status |
|---|---|---|---|
| Dependencies (`package.json`) | Advisories reported across Express sub-packages (`proxy-addr`, `body-parser`, `qs`), `react-router-dom`, `vite`, `follow-redirects`, `ws`, `source-map-js`, `re2js`, `websocket-driver`, and `@grpc/grpc-js` | Upgraded direct dependencies and pinned patched transitive overrides; verified `0` total advisories via `npm audit` | Resolved |
| Outbound Image Fetch (`server/middleware/auth.js`, `server/routes/store.js`) | `/api/cache-image-url` and `/api/proxy-image` followed HTTP redirects automatically and did not resolve DNS records against private/loopback IP ranges | Added `isPrivateOrLoopbackIp` (IPv4, IPv4-mapped IPv6, RFC1918, CGNAT, loopback, link-local, IPv6 ULA) and `fetchWithSsrfGuard` with DNS IP validation and manual per-hop redirect checks (max 3 hops) | Resolved |
| Same-Origin Image Proxy (`server/routes/store.js`) | `/api/proxy-image` could serve `image/svg+xml` or remote content types without strict byte verification and sandboxing headers | Enforced magic-byte raster verification (`SAFE_RASTER_MIMES`: JPEG, PNG, WebP, GIF, AVIF only), blocked SVG/HTML payloads (`HTTP 415`), and added `X-Content-Type-Options: nosniff` + `Content-Security-Policy: default-src 'none'; sandbox` | Resolved |
| Admin Credentials & DB Reachability (`server/db.js`, `server/routes/users.js`, `server/middleware/auth.js`, `.env.example`, `src/components/AdminLoginGate.tsx`) | `isDbConfigured()` failed when `DB_HOST` used its default `127.0.0.1`, `/api/users/login` and `/bootstrap-admin` did not ensure schema readiness, and root admin email defaulted to an older placeholder | Set `ROOT_ADMIN_EMAIL` default to `amanbhambhani33@gmail.com` configurable via `ADMIN_EMAIL`, kept `ADMIN_BOOTSTRAP_PASSWORD` environment-only, called `ensureDatabaseSchema()` on auth routes, and exposed non-secret `errorCode` / `missingVars` diagnostics | Resolved |
| Admin Confirmation UI (`src/components/AdminHostingerSection.tsx`) | `window.confirm` was used prior to read-only Firestore import inside embedded environments | Replaced `window.confirm` with an inline two-step Confirm / Cancel UI toggle | Resolved |

### Safeguards Verified

| Safeguard | Mechanism & Verification |
|---|---|
| Parameterized Database Queries | All MariaDB reads and mutations use prepared `?` placeholders in `mysql2/promise` with transactional order creation (`withTransaction`) and server-side price/discount/stock calculation |
| Admin Authentication & Session Handling | Passwords hashed with per-user random salts via `crypto.scryptSync` (`verifyPassword` uses `crypto.timingSafeEqual`); admin sessions stored hashed in `admin_sessions` with `HttpOnly`, `SameSite`, `Secure`/`Partitioned` cookies and CSRF origin checks |
| Secret & Credential Isolation | Database passwords, `API_KEY`, `RAZORPAY_KEY_SECRET`, `ADMIN_BOOTSTRAP_PASSWORD`, and `SESSION_SECRET` remain server-side environment variables only; diagnostic endpoints expose only variable names (`missingVars`) and error codes (`errorCode`) |
| Path Confinement for Uploads | `resolveSafeUploadPath` canonicalizes paths with `path.resolve` and verifies prefix containment within `public/uploads` before writing image buffers |
| Origin-Restricted CORS & Rate Limiting | `buildCorsMiddleware` enforces configured production origins / same-host checks; auth, checkout, coupon validation, return submission, and image proxy routes enforce sliding-window rate limits |

## PoC Verification

1. **Blocked Internal Loopback / Metadata Addresses on `/api/proxy-image`:**
   - Sent `GET /api/proxy-image?url=http://127.0.0.1:3306/` and `GET /api/proxy-image?url=http://169.254.169.254/latest/meta-data/` against the running server on port `3000`.
   - Verified both requests were rejected immediately before opening an outbound connection, returning `HTTP 400` without leaking response data.

2. **Raster-Only Verification & Header Hardening on `/api/proxy-image`:**
   - Inspected `server/routes/store.js` `/proxy-image` handler: remote buffers pass through `detectImageMetadata(buf)` and are mapped exclusively against `SAFE_RASTER_MIMES` (JPEG, PNG, WebP, GIF, AVIF). Non-raster payloads (including `<svg>` / HTML) are rejected with `HTTP 415`, and valid raster responses include `X-Content-Type-Options: nosniff` and `Content-Security-Policy: default-src 'none'; sandbox`.

3. **Unauthenticated Admin Route Access Control:**
   - Sent unauthenticated `GET /api/orders` against the running server.
   - Verified `requireAdmin()` blocked access cleanly with `HTTP 401` (`{"success":false,"error":"Admin authentication required."}`).

4. **Non-Secret MariaDB Diagnostic Behavior:**
   - Verified `GET /api/health` (`HTTP 503` when DB unreachable) and `GET /api/users/me` (`HTTP 200`) report `rootAdminEmail: "amanbhambhani33@gmail.com"`, `missingVars: []`, and `errorCode: "ECONNREFUSED"` without exposing any credentials, secrets, or stack traces.
