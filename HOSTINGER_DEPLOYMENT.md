# Hostinger Production Deployment Guide for Titan Shilajit Store

This guide covers deploying **Titan Shilajit** to **Hostinger** with **Node.js + Express** (`server.js`), **Hostinger MariaDB / MySQL** (`database/schema.sql`), **Hostinger Local Image Storage** (`public/uploads/products/`), **Razorpay**, and **Delhivery One**.

Firebase is used strictly as a **read-only migration source** (`server/migrate-firestore.js`) and never for live product, order, inventory, or customer reads/writes. Existing Firebase data is left untouched.

---

## 1. Hosting Plan Compatibility

- **Standard Shared Web Hosting (PHP / Apache only)**: Not supported for the Node.js API process.
- **Hostinger KVM VPS or Cloud Plan with hPanel Node.js Manager**: Supported (Node.js 18.x, 20.x, or 22.x + MariaDB / MySQL). Verify Node.js support on your Hostinger plan before deployment.

---

## 2. Architecture Overview

```text
Frontend (React + Vite SPA, /api base URL)
          ↓
Hostinger Node.js API (server.js -> Express + mysql2/promise pool)
          ↓
Hostinger MariaDB / MySQL (database/schema.sql)
          ↓
Hostinger Product Image Storage (/uploads/products/<slug>/{banner,trial,popular,super-saver}.jpg)
```

---

## 3. Database Setup (Hostinger MariaDB / MySQL)

1. In Hostinger hPanel, create your MariaDB/MySQL database and user, and rotate credentials before going live.
2. Import `/database/schema.sql` via phpMyAdmin or the MySQL CLI:
   ```bash
   mysql -u "$DB_USER" -p "$DB_NAME" < database/schema.sql
   ```
   This creates all 16 tables (`products`, `product_variants`, `product_images`, `product_reviews`, `users`, `customer_addresses`, `orders`, `order_items`, `inventory`, `coupons`, `payments`, `shipping`, `admin_users`, `admin_sessions`, `store_settings`, `migration_logs`) and seeds the 4 Section 6 master products and `FIRST50` coupon.

---

## 4. Environment Variables (Configure Inside Hostinger Only)

Never commit real secrets or database passwords to GitHub. Use `.env.example` as a reference and set real rotated values inside Hostinger's environment configuration (`.env` or hPanel Node.js env vars):

```ini
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=<YOUR_HOSTINGER_DB_NAME>
DB_USER=<YOUR_HOSTINGER_DB_USER>
DB_PASSWORD=<YOUR_ROTATED_DB_PASSWORD>

API_KEY=<YOUR_INTERNAL_API_KEY>
ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
PORT=3000
NODE_ENV=production

UPLOADS_DIR=/var/www/titan-store-uploads

RAZORPAY_KEY_ID=rzp_live_<YOUR_KEY_ID>
RAZORPAY_KEY_SECRET=<YOUR_RAZORPAY_SECRET>
VITE_RAZORPAY_KEY_ID=rzp_live_<YOUR_KEY_ID>

DELHIVERY_TOKEN=<YOUR_DELHIVERY_TOKEN>
DELHIVERY_PICKUP_LOCATION="SHRI RAM TRADERS 1 B2B"
GEMINI_API_KEY=<OPTIONAL_GEMINI_API_KEY>
```

---

## 5. Build, Migrate & Start

```bash
# 1. Install dependencies & build frontend
npm install
npm run build

# 2. (Optional) One-time read-only import of legacy Firestore records into MariaDB
node server/migrate-firestore.js

# 3. Start production Node.js server
npm start
# or with PM2 on Hostinger VPS:
pm2 start server.js --name "titan-store" --env production
```

---

## 6. Product Images Note

- Local Hostinger-relative paths under `/uploads/products/<slug>/` serve `banner.jpg`, `trial.jpg`, `popular.jpg`, and `super-saver.jpg` for all 4 master products.
- Only the **Pure Resin** banner image URL was supplied in full in the migration brief and freshly downloaded into `public/uploads/products/titan-shilajit-resin/banner.jpg`; the remaining 15 URLs in the prompt were truncated, so the existing authentic product JPEGs previously stored in `public/uploads/` were preserved in those 15 slots and validated with `sharp`. You can replace any image anytime from the Admin Desk (`Products & Stock`) via URL or file upload.

---

## 7. Verification Checklist

- `GET /api/health` returns HTTP `200` with `database: "connected"` once MariaDB env vars are configured.
- `GET /api/products` returns all 4 Section 6 master products with relative `/uploads/products/...` paths.
- `GET /api/orders` and `GET /api/users/:id` reject unauthenticated callers with HTTP `401`.
- Protected admin route `/supreme-titanadmin` creates the first root admin or authenticates against `admin_users` + `admin_sessions` in MariaDB.
