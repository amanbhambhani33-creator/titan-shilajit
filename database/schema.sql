-- ============================================================================
-- TITAN SHILAJIT — HOSTINGER MARIADB / MYSQL SCHEMA
-- ============================================================================

SET NAMES utf8mb4;
SET time_zone = '+05:30';

CREATE TABLE IF NOT EXISTS products (
  id VARCHAR(120) NOT NULL PRIMARY KEY,
  slug VARCHAR(140) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(64) NOT NULL DEFAULT 'resin',
  category_label VARCHAR(64) NOT NULL DEFAULT 'PURE RESIN',
  tagline VARCHAR(500) DEFAULT '',
  short_description TEXT,
  description LONGTEXT,
  price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  mrp DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  discount_label VARCHAR(64) DEFAULT '',
  size_label VARCHAR(120) DEFAULT '',
  servings_label VARCHAR(120) DEFAULT '',
  rating DECIMAL(3, 2) NOT NULL DEFAULT 4.90,
  review_count INT NOT NULL DEFAULT 0,
  in_stock TINYINT(1) NOT NULL DEFAULT 1,
  stock_qty INT NOT NULL DEFAULT 50,
  badge_tag VARCHAR(64) DEFAULT '',
  origin VARCHAR(255) DEFAULT '',
  elevation VARCHAR(120) DEFAULT '',
  fulvic_acid_content VARCHAR(255) DEFAULT '',
  return_policy TEXT,
  safety_notes TEXT,
  ingredients_json LONGTEXT,
  benefits_json LONGTEXT,
  usage_json LONGTEXT,
  quality_notes_json LONGTEXT,
  homepage_images_json LONGTEXT,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_products_category (category),
  INDEX idx_products_active_sort (is_active, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS product_variants (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  product_id VARCHAR(120) NOT NULL,
  pack_key VARCHAR(40) NOT NULL,
  name VARCHAR(120) NOT NULL,
  label VARCHAR(120) DEFAULT '',
  quantity_text VARCHAR(255) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  mrp DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  discount_label VARCHAR(64) DEFAULT '',
  savings_label VARCHAR(64) DEFAULT '',
  badge VARCHAR(120) DEFAULT '',
  image_path VARCHAR(512) DEFAULT '',
  is_popular TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_product_pack (product_id, pack_key),
  INDEX idx_variants_product (product_id),
  CONSTRAINT fk_variants_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS product_images (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  product_id VARCHAR(120) NOT NULL,
  role VARCHAR(32) NOT NULL DEFAULT 'gallery',
  image_path VARCHAR(512) NOT NULL,
  source_url VARCHAR(1024) DEFAULT NULL,
  alt_text VARCHAR(255) DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_product_image_role (product_id, role, sort_order),
  INDEX idx_images_product (product_id),
  CONSTRAINT fk_images_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS product_reviews (
  id VARCHAR(120) NOT NULL PRIMARY KEY,
  product_id VARCHAR(120) DEFAULT NULL,
  product_name VARCHAR(255) NOT NULL,
  reviewer_name VARCHAR(120) NOT NULL,
  location VARCHAR(120) DEFAULT '',
  rating DECIMAL(2, 1) NOT NULL DEFAULT 5.0,
  review_text TEXT NOT NULL,
  verified_purchase TINYINT(1) NOT NULL DEFAULT 1,
  review_date DATE NOT NULL,
  user_id VARCHAR(120) DEFAULT NULL,
  is_approved TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_reviews_product (product_id),
  INDEX idx_reviews_approved (is_approved, review_date),
  CONSTRAINT fk_reviews_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(120) NOT NULL PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  email VARCHAR(191) DEFAULT NULL,
  phone VARCHAR(32) NOT NULL,
  orders_count INT NOT NULL DEFAULT 0,
  total_spent DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_phone (phone),
  INDEX idx_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_addresses (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(120) NOT NULL,
  address_type ENUM('shipping', 'billing') NOT NULL DEFAULT 'shipping',
  full_name VARCHAR(160) DEFAULT '',
  phone VARCHAR(32) DEFAULT '',
  email VARCHAR(191) DEFAULT '',
  address_line TEXT NOT NULL,
  city VARCHAR(120) NOT NULL,
  state VARCHAR(120) NOT NULL,
  pincode VARCHAR(12) NOT NULL,
  landmark VARCHAR(255) DEFAULT '',
  gstin VARCHAR(32) DEFAULT '',
  is_default TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_addresses_user (user_id),
  CONSTRAINT fk_addresses_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
  id VARCHAR(120) NOT NULL PRIMARY KEY,
  order_number VARCHAR(64) NOT NULL UNIQUE,
  invoice_number VARCHAR(64) NOT NULL UNIQUE,
  user_id VARCHAR(120) DEFAULT NULL,
  idempotency_key VARCHAR(120) DEFAULT NULL UNIQUE,
  customer_name VARCHAR(160) NOT NULL,
  customer_phone VARCHAR(32) NOT NULL,
  customer_email VARCHAR(191) DEFAULT '',
  shipping_address TEXT NOT NULL,
  shipping_city VARCHAR(120) NOT NULL,
  shipping_state VARCHAR(120) NOT NULL,
  shipping_pincode VARCHAR(12) NOT NULL,
  shipping_landmark VARCHAR(255) DEFAULT '',
  billing_same_as_shipping TINYINT(1) NOT NULL DEFAULT 1,
  billing_name VARCHAR(160) DEFAULT '',
  billing_phone VARCHAR(32) DEFAULT '',
  billing_email VARCHAR(191) DEFAULT '',
  billing_address TEXT,
  billing_city VARCHAR(120) DEFAULT '',
  billing_state VARCHAR(120) DEFAULT '',
  billing_pincode VARCHAR(12) DEFAULT '',
  billing_gstin VARCHAR(32) DEFAULT '',
  subtotal DECIMAL(10, 2) NOT NULL,
  coupon_discount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  prepaid_discount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  total_discount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  shipping_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  total DECIMAL(10, 2) NOT NULL,
  coupon_code VARCHAR(64) DEFAULT '',
  payment_method ENUM('online', 'cash_on_delivery', 'whatsapp_prepaid') NOT NULL,
  payment_status ENUM('PENDING', 'PAID', 'COD_PENDING_DELIVERY', 'FAILED', 'REFUNDED') NOT NULL DEFAULT 'PENDING',
  status ENUM('pending', 'confirmed', 'dispatched', 'delivered', 'cancelled') NOT NULL DEFAULT 'pending',
  return_status VARCHAR(64) NOT NULL DEFAULT 'none',
  return_reason TEXT,
  cancellation_reason TEXT,
  cancelled_at TIMESTAMP NULL DEFAULT NULL,
  delivered_at TIMESTAMP NULL DEFAULT NULL,
  invoice_date TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_orders_user (user_id),
  INDEX idx_orders_phone (customer_phone),
  INDEX idx_orders_email (customer_email),
  INDEX idx_orders_status (status),
  INDEX idx_orders_created (created_at),
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_items (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_id VARCHAR(120) NOT NULL,
  product_id VARCHAR(120) NOT NULL,
  variant_id BIGINT UNSIGNED DEFAULT NULL,
  pack_key VARCHAR(40) DEFAULT '',
  product_name_snapshot VARCHAR(255) NOT NULL,
  pack_name_snapshot VARCHAR(160) DEFAULT '',
  quantity INT NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  unit_mrp DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  line_total DECIMAL(10, 2) NOT NULL,
  image_path_snapshot VARCHAR(512) DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_order_items_order (order_id),
  INDEX idx_order_items_product (product_id),
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS inventory (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  product_id VARCHAR(120) NOT NULL,
  variant_id BIGINT UNSIGNED DEFAULT NULL,
  sku VARCHAR(80) NOT NULL UNIQUE,
  stock_qty INT NOT NULL DEFAULT 50,
  reserved_qty INT NOT NULL DEFAULT 0,
  low_stock_threshold INT NOT NULL DEFAULT 5,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_inventory_product (product_id),
  CONSTRAINT fk_inventory_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coupons (
  id VARCHAR(120) NOT NULL PRIMARY KEY,
  code VARCHAR(64) NOT NULL UNIQUE,
  discount_type ENUM('flat', 'percentage') NOT NULL DEFAULT 'flat',
  discount_value DECIMAL(10, 2) NOT NULL,
  min_order_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  max_discount_amount DECIMAL(10, 2) DEFAULT NULL,
  usage_limit INT DEFAULT NULL,
  used_count INT NOT NULL DEFAULT 0,
  first_order_only TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  description VARCHAR(500) DEFAULT '',
  expires_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_coupons_active (is_active, code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_id VARCHAR(120) NOT NULL,
  provider VARCHAR(40) NOT NULL DEFAULT 'razorpay',
  gateway_order_id VARCHAR(120) DEFAULT NULL,
  gateway_payment_id VARCHAR(120) DEFAULT NULL,
  gateway_signature VARCHAR(255) DEFAULT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(12) NOT NULL DEFAULT 'INR',
  status ENUM('created', 'authorized', 'captured', 'cod_pending', 'failed', 'refunded') NOT NULL DEFAULT 'created',
  raw_payload LONGTEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_payments_order (order_id),
  INDEX idx_payments_gateway_order (gateway_order_id),
  CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS shipping (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_id VARCHAR(120) NOT NULL UNIQUE,
  courier VARCHAR(120) NOT NULL DEFAULT 'Delhivery One Express',
  waybill VARCHAR(120) DEFAULT '',
  tracking_url VARCHAR(512) DEFAULT '',
  manifest_id VARCHAR(120) DEFAULT '',
  pickup_location VARCHAR(160) DEFAULT '',
  status VARCHAR(255) DEFAULT '',
  expected_delivery VARCHAR(120) DEFAULT '',
  delhivery_synced TINYINT(1) NOT NULL DEFAULT 0,
  delhivery_error TEXT,
  raw_response LONGTEXT,
  booked_at TIMESTAMP NULL DEFAULT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_shipping_waybill (waybill),
  CONSTRAINT fk_shipping_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_users (
  id VARCHAR(120) NOT NULL PRIMARY KEY,
  email VARCHAR(191) NOT NULL UNIQUE,
  name VARCHAR(160) NOT NULL,
  role VARCHAR(64) NOT NULL DEFAULT 'viewer',
  password_hash VARCHAR(255) NOT NULL,
  is_permanent TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('active', 'pending', 'revoked') NOT NULL DEFAULT 'active',
  permissions_json LONGTEXT NOT NULL,
  approved_by VARCHAR(191) DEFAULT NULL,
  approved_at TIMESTAMP NULL DEFAULT NULL,
  last_login TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_admin_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_sessions (
  id VARCHAR(120) NOT NULL PRIMARY KEY,
  admin_user_id VARCHAR(120) NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  ip_address VARCHAR(64) DEFAULT '',
  user_agent VARCHAR(512) DEFAULT '',
  expires_at TIMESTAMP NOT NULL,
  revoked_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_admin_sessions_user (admin_user_id),
  INDEX idx_admin_sessions_expiry (expires_at),
  CONSTRAINT fk_sessions_admin FOREIGN KEY (admin_user_id) REFERENCES admin_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS store_settings (
  setting_key VARCHAR(120) NOT NULL PRIMARY KEY,
  setting_value LONGTEXT NOT NULL,
  updated_by VARCHAR(191) DEFAULT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS migration_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  source VARCHAR(64) NOT NULL DEFAULT 'firestore',
  collection_name VARCHAR(120) NOT NULL,
  records_read INT NOT NULL DEFAULT 0,
  records_imported INT NOT NULL DEFAULT 0,
  records_skipped INT NOT NULL DEFAULT 0,
  status ENUM('started', 'completed', 'partial', 'failed') NOT NULL DEFAULT 'started',
  details_json LONGTEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_migration_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS uploaded_media (
  relative_path VARCHAR(512) NOT NULL PRIMARY KEY,
  mime_type VARCHAR(100) NOT NULL,
  size_bytes INT UNSIGNED NOT NULL,
  sha256 CHAR(64) NOT NULL,
  data_blob LONGBLOB NOT NULL,
  uploaded_by VARCHAR(191) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_uploaded_media_updated (updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- MASTER PRODUCT & STORE SETTINGS SEED (IDEMPOTENT)
-- ============================================================================

INSERT INTO products (
  id, slug, name, category, category_label, tagline, short_description, description,
  price, mrp, discount_label, size_label, servings_label, rating, review_count,
  in_stock, stock_qty, badge_tag, origin, elevation, fulvic_acid_content,
  return_policy, safety_notes, is_active, sort_order
) VALUES
(
  'titan-shilajit-resin',
  'titan-shilajit-resin',
  'Titan Pure Himalayan Shilajit Resin',
  'resin',
  'PURE RESIN',
  '100% Pure Himalayan Gold Grade Shilajit Resin (16,000+ ft)',
  'Sourced from pristine high-altitude rocky crevices (16,000+ ft) of the Himalayas. Rich in naturally occurring fulvic acid (70%+ lab certified), 84+ ionic trace minerals, and bioactive compounds for cellular ATP production, stamina, and post-workout muscle recovery.',
  'Sourced from pristine high-altitude rocky crevices (16,000+ ft) of the Himalayas. Rich in naturally occurring fulvic acid (70%+ lab certified), 84+ ionic trace minerals, and bioactive compounds for cellular ATP production, stamina, and post-workout muscle recovery.',
  549.00, 999.00, '45% OFF', '10g Glass Jar', '20–40 Servings', 4.9, 342,
  1, 120, 'hot_selling', 'Himalayan High-Altitude Rock Crevices (16,000+ ft)', '16,000+ ft', '70%+ Lab Certified Fulvic Acid',
  '6-hour cancellation window after order placement; 24-hour return policy upon delivery for transit damage or unsealed jars.',
  '6-hour cancellation window after order placement; 24-hour return policy upon delivery for transit damage or unsealed jars.',
  1, 1
),
(
  'titan-honey-sticks-classic',
  'titan-honey-sticks-classic',
  'Titan Shilajit Honey Sticks — Classic Honey',
  'honey-sticks',
  'HONEY STICK',
  '350mg Purified Himalayan Shilajit per Stick in Raw Wild Forest Honey',
  'Convenient single-serve honey sticks blending authentic purified Himalayan Shilajit resin with unprocessed wild forest honey for an earthy, naturally sweet daily vitality boost on the go.',
  'Convenient single-serve honey sticks blending authentic purified Himalayan Shilajit resin with unprocessed wild forest honey for an earthy, naturally sweet daily vitality boost on the go.',
  749.00, 1299.00, '42% OFF', '30 Sticks Box', '30 Servings', 4.8, 215,
  1, 100, 'bestseller', 'Himalayan Reserve & Wild Forest Honey', '15,000+ ft Shilajit Source', '350mg Purified Himalayan Shilajit per stick (8g)',
  '6-hour cancellation window after order placement; 24-hour return policy upon delivery for transit damage or unsealed boxes.',
  '6-hour cancellation window after order placement; 24-hour return policy upon delivery for transit damage or unsealed boxes.',
  1, 2
),
(
  'titan-honey-sticks-dark-chocolate',
  'titan-honey-sticks-dark-chocolate',
  'Titan Shilajit Honey Sticks — Dark Chocolate',
  'honey-sticks',
  'HONEY STICK',
  '350mg Purified Himalayan Shilajit with Flavonoid-Rich Dark Chocolate & Raw Honey',
  'Decadent dark chocolate flavor meets pure Himalayan Shilajit resin and raw natural honey. An antioxidant-rich pre-workout and afternoon ritual supporting sustained energy, mood, and recovery.',
  'Decadent dark chocolate flavor meets pure Himalayan Shilajit resin and raw natural honey. An antioxidant-rich pre-workout and afternoon ritual supporting sustained energy, mood, and recovery.',
  899.00, 1599.00, '44% OFF', '30 Sticks Box', '30 Servings', 4.9, 184,
  1, 90, 'trending', 'Himalayan Forest Honey & Natural Dark Chocolate', '15,000+ ft Shilajit Source', '350mg Purified Himalayan Shilajit per stick',
  '6-hour cancellation window after order placement; 24-hour return policy upon delivery for transit damage or unsealed boxes.',
  '6-hour cancellation window after order placement; 24-hour return policy upon delivery for transit damage or unsealed boxes.',
  1, 3
),
(
  'titan-honey-sticks-strawberry',
  'titan-honey-sticks-strawberry',
  'Titan Shilajit Honey Sticks — Strawberry',
  'honey-sticks',
  'HONEY STICK',
  '350mg Purified Shilajit Resin with Natural Strawberry Taste & Forest Honey',
  'Refreshing, luscious strawberry flavor fused with sweet natural forest honey and pure Himalayan Shilajit resin for a light, daily vitality boost.',
  'Refreshing, luscious strawberry flavor fused with sweet natural forest honey and pure Himalayan Shilajit resin for a light, daily vitality boost.',
  899.00, 1599.00, '44% OFF', '30 Sticks Box', '30 Servings', 4.8, 147,
  1, 95, 'new_launch', 'Himalayan Forest Honey & Natural Strawberry', '15,000+ ft Shilajit Source', '350mg Purified Himalayan Shilajit per stick',
  '6-hour cancellation window after order placement; 24-hour return policy upon delivery for transit damage or unsealed boxes.',
  '6-hour cancellation window after order placement; 24-hour return policy upon delivery for transit damage or unsealed boxes.',
  1, 4
)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  category = VALUES(category),
  category_label = VALUES(category_label),
  rating = VALUES(rating),
  review_count = VALUES(review_count),
  return_policy = VALUES(return_policy);

INSERT INTO product_variants (product_id, pack_key, name, label, quantity_text, price, mrp, discount_label, savings_label, badge, image_path, is_popular, sort_order) VALUES
('titan-shilajit-resin', 'trial', 'Trial Pack', 'Trial Pack', '10g Glass Jar', 549.00, 999.00, '45% OFF', 'Save ₹450', 'STARTER TRIAL', '/uploads/products/titan-shilajit-resin/trial.jpg', 0, 1),
('titan-shilajit-resin', 'popular', 'Popular Pack', 'Popular Pack', '10g Jar x 2 + Steel Spoon', 949.00, 1998.00, '52% OFF', 'Save ₹1,049', 'MOST POPULAR • BESTSELLER', '/uploads/products/titan-shilajit-resin/popular.jpg', 1, 2),
('titan-shilajit-resin', 'supersaver', 'Value Pack', 'Value Pack', '10g Jar x 3 + Steel Spoon', 1299.00, 2997.00, '57% OFF', 'Save ₹1,698', 'VALUE PACK • MAX SAVINGS', '/uploads/products/titan-shilajit-resin/super-saver.jpg', 0, 3),

('titan-honey-sticks-classic', 'trial', 'Trial Pack', 'Trial Pack', '30 Sticks Box', 749.00, 1299.00, '42% OFF', 'Save ₹550', 'STARTER PACK', '/uploads/products/titan-honey-sticks-classic/trial.jpg', 0, 1),
('titan-honey-sticks-classic', 'popular', 'Popular Pack', 'Popular Pack', '60 Sticks (30 x 2)', 1349.00, 2598.00, '48% OFF', 'Save ₹1,249', 'MOST POPULAR', '/uploads/products/titan-honey-sticks-classic/popular.jpg', 1, 2),
('titan-honey-sticks-classic', 'supersaver', 'Value Pack', 'Value Pack', '90 Sticks (30 x 3)', 1899.00, 3897.00, '51% OFF', 'Save ₹1,998', 'VALUE PACK • MAX SAVINGS', '/uploads/products/titan-honey-sticks-classic/super-saver.jpg', 0, 3),

('titan-honey-sticks-dark-chocolate', 'trial', 'Trial Pack', 'Trial Pack', '30 Sticks Box', 899.00, 1599.00, '44% OFF', 'Save ₹700', 'TRIAL PACK', '/uploads/products/titan-honey-sticks-dark-chocolate/trial.jpg', 0, 1),
('titan-honey-sticks-dark-chocolate', 'popular', 'Popular Pack', 'Popular Pack', '60 Sticks Box', 1649.00, 3198.00, '48% OFF', 'Save ₹1,549', 'MOST POPULAR', '/uploads/products/titan-honey-sticks-dark-chocolate/popular.jpg', 1, 2),
('titan-honey-sticks-dark-chocolate', 'supersaver', 'Value Pack', 'Value Pack', '90 Sticks Box', 2349.00, 4797.00, '51% OFF', 'Save ₹2,448', 'VALUE PACK', '/uploads/products/titan-honey-sticks-dark-chocolate/super-saver.jpg', 0, 3),

('titan-honey-sticks-strawberry', 'trial', 'Trial Pack', 'Trial Pack', '30 Sticks Box', 899.00, 1599.00, '44% OFF', 'Save ₹700', 'TRIAL PACK', '/uploads/products/titan-honey-sticks-strawberry/trial.jpg', 0, 1),
('titan-honey-sticks-strawberry', 'popular', 'Popular Pack', 'Popular Pack', '60 Sticks Box', 1649.00, 3198.00, '48% OFF', 'Save ₹1,549', 'MOST POPULAR', '/uploads/products/titan-honey-sticks-strawberry/popular.jpg', 1, 2),
('titan-honey-sticks-strawberry', 'supersaver', 'Value Pack', 'Value Pack', '90 Sticks Box', 2349.00, 4797.00, '51% OFF', 'Save ₹2,448', 'VALUE PACK', '/uploads/products/titan-honey-sticks-strawberry/super-saver.jpg', 0, 3)
ON DUPLICATE KEY UPDATE
  quantity_text = VALUES(quantity_text),
  price = VALUES(price),
  mrp = VALUES(mrp),
  savings_label = VALUES(savings_label);

INSERT INTO product_images (product_id, role, image_path, alt_text, sort_order) VALUES
('titan-shilajit-resin', 'banner', '/uploads/products/titan-shilajit-resin/banner.jpg', 'Titan Pure Himalayan Shilajit Resin Banner', 0),
('titan-shilajit-resin', 'trial', '/uploads/products/titan-shilajit-resin/trial.jpg', 'Titan Pure Himalayan Shilajit Resin Trial Pack', 1),
('titan-shilajit-resin', 'popular', '/uploads/products/titan-shilajit-resin/popular.jpg', 'Titan Pure Himalayan Shilajit Resin Popular Pack', 2),
('titan-shilajit-resin', 'super-saver', '/uploads/products/titan-shilajit-resin/super-saver.jpg', 'Titan Pure Himalayan Shilajit Resin Value Pack', 3),

('titan-honey-sticks-classic', 'banner', '/uploads/products/titan-honey-sticks-classic/banner.jpg', 'Titan Shilajit Honey Sticks Classic Honey Banner', 0),
('titan-honey-sticks-classic', 'trial', '/uploads/products/titan-honey-sticks-classic/trial.jpg', 'Titan Shilajit Honey Sticks Classic Trial Pack', 1),
('titan-honey-sticks-classic', 'popular', '/uploads/products/titan-honey-sticks-classic/popular.jpg', 'Titan Shilajit Honey Sticks Classic Popular Pack', 2),
('titan-honey-sticks-classic', 'super-saver', '/uploads/products/titan-honey-sticks-classic/super-saver.jpg', 'Titan Shilajit Honey Sticks Classic Value Pack', 3),

('titan-honey-sticks-dark-chocolate', 'banner', '/uploads/products/titan-honey-sticks-dark-chocolate/banner.jpg', 'Titan Shilajit Honey Sticks Dark Chocolate Banner', 0),
('titan-honey-sticks-dark-chocolate', 'trial', '/uploads/products/titan-honey-sticks-dark-chocolate/trial.jpg', 'Titan Shilajit Honey Sticks Dark Chocolate Trial Pack', 1),
('titan-honey-sticks-dark-chocolate', 'popular', '/uploads/products/titan-honey-sticks-dark-chocolate/popular.jpg', 'Titan Shilajit Honey Sticks Dark Chocolate Popular Pack', 2),
('titan-honey-sticks-dark-chocolate', 'super-saver', '/uploads/products/titan-honey-sticks-dark-chocolate/super-saver.jpg', 'Titan Shilajit Honey Sticks Dark Chocolate Value Pack', 3),

('titan-honey-sticks-strawberry', 'banner', '/uploads/products/titan-honey-sticks-strawberry/banner.jpg', 'Titan Shilajit Honey Sticks Strawberry Banner', 0),
('titan-honey-sticks-strawberry', 'trial', '/uploads/products/titan-honey-sticks-strawberry/trial.jpg', 'Titan Shilajit Honey Sticks Strawberry Trial Pack', 1),
('titan-honey-sticks-strawberry', 'popular', '/uploads/products/titan-honey-sticks-strawberry/popular.jpg', 'Titan Shilajit Honey Sticks Strawberry Popular Pack', 2),
('titan-honey-sticks-strawberry', 'super-saver', '/uploads/products/titan-honey-sticks-strawberry/super-saver.jpg', 'Titan Shilajit Honey Sticks Strawberry Value Pack', 3)
ON DUPLICATE KEY UPDATE
  image_path = VALUES(image_path);

INSERT INTO inventory (product_id, sku, stock_qty, reserved_qty, low_stock_threshold) VALUES
('titan-shilajit-resin', 'TITAN-RESIN-01', 120, 0, 5),
('titan-honey-sticks-classic', 'TITAN-HONEY-CL-02', 100, 0, 5),
('titan-honey-sticks-dark-chocolate', 'TITAN-HONEY-DC-03', 90, 0, 5),
('titan-honey-sticks-strawberry', 'TITAN-HONEY-SB-04', 95, 0, 5)
ON DUPLICATE KEY UPDATE
  low_stock_threshold = VALUES(low_stock_threshold);

INSERT INTO coupons (
  id, code, discount_type, discount_value, min_order_amount, max_discount_amount,
  usage_limit, used_count, first_order_only, is_active, description
) VALUES (
  'coupon-first50',
  'FIRST50',
  'flat',
  50.00,
  0.00,
  50.00,
  NULL,
  0,
  1,
  1,
  'Extra ₹50 off on first orders using coupon code FIRST50'
)
ON DUPLICATE KEY UPDATE
  discount_value = VALUES(discount_value),
  first_order_only = VALUES(first_order_only),
  is_active = VALUES(is_active);

INSERT INTO store_settings (setting_key, setting_value) VALUES
(
  'store_offers',
  '{"freeShippingEnabled":true,"freeShippingCarrier":"Delhivery","shippingFee":0,"prepaidDiscountEnabled":true,"prepaidDiscountAmount":50,"firstOrderCouponCode":"FIRST50","firstOrderDiscountAmount":50,"allowDiscountStackingWithFirst50":true,"supportPhone":"+91 99584 74229","supportEmail":"concierge@titanshilajit.com","announcementText":"FREE EXPRESS PAN-INDIA SHIPPING VIA DELHIVERY • EXTRA ₹50 OFF PREPAID ORDERS • USE CODE FIRST50 FOR ₹50 OFF FIRST ORDER"}'
)
ON DUPLICATE KEY UPDATE setting_key = setting_key;

CREATE TABLE IF NOT EXISTS push_subscribers (
  id VARCHAR(120) NOT NULL PRIMARY KEY,
  visitor_cookie_id VARCHAR(120) NOT NULL UNIQUE,
  cookie_consent TINYINT(1) NOT NULL DEFAULT 1,
  notification_permission VARCHAR(32) NOT NULL DEFAULT 'default',
  endpoint VARCHAR(512) DEFAULT '',
  subscription_json LONGTEXT,
  user_agent VARCHAR(500) DEFAULT '',
  landing_path VARCHAR(255) DEFAULT '/',
  last_seen_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_push_sub_perm (notification_permission),
  INDEX idx_push_sub_seen (last_seen_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS push_campaigns (
  id VARCHAR(120) NOT NULL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  target_url VARCHAR(500) NOT NULL DEFAULT '/new-year-sale',
  product_id VARCHAR(120) DEFAULT '',
  image_url VARCHAR(500) DEFAULT '',
  cta_label VARCHAR(80) DEFAULT 'Shop New Year Sale',
  sent_by VARCHAR(191) DEFAULT 'admin',
  recipient_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_push_camp_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

