# ERD (Bản 1) — Hệ thống quản lý đơn hàng đa kênh và gom đơn xuất kho

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    users {
        int id PK
        varchar username UK
        varchar email UK
        varchar password_hash
        enum role "owner | staff"
        varchar full_name
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    products {
        int id PK
        varchar name
        text description
        varchar category
        varchar image_url
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    product_variants {
        int id PK
        int product_id FK
        varchar sku "SKU nội bộ, UNIQUE"
        varchar variant_name "VD: Đỏ - XL"
        varchar attributes_json "JSON: size, color..."
        decimal(12_0) sale_price "Giá bán (VND)"
        decimal(12_0) cost_price "Giá vốn (VND)"
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    channels {
        int id PK
        varchar code UK "shopee | lazada | tiktok"
        varchar name
        decimal(5_2) fee_rate "Tỷ lệ phí sàn (%)"
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    sku_channel_mappings {
        int id PK
        int variant_id FK
        int channel_id FK
        varchar channel_sku_code "Mã SKU trên kênh"
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    unmapped_skus {
        int id PK
        int channel_id FK
        varchar channel_sku_code
        int order_id FK "Đơn liên quan"
        varchar status "pending | mapped | ignored"
        int mapped_variant_id FK "Nullable, khi mapped"
        datetime created_at
        datetime resolved_at
    }

    orders {
        int id PK
        varchar channel_order_id "Mã đơn trên kênh"
        int channel_id FK
        enum status "pending|confirmed|on_hold|ready_to_ship|in_batch|picking|packed|handed_over"
        varchar channel_status "Trạng thái gốc do kênh gửi"
        datetime channel_status_at "Thời điểm của trạng thái nguồn"
        varchar hold_reason "Nullable, unmapped_sku hoặc insufficient_stock"
        datetime handed_over_at "Nullable, dùng lọc báo cáo"
        decimal(5_2) fee_rate_snapshot "Nullable, phần trăm phí lúc bàn giao"
        varchar shipping_carrier "Hãng vận chuyển"
        varchar buyer_name
        varchar buyer_phone
        text buyer_address
        decimal(12_0) total_amount "Tổng tiền đơn từ kênh (tham chiếu)"
        text raw_payload "Payload gốc từ kênh"
        int batch_id FK "Nullable"
        datetime channel_created_at "Thời gian đơn trên kênh"
        datetime created_at
        datetime updated_at
    }

    order_items {
        int id PK
        int order_id FK
        int variant_id FK "Nullable nếu chưa mapped"
        varchar channel_sku_code "Mã SKU gốc từ kênh"
        varchar item_name
        int quantity
        decimal(12_0) unit_price "Giá bán trên kênh (VND)"
        decimal(12_0) cost_price "Nullable, giá vốn snapshot lúc ánh xạ"
        datetime created_at
    }

    order_status_logs {
        int id PK
        int order_id FK
        varchar from_status
        varchar to_status
        int changed_by FK "Nullable nếu hệ thống thao tác"
        text note
        datetime created_at
    }

    webhook_events {
        int id PK
        int channel_id FK
        varchar event_id
        varchar event_type
        varchar channel_order_id
        datetime occurred_at
        datetime processed_at
    }

    webhook_logs {
        int id PK
        int channel_id FK
        varchar event_id "Nullable nếu payload thiếu mã sự kiện"
        varchar event_type "Nullable, ORDER_CREATED | ORDER_STATUS_CHANGE"
        varchar channel_order_id "Nullable nếu payload lỗi"
        text request_payload
        varchar result "created | updated | duplicate_event | duplicate_order | ignored_stale | order_not_found | error"
        text error_message
        datetime created_at
    }

    inventory {
        int id PK
        int variant_id FK "UNIQUE"
        int on_hand "Tồn thực tế"
        int reserved "Đã giữ cho đơn"
        int available "GENERATED ALWAYS AS (on_hand - reserved)"
        datetime updated_at
    }

    inventory_transactions {
        int id PK
        int variant_id FK
        enum type "stock_in|reserve|commit|adjustment"
        int quantity_change "stock_in (+q), reserve (+q giữ thêm), commit (-q), adjustment (new - old)"
        int on_hand_after
        int reserved_after
        int available_after
        varchar reason
        int reference_id "order_id hoặc batch_id"
        varchar reference_type "order | batch | manual"
        int created_by FK "Nullable nếu hệ thống thao tác"
        datetime created_at
    }

    batches {
        int id PK
        varchar batch_code UK
        varchar shipping_carrier
        enum status "created|picking|packing|packed|handed_over"
        int total_orders
        int created_by FK
        int picking_started_by FK "Nullable"
        int picked_by FK "Nullable"
        int packed_by FK "Nullable"
        int handed_over_by FK "Nullable"
        datetime picking_started_at
        datetime picked_at
        datetime packed_at
        datetime handed_over_at
        datetime created_at
        datetime updated_at
    }

    batch_pick_items {
        int id PK
        int batch_id FK
        int variant_id FK
        int total_quantity "Tổng từ tất cả đơn trong batch"
        int picked_quantity "Đã nhặt"
    }

    products ||--o{ product_variants : "has"
    product_variants ||--o{ sku_channel_mappings : "mapped to channels"
    channels ||--o{ sku_channel_mappings : "has mappings"
    channels ||--o{ unmapped_skus : "has unmapped"
    channels ||--o{ orders : "source of"
    orders ||--o{ order_items : "contains"
    orders ||--o{ order_status_logs : "history"
    orders }o--o| batches : "grouped in"
    product_variants ||--|| inventory : "stock (auto-created 0/0/0)"
    product_variants ||--o{ inventory_transactions : "movements"
    batches ||--o{ batch_pick_items : "pick list"
    product_variants ||--o{ batch_pick_items : "picked"
    users ||--o{ order_status_logs : "changed by"
    users ||--o{ inventory_transactions : "created by"
    users ||--o{ batches : "created/processed by"
    channels ||--o{ webhook_events : "processed events"
    channels ||--o{ webhook_logs : "logs"
    order_items }o--o| product_variants : "mapped to"
    unmapped_skus }o--o| orders : "from order"
    unmapped_skus }o--o| product_variants : "resolved to"
```

## 2. Mô tả bảng và trường quan trọng

### `users` — Tài khoản người dùng
- `role`: `owner` (Chủ cửa hàng) hoặc `staff` (Nhân viên).
- Seed 2 tài khoản mẫu.

### `products` / `product_variants` — Sản phẩm và biến thể
- Mỗi product có nhiều variant.
- `sku` ở variant là mã SKU nội bộ (UNIQUE).
- `sale_price`: giá bán mặc định; `cost_price`: giá vốn để tính lợi nhuận.

### `channels` — Kênh bán hàng mô phỏng
- 3 kênh: Shopee, Lazada, TikTok Shop.
- `fee_rate`: tỷ lệ phí sàn (%), dùng tính lợi nhuận ước tính. Chủ CH cấu hình.

### `sku_channel_mappings` — Ánh xạ SKU kênh → nội bộ
- Mỗi kênh có mã SKU riêng, mapping về `product_variants.id`.
- UNIQUE constraint: `(channel_id, channel_sku_code)`.
- `is_active`: cho phép tắt mapping mà không xóa.

### `unmapped_skus` — SKU chưa ánh xạ
- Khi nhận đơn có SKU kênh chưa mapping, lưu vào đây.
- Nhân viên vào xử lý: tạo mapping → cập nhật `status = mapped`.

### `orders` — Đơn hàng
- `channel_order_id` + `channel_id` = UNIQUE (chống trùng).
- `status`: theo máy trạng thái (xem business-flow.md).
- `raw_payload`: lưu nguyên payload gốc từ kênh.
- `batch_id`: NULL khi chưa gom, gán khi vào đợt xuất.

### `order_items` — Dòng hàng trong đơn
- `variant_id`: nullable khi SKU chưa mapped.
- `channel_sku_code`: mã gốc từ kênh, luôn lưu.
- `cost_price` lấy từ biến thể lúc dòng hàng được ánh xạ lần đầu. Dòng chưa ánh xạ để trống giá vốn.

### `order_status_logs` — Lịch sử thay đổi trạng thái đơn
- Mỗi lần chuyển trạng thái ghi 1 dòng: ai, khi nào, từ → sang.

### `webhook_events` và `webhook_logs`

- `webhook_events` nhận dạng các sự kiện đã xử lý theo cặp `(channel_id, event_id)`. Lưu bản ghi này trong cùng giao dịch với mọi lượt xử lý trả `200`/`201` (gồm `created`, `updated`, `duplicate_order`, `ignored_stale`). Các lượt lỗi `400` hoặc `409 ORDER_NOT_FOUND` không ghi vào bảng này để bộ mô phỏng có thể gửi lại sau khi nguyên nhân được khắc phục.
- `webhook_logs` ghi từng lượt gửi của simulator đã xác thực, kể cả trùng, lỗi và sự kiện cũ. Mỗi lượt có ID log riêng. Có thể để trống các trường trích từ payload nếu payload không hợp lệ.

### `inventory` — Tồn kho (1 kho, 1 dòng per SKU)
- Tự động khởi tạo bản ghi `(0, 0, 0)` trong cùng giao dịch khi tạo `product_variants` (quan hệ `1:1`).
- `on_hand`: hàng thực tế.
- `reserved`: hàng đã giữ cho đơn.
- `available`: cột tính toán tự động `GENERATED ALWAYS AS (on_hand - reserved) STORED`.

### `inventory_transactions` — Lịch sử biến động tồn
- `type`: nhập kho (`stock_in`), giữ hàng (`reserve`), trừ hàng khi bàn giao (`commit`) hoặc điều chỉnh kiểm kê (`adjustment`).
- Quy ước dấu của `quantity_change` (bắt buộc nhất quán với `on_hand_after`, `reserved_after`, `available_after`):
  - `stock_in`: **dương (`+q`)** — tăng `on_hand` và `available`, giữ nguyên `reserved`.
  - `reserve`: **dương (`+q`)** — biểu thị số lượng mới được giữ thêm vào `reserved` (`on_hand` giữ nguyên, `available` giảm `-q`).
  - `commit`: **âm (`-q`)** — trừ đồng thời `on_hand` và `reserved` khi bàn giao (`available` giữ nguyên).
  - `adjustment`: **`new_on_hand - old_on_hand`** (có thể dương, âm hoặc `0`; `reserved` giữ nguyên).
- `reference_id/reference_type`: liên kết đến đơn hoặc batch.

### `batches` — Đợt xuất kho
- `batch_code`: mã đợt duy nhất (auto-generate).
- `shipping_carrier`: hãng vận chuyển (gom cố định theo carrier).
- Lưu người và thời điểm bắt đầu nhặt, nhặt xong, đóng gói xong và bàn giao.

### `batch_pick_items` — Phiếu nhặt tổng hợp
- Gộp cùng `variant_id` từ tất cả đơn trong batch (mã `sku` lấy qua quan hệ với `product_variants`).
- `total_quantity`: tổng cần nhặt; `picked_quantity`: đã nhặt.

## 3. Quy tắc tính lợi nhuận — nguồn dữ liệu

| Thành phần | Nguồn | Bảng.Trường |
|---|---|---|
| Doanh thu | Tổng `unit_price × quantity` các dòng hàng đã bàn giao | `order_items.unit_price`, `order_items.quantity` |
| Giá vốn | Tổng `cost_price × quantity` | `order_items.cost_price`, `order_items.quantity` |
| Phí sàn ước tính | Cộng phí từng dòng `round(unit_price × quantity × fee_rate_snapshot / 100)` | `orders.fee_rate_snapshot`, lấy từ kênh lúc bàn giao |
| **Lợi nhuận** | **Doanh thu - Giá vốn - Phí sàn ước tính** | Tính toán |

Lọc tập đơn đã bàn giao bằng `orders.handed_over_at`. Số đơn theo sản phẩm đếm mã đơn khác nhau trong từng nhóm sản phẩm. Xem [quy tắc báo cáo](business-flow.md#7-quy-tắc-báo-cáo-lợi-nhuận-ước-tính).

## 4. Các ràng buộc quan trọng

1. `UNIQUE(orders.channel_id, orders.channel_order_id)` — chống trùng đơn.
2. `UNIQUE(sku_channel_mappings.channel_id, sku_channel_mappings.channel_sku_code)` — mapping duy nhất.
3. `UNIQUE(product_variants.sku)` — SKU nội bộ duy nhất.
4. `UNIQUE(inventory.variant_id)` — mỗi SKU 1 dòng tồn kho.
5. Khi giữ hàng, tổng số lượng từng SKU nội bộ của đơn phải nhỏ hơn hoặc bằng tồn khả dụng. Khi kiểm kê, `on_hand` mới phải lớn hơn hoặc bằng `reserved`.
6. Lúc tạo đợt, đơn phải có `batch_id IS NULL`, đang `ready_to_ship` và cùng hãng vận chuyển với đợt. Khóa các đơn liên quan trong giao dịch tạo đợt.
7. `UNIQUE(webhook_events.channel_id, webhook_events.event_id)` chặn xử lý lại sự kiện. Nhật ký lượt gửi không dùng khóa duy nhất này.
8. `UNIQUE(batch_pick_items.batch_id, batch_pick_items.variant_id)`. Số lượng đã nhặt nằm trong khoảng từ 0 đến tổng cần nhặt của dòng.
