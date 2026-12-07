# Thiết kế Cơ sở Dữ liệu & ERD Mức Vật lý MySQL 8.0 — BatchDock

Tài liệu này là đầu ra chính thức phần **Thiết kế cấu trúc dữ liệu (`PI 2.1` — 15% trọng số)** của **Tuần 6** theo đề cương `H01_DTC235180026_TRINH_VAN_CHINH_KTPMK22B.docx`, nâng cấp hoàn chỉnh từ bản nháp sớm sang đặc tả vật lý **MySQL 8.0 (`InnoDB`, `utf8mb4_unicode_ci`, chuẩn hóa 3NF/BCNF)** sẵn sàng sinh migration ở Tuần 7.

---

## 1. Sơ đồ Thực thể — Liên kết (ERD — 15 bảng chuẩn 3NF)

![Sơ đồ ERD cơ sở dữ liệu MySQL 8.0 của hệ thống BatchDock](diagrams/tuan-6-erd-csdl-batchdock.png)

[Mã nguồn Mermaid có thể chỉnh sửa](diagrams/tuan-6-erd-csdl-batchdock.mmd)

---

## 2. Quy ước chung mức vật lý MySQL 8.0

Áp dụng trực tiếp chuẩn học phần **Cơ sở dữ liệu** (`CSDL` Bài 3 tr. 1–3, 5, 16, 26–31; Bài 5 Mục 5.2 tr. 3–4; Bài 6 Bảng 6.1 tr. 5–6, Mục 6.2.3 tr. 12–16):

- **Storage Engine & Charset:** `ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci` để hỗ trợ giao dịch ACID, khóa dòng (`SELECT ... FOR UPDATE`), ràng buộc khóa ngoại và lưu trọn vẹn tiếng Việt có dấu.
- **Khóa chính đại diện:** `INT UNSIGNED AUTO_INCREMENT PRIMARY KEY` cho toàn bộ 15 bảng.
- **Kiểu dữ liệu tiền tệ và tỷ lệ:**
  - Tiền tệ (VND): `DECIMAL(12,0)` (không dùng `FLOAT`/`DOUBLE` tránh sai số dấu phẩy động).
  - Tỷ lệ phí sàn (`%`): `DECIMAL(5,2)` kết hợp `CHECK (0.00 <= giá trị <= 100.00)`.
- **Múi giờ lưu trữ:** Mọi cột `DATETIME` lưu theo chuẩn **UTC**; bộ lọc báo cáo ngày bàn giao quy đổi sang múi giờ Việt Nam (`UTC+7`, `Asia/Ho_Chi_Minh`) ở tầng ứng dụng/truy vấn.
- **Thuộc tính suy diễn:** Cột `inventory.available` khai báo tường minh dạng `INT GENERATED ALWAYS AS (on_hand - reserved) STORED` để CSDL tự bảo đảm bất biến `available = on_hand - reserved`.
- **Chiến lược toàn vẹn tham chiếu (`FOREIGN KEY`):** Mặc định `ON DELETE RESTRICT ON UPDATE CASCADE` để bảo toàn lịch sử đơn hàng, sổ cái tồn kho và báo cáo tài chính (tài khoản, sản phẩm, biến thể, ánh xạ dùng xóa mềm `is_active = 0`).

---

## 3. Đặc tả chi tiết 15 bảng dữ liệu (Mức vật lý)

### 3.1 Nhóm Xác thực & Danh mục cốt lõi

#### 1. `users` — Tài khoản người dùng nội bộ
| Cột | Kiểu MySQL 8.0 | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | Mã định danh tài khoản |
| `username` | `VARCHAR(50)` | `NOT NULL, UNIQUE` | Tên đăng nhập |
| `email` | `VARCHAR(120)` | `NOT NULL, UNIQUE` | Email nội bộ |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | Mật khẩu băm `bcrypt` (không lưu rõ) |
| `role` | `ENUM('owner','staff')` | `NOT NULL, DEFAULT 'staff'` | Vai trò Chủ cửa hàng / Nhân viên |
| `full_name` | `VARCHAR(120)` | `NOT NULL` | Họ tên hiển thị |
| `is_active` | `TINYINT(1)` | `NOT NULL, DEFAULT 1` | `1`: hoạt động, `0`: khóa mềm |
| `created_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo (UTC) |
| `updated_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Thời điểm cập nhật (UTC) |

#### 2. `products` — Sản phẩm gốc
| Cột | Kiểu MySQL 8.0 | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | Mã sản phẩm |
| `name` | `VARCHAR(200)` | `NOT NULL` | Tên sản phẩm |
| `description` | `TEXT` | `NULL` | Mô tả chi tiết |
| `category` | `VARCHAR(100)` | `NULL` | Danh mục sản phẩm |
| `image_url` | `VARCHAR(500)` | `NULL` | Đường dẫn ảnh đại diện |
| `is_active` | `TINYINT(1)` | `NOT NULL, DEFAULT 1` | Xóa mềm sản phẩm |
| `created_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo (UTC) |
| `updated_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Thời điểm cập nhật (UTC) |

#### 3. `product_variants` — Biến thể sản phẩm & SKU nội bộ
| Cột | Kiểu MySQL 8.0 | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | Mã biến thể |
| `product_id` | `INT UNSIGNED` | `NOT NULL, FK → products(id)` | Thuộc sản phẩm gốc |
| `sku` | `VARCHAR(80)` | `NOT NULL, UNIQUE` | Mã SKU nội bộ duy nhất toàn kho |
| `variant_name` | `VARCHAR(150)` | `NOT NULL` | Tên biến thể (VD: `Đỏ - M`) |
| `attributes_json` | `JSON` | `NULL` | Thuộc tính mở rộng (`color`, `size`...) |
| `sale_price` | `DECIMAL(12,0)` | `NOT NULL, CHECK (sale_price >= 0)` | Giá bán tham chiếu (VND) |
| `cost_price` | `DECIMAL(12,0)` | `NOT NULL, CHECK (cost_price >= 0)` | Giá vốn hiện hành (VND) |
| `is_active` | `TINYINT(1)` | `NOT NULL, DEFAULT 1` | Xóa mềm biến thể |
| `created_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo (UTC) |
| `updated_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Thời điểm cập nhật (UTC) |

> **Quy tắc khởi tạo 1:1:** Khi tạo một bản ghi `product_variants` mới, hệ thống tự động tạo ngay 1 bản ghi `inventory (variant_id, on_hand = 0, reserved = 0)` trong cùng giao dịch MySQL.

---

### 3.2 Nhóm Kênh bán & Ánh xạ SKU đa kênh

#### 4. `channels` — Kênh bán hàng mô phỏng & phí sàn
| Cột | Kiểu MySQL 8.0 | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | Mã kênh |
| `code` | `VARCHAR(30)` | `NOT NULL, UNIQUE` | Mã kênh (`shopee`, `lazada`, `tiktok`) |
| `name` | `VARCHAR(100)` | `NOT NULL` | Tên hiển thị (`Shopee`, `Lazada`, `TikTok Shop`) |
| `fee_rate` | `DECIMAL(5,2)` | `NOT NULL, DEFAULT 0.00, CHECK (fee_rate >= 0.00 AND fee_rate <= 100.00)` | Tỷ lệ phí sàn cấu hình (`%`) |
| `is_active` | `TINYINT(1)` | `NOT NULL, DEFAULT 1` | Trạng thái hoạt động của kênh |
| `created_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo (UTC) |
| `updated_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Thời điểm cập nhật (UTC) |

#### 5. `sku_channel_mappings` — Ánh xạ SKU kênh → SKU nội bộ
| Cột | Kiểu MySQL 8.0 | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | Mã bản ghi ánh xạ |
| `variant_id` | `INT UNSIGNED` | `NOT NULL, FK → product_variants(id)` | Biến thể nội bộ đích (`1:N` nhiều mã kênh về 1 biến thể) |
| `channel_id` | `INT UNSIGNED` | `NOT NULL, FK → channels(id)` | Kênh nguồn |
| `channel_sku_code` | `VARCHAR(120)` | `NOT NULL` | Mã SKU trên kênh |
| `is_active` | `TINYINT(1)` | `NOT NULL, DEFAULT 1` | Bật/tắt ánh xạ mà không xóa lịch sử |
| `created_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo (UTC) |
| `updated_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Thời điểm cập nhật (UTC) |

- **Ràng buộc duy nhất:** `UNIQUE uq_sku_mapping_channel_code (channel_id, channel_sku_code)`. Khi tạo mới cho cặp đã tồn tại nhưng `is_active = 0`, backend kích hoạt lại bản ghi đó; chỉ cập nhật ngược `variant_id` và `cost_price` cho các dòng `order_items` có **`variant_id IS NULL`** thuộc đơn đang `on_hold`.

#### 6. `unmapped_skus` — Hàng đợi SKU chưa ánh xạ
| Cột | Kiểu MySQL 8.0 | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | Mã bản ghi chờ xử lý |
| `channel_id` | `INT UNSIGNED` | `NOT NULL, FK → channels(id)` | Kênh phát sinh mã lạ |
| `channel_sku_code` | `VARCHAR(120)` | `NOT NULL` | Mã SKU kênh chưa có ánh xạ |
| `order_id` | `INT UNSIGNED` | `NOT NULL, FK → orders(id)` | Đơn hàng phát sinh |
| `status` | `ENUM('pending','mapped','ignored')` | `NOT NULL, DEFAULT 'pending'` | Trạng thái xử lý |
| `mapped_variant_id` | `INT UNSIGNED` | `NULL, FK → product_variants(id)` | Biến thể đích khi `status = 'mapped'` |
| `created_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm ghi nhận (UTC) |
| `resolved_at` | `DATETIME` | `NULL` | Thời điểm xử lý xong (UTC) |

- **Phạm vi xử lý (`POST /api/unmapped-skus/:id/resolve`):** Khi `action = 'map'`, hệ thống tạo/kích hoạt ánh xạ trong `sku_channel_mappings`, cập nhật toàn bộ bản ghi `status = 'pending'` cùng `(channel_id, channel_sku_code)` sang `'mapped'` và backfill `order_items` (`variant_id IS NULL` thuộc đơn `on_hold`). Khi `action = 'ignore'`, hệ thống **chỉ** chuyển riêng bản ghi `:id` được chỉ định sang `'ignored'` (ghi `resolved_at`), không tạo ánh xạ mới và không ảnh hưởng tới các bản ghi của đơn khác.

---

### 3.3 Nhóm Đơn hàng & Tiếp nhận Webhook

#### 7. `orders` — Đơn hàng tập trung đa kênh
| Cột | Kiểu MySQL 8.0 | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | Mã đơn nội bộ |
| `channel_order_id` | `VARCHAR(100)` | `NOT NULL` | Mã đơn gốc trên kênh bán |
| `channel_id` | `INT UNSIGNED` | `NOT NULL, FK → channels(id)` | Kênh nguồn |
| `status` | `ENUM('pending','confirmed','on_hold','ready_to_ship','in_batch','picking','packed','handed_over')` | `NOT NULL, DEFAULT 'pending'` | Trạng thái xử lý kho nội bộ (cô lập với `channel_status`) |
| `channel_status` | `VARCHAR(60)` | `NOT NULL` | Trạng thái gốc từ kênh bán |
| `channel_status_at` | `DATETIME` | `NOT NULL` | Thời điểm trạng thái nguồn mới nhất (UTC) |
| `hold_reason` | `VARCHAR(40)` | `NULL` | Lý do tạm giữ: `unmapped_sku` hoặc `insufficient_stock` |
| `handed_over_at` | `DATETIME` | `NULL` | Thời điểm bàn giao vận chuyển (UTC), dùng lọc báo cáo `UTC+7` |
| `fee_rate_snapshot` | `DECIMAL(5,2)` | `NULL, CHECK (fee_rate_snapshot IS NULL OR (fee_rate_snapshot >= 0.00 AND fee_rate_snapshot <= 100.00))` | Tỷ lệ phí sàn (`%`) chụp tại lúc bàn giao |
| `shipping_carrier` | `VARCHAR(80)` | `NOT NULL` | Hãng vận chuyển (tiêu chí gom đợt cố định) |
| `buyer_name` | `VARCHAR(150)` | `NOT NULL` | Tên người nhận |
| `buyer_phone` | `VARCHAR(30)` | `NOT NULL` | Số điện thoại người nhận |
| `buyer_address` | `TEXT` | `NOT NULL` | Địa chỉ giao hàng |
| `total_amount` | `DECIMAL(12,0)` | `NOT NULL, CHECK (total_amount >= 0)` | Tổng tiền đơn từ kênh (tham chiếu) |
| `raw_payload` | `LONGTEXT` | `NOT NULL` | JSON gốc từ bộ mô phỏng |
| `batch_id` | `INT UNSIGNED` | `NULL, FK → batches(id)` | Đợt xuất hiện tại (`NULL` khi chưa gom; 1 đơn tối đa 1 đợt) |
| `channel_created_at` | `DATETIME` | `NOT NULL` | Thời điểm tạo đơn trên kênh (UTC) |
| `created_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm tiếp nhận (UTC) |
| `updated_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Thời điểm cập nhật (UTC) |

- **Ràng buộc chống trùng đơn:** `UNIQUE uq_orders_channel_order (channel_id, channel_order_id)`.

#### 8. `order_items` — Dòng hàng trong đơn
| Cột | Kiểu MySQL 8.0 | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | Mã dòng hàng |
| `order_id` | `INT UNSIGNED` | `NOT NULL, FK → orders(id)` | Đơn hàng cha |
| `variant_id` | `INT UNSIGNED` | `NULL, FK → product_variants(id)` | Biến thể nội bộ (`NULL` nếu chưa ánh xạ) |
| `channel_sku_code` | `VARCHAR(120)` | `NOT NULL` | Mã SKU gốc từ kênh |
| `item_name` | `VARCHAR(255)` | `NOT NULL` | Tên hàng nhận từ kênh (snapshot) |
| `quantity` | `INT` | `NOT NULL, CHECK (quantity > 0)` | Số lượng mua |
| `unit_price` | `DECIMAL(12,0)` | `NOT NULL, CHECK (unit_price >= 0)` | Đơn giá bán trên kênh (VND) |
| `cost_price` | `DECIMAL(12,0)` | `NULL, CHECK (cost_price IS NULL OR cost_price >= 0)` | Giá vốn đơn vị snapshot lúc dòng hàng được ánh xạ lần đầu |
| `created_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo (UTC) |

#### 9. `order_status_logs` — Lịch sử thay đổi trạng thái đơn
| Cột | Kiểu MySQL 8.0 | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | Mã dòng lịch sử |
| `order_id` | `INT UNSIGNED` | `NOT NULL, FK → orders(id)` | Đơn hàng liên quan |
| `from_status` | `VARCHAR(30)` | `NULL` | Trạng thái trước (`NULL` khi tạo mới) |
| `to_status` | `VARCHAR(30)` | `NOT NULL` | Trạng thái sau |
| `changed_by` | `INT UNSIGNED` | `NULL, FK → users(id)` | Tài khoản thao tác (`NULL` nếu hệ thống tự động) |
| `note` | `TEXT` | `NULL` | Ghi chú / lý do chuyển trạng thái |
| `created_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm ghi nhận (UTC) |

#### 10. `webhook_events` — Khóa chống xử lý lặp sự kiện
| Cột | Kiểu MySQL 8.0 | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | Mã bản ghi |
| `channel_id` | `INT UNSIGNED` | `NOT NULL, FK → channels(id)` | Kênh gửi sự kiện |
| `event_id` | `VARCHAR(120)` | `NOT NULL` | Mã sự kiện duy nhất của kênh |
| `event_type` | `VARCHAR(40)` | `NOT NULL` | `ORDER_CREATED` hoặc `ORDER_STATUS_CHANGE` |
| `channel_order_id` | `VARCHAR(100)` | `NOT NULL` | Mã đơn kênh liên quan |
| `occurred_at` | `DATETIME` | `NOT NULL` | Thời điểm phát sinh sự kiện (UTC) |
| `processed_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm hoàn tất xử lý (UTC) |

- **Ràng buộc chống lặp sự kiện:** `UNIQUE uq_webhook_events_channel_event (channel_id, event_id)`. Ghi cùng giao dịch với mọi lượt xử lý trả `200`/`201` (`created`, `updated`, `duplicate_order`, `ignored_stale`); **không** ghi với lượt lỗi `400` hoặc `409 ORDER_NOT_FOUND` để simulator gửi lại được.

#### 11. `webhook_logs` — Nhật ký mọi lượt gọi webhook đã xác thực
| Cột | Kiểu MySQL 8.0 | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | Mã log (không dùng khóa duy nhất event để lưu đủ mọi lượt gọi lặp) |
| `channel_id` | `INT UNSIGNED` | `NOT NULL, FK → channels(id)` | Kênh gửi |
| `event_id` | `VARCHAR(120)` | `NULL` | Mã sự kiện (có thể `NULL` nếu payload lỗi) |
| `event_type` | `VARCHAR(40)` | `NULL` | Loại sự kiện |
| `channel_order_id` | `VARCHAR(100)` | `NULL` | Mã đơn kênh |
| `request_payload` | `LONGTEXT` | `NOT NULL` | Toàn văn payload nhận vào |
| `result` | `ENUM('created','updated','duplicate_event','duplicate_order','ignored_stale','order_not_found','error')` | `NOT NULL` | Kết quả xử lý |
| `error_message` | `TEXT` | `NULL` | Mô tả lỗi khi `result` là `error` hoặc `order_not_found` |
| `created_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm tiếp nhận (UTC) |

---

### 3.4 Nhóm Tồn kho một kho & Đợt xuất kho

#### 12. `inventory` — Số dư tồn kho một kho (`1:1` theo biến thể)
| Cột | Kiểu MySQL 8.0 | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | Mã bản ghi tồn |
| `variant_id` | `INT UNSIGNED` | `NOT NULL, UNIQUE, FK → product_variants(id)` | Quan hệ `1:1` với biến thể nội bộ |
| `on_hand` | `INT` | `NOT NULL, DEFAULT 0, CHECK (on_hand >= 0)` | Số lượng thực tế trong kho |
| `reserved` | `INT` | `NOT NULL, DEFAULT 0, CHECK (reserved >= 0)` | Số lượng đang giữ cho đơn chưa bàn giao |
| `available` | `INT` | `GENERATED ALWAYS AS (on_hand - reserved) STORED` | Tồn khả dụng tự động tính toán |
| `updated_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Thời điểm biến động cuối (UTC) |

- **Ràng buộc mức bảng:** `CONSTRAINT chk_inventory_on_hand_ge_reserved CHECK (on_hand >= reserved)` bảo đảm không bao giờ tồn tại số dư khả dụng âm ở tầng CSDL.

#### 13. `inventory_transactions` — Sổ cái biến động tồn kho
| Cột | Kiểu MySQL 8.0 | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | Mã giao dịch tồn kho |
| `variant_id` | `INT UNSIGNED` | `NOT NULL, FK → product_variants(id)` | Biến thể biến động |
| `type` | `ENUM('stock_in','reserve','commit','adjustment')` | `NOT NULL` | Loại giao dịch |
| `quantity_change` | `INT` | `NOT NULL` | Số lượng biến động theo quy ước dấu bên dưới |
| `on_hand_after` | `INT` | `NOT NULL, CHECK (on_hand_after >= 0)` | Snapshot `on_hand` sau giao dịch |
| `reserved_after` | `INT` | `NOT NULL, CHECK (reserved_after >= 0)` | Snapshot `reserved` sau giao dịch |
| `available_after` | `INT` | `NOT NULL, CHECK (available_after >= 0)` | Snapshot `available` sau giao dịch |
| `reason` | `VARCHAR(255)` | `NOT NULL` | Lý do nhập/kiểm kê/giữ/trừ tồn |
| `reference_id` | `INT UNSIGNED` | `NULL` | ID đơn hàng (`order_id`) hoặc đợt xuất (`batch_id`) |
| `reference_type` | `ENUM('order','batch','manual')` | `NOT NULL` | Loại chứng từ tham chiếu |
| `created_by` | `INT UNSIGNED` | `NULL, FK → users(id)` | Người thao tác (`NULL` nếu hệ thống tự động) |
| `created_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm ghi sổ (UTC) |

- **Quy ước chứng từ tham chiếu (`reference_type` / `reference_id`):** Khi `reference_type = 'manual'` (nhập kho thủ công, kiểm kê) thì `reference_id IS NULL`; khi `reference_type IN ('order','batch')` thì `reference_id IS NOT NULL` và trỏ đúng tới `orders.id` hoặc `batches.id` tương ứng.
- **Quy ước dấu `quantity_change` bắt buộc:**
  - `stock_in`: **dương (`+q`)** — tăng `on_hand` và `available`, giữ nguyên `reserved`.
  - `reserve`: **dương (`+q`)** — lượng mới giữ thêm vào `reserved` (`on_hand` giữ nguyên, `available` giảm `-q`).
  - `commit`: **âm (`-q`)** — trừ đồng thời `on_hand` và `reserved` đúng 1 lần khi bàn giao (`available` giữ nguyên).
  - `adjustment`: **`new_on_hand - old_on_hand`** (dương, âm hoặc `0`; `reserved` giữ nguyên).

#### 14. `batches` — Đợt xuất kho theo hãng vận chuyển
| Cột | Kiểu MySQL 8.0 | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | Mã đợt xuất |
| `batch_code` | `VARCHAR(40)` | `NOT NULL, UNIQUE` | Mã đợt duy nhất (`BATCH-YYYYMMDD-NNN`) |
| `shipping_carrier` | `VARCHAR(80)` | `NOT NULL` | Hãng vận chuyển cố định của đợt |
| `status` | `ENUM('created','picking','packing','packed','handed_over')` | `NOT NULL, DEFAULT 'created'` | Trạng thái 5 bước tuần tự |
| `total_orders` | `INT` | `NOT NULL, CHECK (total_orders > 0)` | Tổng số đơn được gom trong đợt |
| `created_by` | `INT UNSIGNED` | `NOT NULL, FK → users(id)` | Người tạo đợt |
| `picking_started_by` | `INT UNSIGNED` | `NULL, FK → users(id)` | Người bắt đầu nhặt |
| `picked_by` | `INT UNSIGNED` | `NULL, FK → users(id)` | Người hoàn tất nhặt (`picking → packing`) |
| `packed_by` | `INT UNSIGNED` | `NULL, FK → users(id)` | Người xác nhận đóng gói xong (`packing → packed`) |
| `handed_over_by` | `INT UNSIGNED` | `NULL, FK → users(id)` | Người xác nhận bàn giao (`packed → handed_over`) |
| `picking_started_at` | `DATETIME` | `NULL` | Thời điểm bắt đầu nhặt (UTC) |
| `picked_at` | `DATETIME` | `NULL` | Thời điểm nhặt xong (UTC) |
| `packed_at` | `DATETIME` | `NULL` | Thời điểm đóng gói xong (UTC) |
| `handed_over_at` | `DATETIME` | `NULL` | Thời điểm bàn giao (UTC) |
| `created_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo đợt (UTC) |
| `updated_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Thời điểm cập nhật (UTC) |

#### 15. `batch_pick_items` — Phiếu nhặt tổng hợp theo SKU nội bộ
| Cột | Kiểu MySQL 8.0 | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | Mã dòng phiếu nhặt |
| `batch_id` | `INT UNSIGNED` | `NOT NULL, FK → batches(id)` | Đợt xuất cha |
| `variant_id` | `INT UNSIGNED` | `NOT NULL, FK → product_variants(id)` | Biến thể nội bộ (lấy mã `sku` qua `JOIN`, không lưu lặp) |
| `total_quantity` | `INT` | `NOT NULL, CHECK (total_quantity > 0)` | Tổng số lượng cộng dồn từ mọi đơn trong đợt |
| `picked_quantity` | `INT` | `NOT NULL, DEFAULT 0, CHECK (picked_quantity >= 0)` | Số lượng tuyệt đối đã nhặt |

- **Ràng buộc mức bảng:** `UNIQUE uq_batch_pick_variant (batch_id, variant_id)` và `CONSTRAINT chk_batch_pick_qty CHECK (picked_quantity <= total_quantity)`.

### 3.5 Thứ tự khởi tạo bảng vật lý (DDL Creation Order — Đồ thị FK không vòng lặp)

Đồ thị khóa ngoại của 15 bảng là một DAG (0 vòng lặp), phục vụ viết script migration SQL ở Tuần 7 theo đúng thứ tự 4 tầng sau:

| Tầng khởi tạo | Danh sách bảng | Phụ thuộc khóa ngoại (`FK`) |
|---|---|---|
| **Tầng 1 (Gốc)** | `users`, `products`, `channels` | Không có khóa ngoại |
| **Tầng 2** | `product_variants`, `batches`, `webhook_events`, `webhook_logs` | Chỉ tham chiếu Tầng 1 |
| **Tầng 3** | `sku_channel_mappings`, `inventory`, `inventory_transactions`, `batch_pick_items`, `orders` | Chỉ tham chiếu Tầng 1–2 |
| **Tầng 4 (Lá)** | `order_items`, `order_status_logs`, `unmapped_skus` | Tham chiếu Tầng 1–3 |

---

## 4. Chiến lược chỉ mục (`INDEX`) phục vụ vận hành và báo cáo (`NFR-11 ≤ 3s`)

| Tên chỉ mục | Bảng & Cột | Mục đích truy vấn tối ưu |
|---|---|---|
| `idx_products_category_active` | `products (is_active, category)` | Lọc danh mục sản phẩm đang bán |
| `idx_variants_product_active` | `product_variants (product_id, is_active)` | Tải danh sách biến thể theo sản phẩm |
| `idx_sku_map_variant` | `sku_channel_mappings (variant_id, is_active)` | Tra cứu các mã kênh gắn với 1 SKU nội bộ |
| `idx_unmapped_lookup` | `unmapped_skus (status, channel_id, channel_sku_code)` | Lọc `status=pending` và cập nhật hàng loạt khi `resolve` |
| `idx_orders_status_carrier` | `orders (status, shipping_carrier, batch_id)` | Lọc đơn `ready_to_ship` cùng hãng chưa vào đợt khi gom đợt |
| `idx_orders_handed_over_report` | `orders (status, handed_over_at, channel_id)` | Lọc báo cáo đơn `handed_over` theo khoảng ngày `UTC+7` |
| `idx_orders_batch_id` | `orders (batch_id)` | Tải toàn bộ đơn trong một đợt xuất và cập nhật đồng loạt |
| `idx_order_items_order_variant` | `order_items (order_id, variant_id)` | Tính báo cáo theo sản phẩm & cộng gộp phiếu nhặt |
| `idx_order_items_backfill` | `order_items (variant_id, channel_sku_code)` | Tìm nhanh dòng chưa gắn SKU (`variant_id IS NULL`) để backfill |
| `idx_order_logs_order_created` | `order_status_logs (order_id, created_at)` | Hiển thị lịch sử đơn theo trình tự thời gian |
| `idx_webhook_logs_filter` | `webhook_logs (channel_id, result, created_at)` | Lọc nhật ký webhook trên màn hình quản trị |
| `idx_inv_tx_variant_created` | `inventory_transactions (variant_id, created_at)` | Tra cứu sổ cái biến động tồn kho 1 SKU |
| `idx_batches_status_carrier` | `batches (status, shipping_carrier, created_at)` | Lọc danh sách đợt xuất trên Web và Android |

---

## 5. Kiểm chứng chuẩn hóa 3NF / BCNF (Đối chiếu học phần `CSDL` Bài 3 & Bài 5)

| Mức chuẩn / Quy tắc | Áp dụng và chứng minh trong thiết kế BatchDock |
|---|---|
| **Không tạo thực thể cho đối tượng đơn nhất** (`CSDL` Bài 3, tr. 16) | Hệ thống theo phạm vi H01 chỉ quản lý **1 kho duy nhất**, vì vậy không tạo bảng thừa `warehouses` (tránh cột hằng số lặp lại ở `inventory` và `inventory_transactions`). |
| **Đạt 1NF (thuộc tính nguyên tố)** | Mọi cột lưu giá trị đơn trị; danh sách dòng hàng tách riêng bảng `order_items`, danh sách SKU nhặt tách riêng bảng `batch_pick_items`; `attributes_json` chỉ chứa metadata mô tả phụ không tham gia khóa hay tính toán. |
| **Đạt 2NF (không phụ thuộc bộ phận)** | Các bảng tách quan hệ `M:N` (`sku_channel_mappings`, `order_items`, `batch_pick_items`) đều có khóa chính nguyên tố `id` và cặp `UNIQUE` tự nhiên rõ ràng; mọi cột không khóa phụ thuộc đầy đủ vào toàn bộ khóa. |
| **Đạt 3NF / BCNF (không phụ thuộc bắc cầu)** (`CSDL` Bài 5, Mục 5.2 tr. 3–4) | Không lưu dư thừa thuộc tính của bảng cha trong bảng con (VD: không lưu lặp `sku`/`variant_name` trong `batch_pick_items` hay `inventory`, không lưu `channel_name` trong `orders` — luôn lấy qua `JOIN`). |
| **Phân biệt thuộc tính lịch sử (Snapshot) không vi phạm 3NF** (`CSDL` Bài 1, tr. 3–6) | Các cột `order_items.cost_price` (chụp lúc ánh xạ lần đầu), `order_items.item_name`, `orders.fee_rate_snapshot` (chụp lúc bàn giao) và `inventory_transactions.*_after` ghi lại **giá trị tại thời điểm sự kiện**, không phụ thuộc vào giá trị hiện tại của `product_variants`/`channels`, do đó thuộc phụ thuộc hàm trực tiếp vào khóa chính giao dịch và giữ nguyên số liệu báo cáo lịch sử khi thay đổi giá vốn hoặc phí sàn sau bàn giao. |

---

## 6. Nguồn dữ liệu tính báo cáo lợi nhuận ước tính

| Thành phần | Công thức & Nguồn cột | Ràng buộc tính toán (`PPLLT` Bài 5, tr. 7–10) |
|---|---|---|
| **Tập đơn hợp lệ** | `orders.status = 'handed_over'` và `orders.handed_over_at` nằm trong `[from 00:00:00+07:00, to 23:59:59.999+07:00]` | Lọc trước trên tập đơn đã bàn giao |
| **Doanh thu dòng (`R_i`)** | `order_items.unit_price × order_items.quantity` | Số nguyên VND (`DECIMAL(12,0)`) |
| **Giá vốn dòng (`C_i`)** | `order_items.cost_price × order_items.quantity` | Lấy giá vốn đã snapshot trên dòng hàng |
| **Phí sàn ước tính dòng (`F_i`)** | `ROUND(R_i × orders.fee_rate_snapshot / 100, 0)` | Làm tròn từng dòng đến đồng (`ROUND_HALF_UP`, lẻ `0,5` làm tròn lên) trước khi `SUM` |
| **Lợi nhuận ước tính (`P`)** | `SUM(R_i) − SUM(C_i) − SUM(F_i)` | Báo cáo theo sản phẩm dùng `COUNT(DISTINCT orders.id)` để đếm mỗi đơn tối đa 1 lần |

Xem quy tắc đầy đủ và ví dụ kiểm chứng `6,5%` tại [business-flow.md](business-flow.md#7-quy-tắc-báo-cáo-lợi-nhuận-ước-tính) và [requirements.md](requirements.md#5-quy-tắc-tính-doanh-thu-giá-vốn-phí-sàn-và-lợi-nhuận-ước-tính).

---

## 7. Ràng buộc toàn vẹn nghiệp vụ cốt lõi (Tổng hợp kiểm thử Tuần 7–9)

1. `UNIQUE(orders.channel_id, orders.channel_order_id)` — chống nhập trùng đơn trên cùng kênh.
2. `UNIQUE(webhook_events.channel_id, webhook_events.event_id)` — chống xử lý lặp cùng sự kiện webhook.
3. `UNIQUE(sku_channel_mappings.channel_id, sku_channel_mappings.channel_sku_code)` — mỗi cặp kênh + mã SKU kênh chỉ ánh xạ về duy nhất một biến thể nội bộ.
4. `UNIQUE(product_variants.sku)` — mã SKU nội bộ duy nhất toàn hệ thống.
5. `UNIQUE(inventory.variant_id)` + `CHECK (on_hand >= reserved)` + `GENERATED ALWAYS AS (on_hand - reserved) STORED` — bảo vệ tuyệt đối số dư một kho.
6. `UNIQUE(batch_pick_items.batch_id, batch_pick_items.variant_id)` + `CHECK (picked_quantity >= 0 AND picked_quantity <= total_quantity)` — bảo vệ phiếu nhặt tổng hợp.
7. Khóa dòng theo thứ tự `variant_id` tăng dần (`SELECT ... FOR UPDATE`) trong giao dịch MySQL khi giữ tồn (`UC-09`, `UC-13`), kiểm kê (`UC-16`), gom đợt (`UC-17`) và bàn giao trừ tồn (`UC-18`) để tránh deadlock và chống trừ tồn hai lần.
