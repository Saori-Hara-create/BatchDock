-- BatchDock Physical MySQL 8.0 Schema (15 tables, 3NF/BCNF, 13 composite indexes)
-- Aligned 100% with app/docs/erd.md (PI 2.1 -> PI 3.1)
-- Creation order follows 4-tier FK DAG (0 cycles)

-- ============================================================
-- TIER 1: Root tables (no foreign keys)
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username VARCHAR(50) NOT NULL,
  email VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('owner', 'staff') NOT NULL DEFAULT 'staff',
  full_name VARCHAR(120) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS products (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(200) NOT NULL,
  description TEXT NULL,
  category VARCHAR(100) NULL,
  image_url VARCHAR(500) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_products_category_active (is_active, category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS channels (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code VARCHAR(30) NOT NULL,
  name VARCHAR(100) NOT NULL,
  fee_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_channels_code (code),
  CONSTRAINT chk_channels_fee_rate CHECK (fee_rate >= 0.00 AND fee_rate <= 100.00)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TIER 2: References Tier 1 only
-- ============================================================

CREATE TABLE IF NOT EXISTS product_variants (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_id INT UNSIGNED NOT NULL,
  sku VARCHAR(80) NOT NULL,
  variant_name VARCHAR(150) NOT NULL,
  attributes_json JSON NULL,
  sale_price DECIMAL(12,0) NOT NULL,
  cost_price DECIMAL(12,0) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_product_variants_sku (sku),
  KEY idx_variants_product_active (product_id, is_active),
  CONSTRAINT fk_variants_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_variants_sale_price CHECK (sale_price >= 0),
  CONSTRAINT chk_variants_cost_price CHECK (cost_price >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS batches (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  batch_code VARCHAR(40) NOT NULL,
  shipping_carrier VARCHAR(80) NOT NULL,
  status ENUM('created', 'picking', 'packing', 'packed', 'handed_over') NOT NULL DEFAULT 'created',
  total_orders INT NOT NULL,
  created_by INT UNSIGNED NOT NULL,
  picking_started_by INT UNSIGNED NULL,
  picked_by INT UNSIGNED NULL,
  packed_by INT UNSIGNED NULL,
  handed_over_by INT UNSIGNED NULL,
  picking_started_at DATETIME NULL,
  picked_at DATETIME NULL,
  packed_at DATETIME NULL,
  handed_over_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_batches_code (batch_code),
  KEY idx_batches_status_carrier (status, shipping_carrier, created_at),
  CONSTRAINT fk_batches_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_batches_picking_started_by FOREIGN KEY (picking_started_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_batches_picked_by FOREIGN KEY (picked_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_batches_packed_by FOREIGN KEY (packed_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_batches_handed_over_by FOREIGN KEY (handed_over_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_batches_total_orders CHECK (total_orders > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS webhook_events (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  channel_id INT UNSIGNED NOT NULL,
  event_id VARCHAR(120) NOT NULL,
  event_type VARCHAR(40) NOT NULL,
  channel_order_id VARCHAR(100) NOT NULL,
  occurred_at DATETIME NOT NULL,
  processed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_webhook_events_channel_event (channel_id, event_id),
  CONSTRAINT fk_webhook_events_channel FOREIGN KEY (channel_id) REFERENCES channels (id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS webhook_logs (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  channel_id INT UNSIGNED NOT NULL,
  event_id VARCHAR(120) NULL,
  event_type VARCHAR(40) NULL,
  channel_order_id VARCHAR(100) NULL,
  request_payload LONGTEXT NOT NULL,
  result ENUM('created', 'updated', 'duplicate_event', 'duplicate_order', 'ignored_stale', 'order_not_found', 'error') NOT NULL,
  error_message TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_webhook_logs_filter (channel_id, result, created_at),
  CONSTRAINT fk_webhook_logs_channel FOREIGN KEY (channel_id) REFERENCES channels (id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TIER 3: References Tier 1-2
-- ============================================================

CREATE TABLE IF NOT EXISTS sku_channel_mappings (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  variant_id INT UNSIGNED NOT NULL,
  channel_id INT UNSIGNED NOT NULL,
  channel_sku_code VARCHAR(120) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sku_mapping_channel_code (channel_id, channel_sku_code),
  KEY idx_sku_map_variant (variant_id, is_active),
  CONSTRAINT fk_sku_map_variant FOREIGN KEY (variant_id) REFERENCES product_variants (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_sku_map_channel FOREIGN KEY (channel_id) REFERENCES channels (id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS inventory (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  variant_id INT UNSIGNED NOT NULL,
  on_hand INT NOT NULL DEFAULT 0,
  reserved INT NOT NULL DEFAULT 0,
  available INT GENERATED ALWAYS AS (on_hand - reserved) STORED,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_inventory_variant (variant_id),
  CONSTRAINT fk_inventory_variant FOREIGN KEY (variant_id) REFERENCES product_variants (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_inventory_on_hand CHECK (on_hand >= 0),
  CONSTRAINT chk_inventory_reserved CHECK (reserved >= 0),
  CONSTRAINT chk_inventory_on_hand_ge_reserved CHECK (on_hand >= reserved)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS inventory_transactions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  variant_id INT UNSIGNED NOT NULL,
  type ENUM('stock_in', 'reserve', 'commit', 'adjustment') NOT NULL,
  quantity_change INT NOT NULL,
  on_hand_after INT NOT NULL,
  reserved_after INT NOT NULL,
  available_after INT NOT NULL,
  reason VARCHAR(255) NOT NULL,
  reference_id INT UNSIGNED NULL,
  reference_type ENUM('order', 'batch', 'manual') NOT NULL,
  created_by INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_inv_tx_variant_created (variant_id, created_at),
  CONSTRAINT fk_inv_tx_variant FOREIGN KEY (variant_id) REFERENCES product_variants (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_inv_tx_user FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_inv_tx_on_hand_after CHECK (on_hand_after >= 0),
  CONSTRAINT chk_inv_tx_reserved_after CHECK (reserved_after >= 0),
  CONSTRAINT chk_inv_tx_available_after CHECK (available_after >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS batch_pick_items (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  batch_id INT UNSIGNED NOT NULL,
  variant_id INT UNSIGNED NOT NULL,
  total_quantity INT NOT NULL,
  picked_quantity INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_batch_pick_variant (batch_id, variant_id),
  CONSTRAINT fk_batch_pick_batch FOREIGN KEY (batch_id) REFERENCES batches (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_batch_pick_variant FOREIGN KEY (variant_id) REFERENCES product_variants (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_batch_pick_total CHECK (total_quantity > 0),
  CONSTRAINT chk_batch_pick_picked_nonneg CHECK (picked_quantity >= 0),
  CONSTRAINT chk_batch_pick_qty CHECK (picked_quantity <= total_quantity)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  channel_order_id VARCHAR(100) NOT NULL,
  channel_id INT UNSIGNED NOT NULL,
  status ENUM('pending', 'confirmed', 'on_hold', 'ready_to_ship', 'in_batch', 'picking', 'packed', 'handed_over') NOT NULL DEFAULT 'pending',
  channel_status VARCHAR(60) NOT NULL,
  channel_status_at DATETIME NOT NULL,
  hold_reason VARCHAR(40) NULL,
  handed_over_at DATETIME NULL,
  fee_rate_snapshot DECIMAL(5,2) NULL,
  shipping_carrier VARCHAR(80) NOT NULL,
  buyer_name VARCHAR(150) NOT NULL,
  buyer_phone VARCHAR(30) NOT NULL,
  buyer_address TEXT NOT NULL,
  total_amount DECIMAL(12,0) NOT NULL,
  raw_payload LONGTEXT NOT NULL,
  batch_id INT UNSIGNED NULL,
  channel_created_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_orders_channel_order (channel_id, channel_order_id),
  KEY idx_orders_status_carrier (status, shipping_carrier, batch_id),
  KEY idx_orders_handed_over_report (status, handed_over_at, channel_id),
  KEY idx_orders_batch_id (batch_id),
  CONSTRAINT fk_orders_channel FOREIGN KEY (channel_id) REFERENCES channels (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_orders_batch FOREIGN KEY (batch_id) REFERENCES batches (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_orders_fee_snapshot CHECK (fee_rate_snapshot IS NULL OR (fee_rate_snapshot >= 0.00 AND fee_rate_snapshot <= 100.00)),
  CONSTRAINT chk_orders_total_amount CHECK (total_amount >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TIER 4: Leaf tables (references Tier 1-3)
-- ============================================================

CREATE TABLE IF NOT EXISTS order_items (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id INT UNSIGNED NOT NULL,
  variant_id INT UNSIGNED NULL,
  channel_sku_code VARCHAR(120) NOT NULL,
  item_name VARCHAR(255) NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(12,0) NOT NULL,
  cost_price DECIMAL(12,0) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_order_items_order_variant (order_id, variant_id),
  KEY idx_order_items_backfill (variant_id, channel_sku_code),
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_order_items_variant FOREIGN KEY (variant_id) REFERENCES product_variants (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_order_items_qty CHECK (quantity > 0),
  CONSTRAINT chk_order_items_unit_price CHECK (unit_price >= 0),
  CONSTRAINT chk_order_items_cost_price CHECK (cost_price IS NULL OR cost_price >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_status_logs (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id INT UNSIGNED NOT NULL,
  from_status VARCHAR(30) NULL,
  to_status VARCHAR(30) NOT NULL,
  changed_by INT UNSIGNED NULL,
  note TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_order_logs_order_created (order_id, created_at),
  CONSTRAINT fk_order_logs_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_order_logs_user FOREIGN KEY (changed_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS unmapped_skus (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  channel_id INT UNSIGNED NOT NULL,
  channel_sku_code VARCHAR(120) NOT NULL,
  order_id INT UNSIGNED NOT NULL,
  status ENUM('pending', 'mapped', 'ignored') NOT NULL DEFAULT 'pending',
  mapped_variant_id INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_unmapped_lookup (status, channel_id, channel_sku_code),
  CONSTRAINT fk_unmapped_channel FOREIGN KEY (channel_id) REFERENCES channels (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_unmapped_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_unmapped_variant FOREIGN KEY (mapped_variant_id) REFERENCES product_variants (id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
