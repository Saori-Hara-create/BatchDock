# Thiết kế Giao diện (Mockup) Web ReactJS & Android Kotlin — BatchDock

Tài liệu này là đầu ra chính thức phần **Thiết kế mockup giao diện (`PI 2.3` — 5% trọng số)** của **Tuần 6** theo đề cương `H01_DTC235180026_TRINH_VAN_CHINH_KTPMK22B.docx`, đi kèm 2 bản mockup HTML/CSS tương tác mở trực tiếp trên trình duyệt và bộ **11 ảnh PNG độ phân giải 2x** đã kiểm chứng trực quan:

- **Mockup tương tác Website quản trị ReactJS (`SCR-WEB-01A/01B, 02..07`, có nút chuyển vai trò `Owner / Staff`, tab `Nhật ký Webhook` và modal `<dialog>`):** [web-mockups.html](web-mockups.html)
- **Mockup tương tác Ứng dụng kho Android Kotlin (`SCR-AND-01..05`, chuẩn Material 3 / Jetpack Compose):** [android-mockups.html](android-mockups.html)

---

## 1. Hệ thống thiết kế thống nhất (Design System — BatchDock)

Áp dụng chuẩn giao diện vận hành kho **App Shell + Minimalism & Swiss Style** theo **bảng màu Xanh Mint (Mint Green)** (độ tương phản văn bản tối thiểu `4.5:1` đạt WCAG AA, không dùng emoji thay icon cấu trúc, toàn bộ dùng icon SVG nét đồng đều `1.75–2px`):

| Nhóm quy chuẩn | Giá trị áp dụng trên Web ReactJS & Android Kotlin | Căn cứ áp dụng |
|---|---|---|
| **Bảng màu Xanh Mint nền & hành động** | Sidebar / khung tối `#062F28`, nền `#F0FAF7`, thẻ `#FFFFFF` (`border #CDEAE0`), hành động chính `#0F766E` (`hover #115E59`, độ tương phản `5.47:1`), điểm nhấn mint tươi `#2DD4BF` / `#CCFBF1` | Thống nhất nhận diện xanh mint trên 2 nền tảng, đọc rõ bảng số liệu và đạt chuẩn tương phản WCAG AA |
| **Bảng màu trạng thái (luôn kèm nhãn chữ)** | Sẵn sàng / Hoàn tất `#166534` (`#DCFCE7`); Tạm giữ / Đang nhặt `#92400E` (`#FEF3C7`); Đóng gói / Thông tin `#115E59` (`#CCFBF1`); Lỗi / Chặn `409` `#991B1B` (`#FEE2E2`) | Không truyền trạng thái chỉ bằng màu sắc |
| **Kiểu chữ & số liệu** | `Inter` / `Segoe UI` / `Roboto` (hỗ trợ đủ dấu tiếng Việt); `JetBrains Mono` (`tabular-nums`) cho SKU, mã đơn, mã đợt và số tiền VND | Dễ đối chiếu cột số tiền và mã SKU |
| **Màn hình & vùng chạm** | Web: desktop tối thiểu `1280×720` đến `1440×900` (`NFR-06`), bảng có `thead` cố định & cuộn bàn phím (`tabindex="0"`); Android: vùng chạm nút/ô nhập tối thiểu **`≥ 48dp`**, thanh điều hướng đáy 4 tab | `NFR-06`, `NFR-07`, `NFR-08` và chuẩn thao tác tay tại kho |

---

## 2. Bộ Mockup Website Quản trị ReactJS (`SCR-WEB-01A/01B`, `SCR-WEB-02..07`)

### 2.1 `SCR-WEB-01A` — Đăng nhập JWT độc lập ngoài App Shell (`UC-01` · Public)
![Mockup SCR-WEB-01A Đăng nhập hệ thống](images/scr-web-01a-dang-nhap.png)
*Hình 3.6: Mockup màn hình `SCR-WEB-01A` — Đăng nhập JWT độc lập ngoài App Shell (`UC-01`).*

### 2.2 `SCR-WEB-01B` — Quản trị tài khoản nhân viên trong App Shell (`UC-02` · `G1` · Chỉ Owner)
![Mockup SCR-WEB-01B Quản lý tài khoản nhân viên](images/scr-web-01b-quan-ly-nhan-vien.png)
*Hình 3.7: Mockup màn hình `SCR-WEB-01B` — Quản trị tài khoản nhân viên dành riêng cho Chủ cửa hàng (`UC-02`).*

### 2.3 `SCR-WEB-02` — Quản lý Sản phẩm, Biến thể SKU & Kênh bán / Phí sàn (`UC-03`, `UC-04`, `UC-05`)
![Mockup SCR-WEB-02 Sản phẩm, biến thể và kênh bán](images/scr-web-02-san-pham-va-kenh-ban.png)
*Hình 3.8: Mockup màn hình `SCR-WEB-02` — Quản lý sản phẩm, biến thể SKU nội bộ và cấu hình tỷ lệ phí sàn (`UC-03..UC-05`).*

### 2.4 `SCR-WEB-03` — Ánh xạ SKU đa kênh & Xử lý SKU chưa ánh xạ (`UC-06`, `UC-07`, `UC-08` · `G2`)
![Mockup SCR-WEB-03 Ánh xạ SKU và hàng đợi SKU lạ](images/scr-web-03-anh-xa-sku.png)
*Hình 3.9: Mockup màn hình `SCR-WEB-03` — Bảng ánh xạ SKU đa kênh `1:N` và hàng đợi SKU chưa ánh xạ (`UC-06..UC-08`).*

### 2.5 `SCR-WEB-04` — Danh sách & Chi tiết Đơn hàng tập trung (`UC-12`, `UC-13`) và Tab Nhật ký Webhook (`UC-11` · Chỉ Owner)
![Mockup SCR-WEB-04 Danh sách và chi tiết đơn hàng đa kênh](images/scr-web-04-don-hang-da-kenh.png)
*Hình 3.10: Mockup màn hình `SCR-WEB-04` — Danh sách và chi tiết đơn hàng đa kênh tập trung (`UC-12`, `UC-13`).*

![Mockup SCR-WEB-04B Tab Nhật ký Webhook dành cho Chủ cửa hàng](images/scr-web-04b-nhat-ky-webhook.png)
*Hình 3.11: Mockup màn hình `SCR-WEB-04` (Tab Nhật ký Webhook) — Tra cứu lịch sử tiếp nhận webhook (`UC-11`, chỉ `Owner`).*

### 2.6 `SCR-WEB-05` — Quản lý Tồn kho một kho & Sổ cái biến động (`UC-14`, `UC-15`, `UC-16`)
![Mockup SCR-WEB-05 Tồn kho một kho và sổ cái](images/scr-web-05-ton-kho-mot-kho.png)
*Hình 3.12: Mockup màn hình `SCR-WEB-05` — Số dư tồn kho một kho (`10 / 5 / 5`) và sổ cái biến động (`UC-14..UC-16`).*

### 2.7 `SCR-WEB-06` — Gom đơn theo hãng vận chuyển, Đợt xuất & Phiếu nhặt (`UC-17`, `UC-18`)
![Mockup SCR-WEB-06 Gom đơn và quản lý đợt xuất](images/scr-web-06-gom-don-va-dot-xuat.png)
*Hình 3.13: Mockup màn hình `SCR-WEB-06` — Gom đơn theo hãng vận chuyển, phiếu nhặt tổng hợp và tiến độ 5 bước (`UC-17`, `UC-18`).*

### 2.8 `SCR-WEB-07` — Báo cáo Doanh thu, Phí sàn & Lợi nhuận ước tính (`UC-19`, `UC-20` · `G3`)
![Mockup SCR-WEB-07 Báo cáo doanh thu và lợi nhuận ước tính](images/scr-web-07-bao-cao-loi-nhuan.png)
*Hình 3.14: Mockup màn hình `SCR-WEB-07` — Báo cáo doanh thu, giá vốn, phí sàn và lợi nhuận ước tính (`UC-19`, `UC-20`).*

> **Phân quyền trên `SCR-WEB-07`:** Khi mở [web-mockups.html](web-mockups.html) và chuyển vai trò sang **`Staff`**, toàn bộ 4 thẻ tài chính, cột doanh thu/giá vốn/phí/lợi nhuận và biểu đồ tự động ẩn đi, chỉ hiển thị bảng thống kê số đơn đã bàn giao theo kênh (`UC-19`, `GET /api/reports/order-count`) đúng theo giả định `G3`.

---

## 3. Bộ Mockup Ứng dụng Kho Android Kotlin (`SCR-AND-01..05` · Ranh giới `G4`)

### 3.1 Nhóm màn hình Đăng nhập (`SCR-AND-01`), Đơn hàng & Kiểm tra lại (`SCR-AND-02`), Tồn kho & Nhập kho (`SCR-AND-03`)
![Mockup Android SCR-AND-01 đến SCR-AND-03](images/scr-and-01-03-dang-nhap-don-ton-kho.png)
*Hình 3.15: Mockup ứng dụng Android Kotlin — Các màn hình `SCR-AND-01`, `SCR-AND-02` và `SCR-AND-03`.*

### 3.2 Nhóm màn hình Phiếu nhặt & Tiến độ Đợt xuất (`SCR-AND-04` — Trọng tâm kho) và Tra cứu SKU chỉ xem (`SCR-AND-05`)
![Mockup Android SCR-AND-04 và SCR-AND-05](images/scr-and-04-05-dot-xuat-va-tra-sku.png)
*Hình 3.16: Mockup ứng dụng Android Kotlin — Các màn hình `SCR-AND-04` (phiếu nhặt & tiến độ đợt xuất) và `SCR-AND-05` (tra cứu SKU chỉ xem).*

### Ranh giới chức năng Quan sát vs Cập nhật giữa Web và Android (`G4`)
- **Chỉ có trên Web ReactJS:** Quản lý nhân viên (`UC-02`), CRUD sản phẩm/biến thể/giá vốn (`UC-03`), cấu hình kênh & tỷ lệ phí sàn (`UC-05`), tạo/sửa/resolve ánh xạ SKU (`UC-07`, `UC-08`), nhật ký webhook (`UC-11`), kiểm kê điều chỉnh tồn (`UC-16`), chọn đơn gom đợt xuất (`UC-17`), và toàn bộ báo cáo (`UC-19`, `UC-20`).
- **Hỗ trợ trên Android Kotlin:** Đăng nhập JWT + `BASE_URL` (`SCR-AND-01`), **chỉ xem/tra cứu** Sản phẩm/SKU & Ánh xạ (`SCR-AND-05`), xem/lọc đơn hàng & bấm **Kiểm tra lại đơn `on_hold`** (`SCR-AND-02`), xem tồn & **Nhập kho nhanh** (`SCR-AND-03`), và **trọng tâm thao tác kho** gồm xem đợt, cập nhật phiếu nhặt, đóng gói, xác nhận bàn giao (`SCR-AND-04`).

---

## 4. Ma trận Truy vết Dữ liệu `Entity ↔ Screen` (`HDT` Bài 6, tr. 5–8; `KTTKPM` Bài 8, tr. 25–29)

Mọi trường hiển thị và nhập liệu trên cả **13 màn hình** (`SCR-WEB-01A/01B`, `SCR-WEB-02..07`, `SCR-AND-01..05`) đều truy vết trực tiếp về đúng bảng/cột trong [erd.md](../erd.md) và đúng endpoint trong [api-contract.md](../api-contract.md):

| Mã màn hình | Nền tảng | Quyền (`Owner` / `Staff`) | Use Case | Bảng & Cột ERD đọc/ghi trực tiếp | Endpoint API sử dụng |
|---|---|---|---|---|---|
| **`SCR-WEB-01A`** | Web (Public) | Chưa đăng nhập → All | `UC-01` | `users` (`username`, `password_hash`, `role`, `full_name`, `is_active`) | `POST /api/auth/login`, `GET /api/auth/me` |
| **`SCR-WEB-01B`** | Web (App Shell) | Chỉ `Owner` (`Staff` → `403`) | `UC-02` | `users` (`id`, `username`, `email`, `password_hash`, `role`, `full_name`, `is_active`) | `GET /api/users`, `POST /api/users`, `PUT /api/users/:id`, `DELETE /api/users/:id` |
| **`SCR-WEB-02`** | Web | Xem: All · Ghi SP/Phí: Owner | `UC-03`, `UC-04`, `UC-05` | `products` (`name`, `description`, `category`, `image_url`, `is_active`); `product_variants` (`sku`, `variant_name`, `attributes_json`, `sale_price`, `cost_price`, `is_active`); `inventory` (`available`); `channels` (`code`, `name`, `fee_rate`, `is_active`) | `GET /api/products`, `GET /api/products/:id`, `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id`, `GET /api/products/:productId/variants`, `POST /api/products/:productId/variants`, `PUT /api/variants/:id`, `DELETE /api/variants/:id`, `GET /api/channels`, `POST /api/channels`, `PUT /api/channels/:id` |
| **`SCR-WEB-03`** | Web | Owner, Staff (`G2`) | `UC-06`, `UC-07`, `UC-08` | `sku_channel_mappings` (`variant_id`, `channel_id`, `channel_sku_code`, `is_active`); `unmapped_skus` (`channel_id`, `channel_sku_code`, `order_id`, `status`, `mapped_variant_id`, `resolved_at`); `order_items` (`variant_id`, `cost_price` khi `variant_id IS NULL`) | `GET /api/sku-mappings`, `POST /api/sku-mappings`, `PUT /api/sku-mappings/:id`, `DELETE /api/sku-mappings/:id`, `GET /api/unmapped-skus`, `POST /api/unmapped-skus/:id/resolve` |
| **`SCR-WEB-04`** | Web | Đơn: All · Log WH: Owner | `UC-11`, `UC-12`, `UC-13` | `orders` (`channel_order_id`, `channel_id`, `status`, `channel_status`, `channel_status_at`, `hold_reason`, `shipping_carrier`, `buyer_name`, `buyer_phone`, `buyer_address`, `total_amount`, `batch_id`); `order_items` (`channel_sku_code`, `variant_id`, `quantity`, `unit_price`); `order_status_logs` (`from_status`, `to_status`, `changed_by`, `note`, `created_at`); `webhook_logs` (`channel_id`, `event_id`, `result`, `error_message`, `request_payload`) | `GET /api/orders`, `GET /api/orders/:id`, `GET /api/orders/:id/logs`, `PUT /api/orders/:id/status`, `GET /api/webhook-logs` |
| **`SCR-WEB-05`** | Web | Xem & Nhập: All · Kiểm kê: Owner | `UC-14`, `UC-15`, `UC-16` | `inventory` (`variant_id`, `on_hand`, `reserved`, `available`); `product_variants` (`sku`, `variant_name`); `inventory_transactions` (`type`, `quantity_change`, `on_hand_after`, `reserved_after`, `available_after`, `reason`, `reference_id`, `reference_type`, `created_by`, `created_at`) | `GET /api/inventory`, `GET /api/inventory/:variantId`, `GET /api/inventory/:variantId/transactions`, `POST /api/inventory/stock-in`, `POST /api/inventory/adjustment` |
| **`SCR-WEB-06`** | Web | Owner, Staff | `UC-17`, `UC-18` | `orders` (`id`, `channel_order_id`, `shipping_carrier`, `status`, `batch_id`, `handed_over_at`, `fee_rate_snapshot`); `batches` (`batch_code`, `shipping_carrier`, `status`, `total_orders`, `created_by`, `picking_started_*`, `picked_*`, `packed_*`, `handed_over_*`); `batch_pick_items` (`variant_id`, `total_quantity`, `picked_quantity`); `inventory` (`on_hand`, `reserved`) | `GET /api/batches`, `POST /api/batches`, `GET /api/batches/:id`, `GET /api/batches/:id/pick-list`, `PUT /api/batches/:id/pick-list`, `PUT /api/batches/:id/status` |
| **`SCR-WEB-07`** | Web | Số đơn: All · Lợi nhuận: Owner (`G3`) | `UC-19`, `UC-20` | `orders` (`status = 'handed_over'`, `handed_over_at`, `channel_id`, `fee_rate_snapshot`); `order_items` (`unit_price`, `cost_price`, `quantity`, `variant_id`); `products` (`id`, `name`); `channels` (`id`, `name`) | `GET /api/reports/order-count` (All), `GET /api/reports/overview`, `GET /api/reports/by-channel`, `GET /api/reports/by-product` (Owner) |
| **`SCR-AND-01`** | Android | Owner, Staff | `UC-01` | `users` (`username`, `role`, `full_name`, `is_active`) | `POST /api/auth/login`, `GET /api/auth/me`, `GET /api/health` |
| **`SCR-AND-02`** | Android | Owner, Staff | `UC-12`, `UC-13` | `orders` (`channel_order_id`, `channel_id`, `status`, `channel_status`, `hold_reason`, `shipping_carrier`, `buyer_name`); `order_items` (`variant_id`, `quantity`); `inventory` (`available`) | `GET /api/orders`, `GET /api/orders/:id`, `PUT /api/orders/:id/status` |
| **`SCR-AND-03`** | Android | Owner, Staff *(không có kiểm kê)* | `UC-14`, `UC-15` | `inventory` (`variant_id`, `on_hand`, `reserved`, `available`); `product_variants` (`sku`, `variant_name`); `inventory_transactions` (`type = 'stock_in'`, `quantity_change`, `reason`, `created_by`) | `GET /api/inventory`, `GET /api/inventory/:variantId`, `GET /api/inventory/:variantId/transactions`, `POST /api/inventory/stock-in` |
| **`SCR-AND-04`** | Android | Owner, Staff *(trọng tâm kho, không tạo đợt)* | `UC-18` | `batches` (`batch_code`, `shipping_carrier`, `status`, `total_orders`); `batch_pick_items` (`variant_id`, `total_quantity`, `picked_quantity`); `orders` (`status`, `handed_over_at`, `fee_rate_snapshot`); `inventory` (`on_hand`, `reserved`) | `GET /api/batches`, `GET /api/batches/:id`, `GET /api/batches/:id/pick-list`, `PUT /api/batches/:id/pick-list`, `PUT /api/batches/:id/status` |
| **`SCR-AND-05`** | Android | Owner, Staff *(chỉ xem)* | `UC-04`, `UC-06` | `products` (`name`, `category`); `product_variants` (`sku`, `variant_name`, `sale_price`); `inventory` (`available`); `sku_channel_mappings` (`channel_id`, `channel_sku_code`, `is_active`); `unmapped_skus` (`channel_id`, `channel_sku_code`, `status`) | `GET /api/products`, `GET /api/products/:id`, `GET /api/sku-mappings`, `GET /api/unmapped-skus` |

> **Đối chiếu phủ kín 15/15 bảng ERD & 20/20 Use Case (`HDT` Bài 6, Guideline #8–#9 tr. 5):** Bảng **`webhook_events`** và 2 Use Case **`UC-09`** (Tiếp nhận đơn mới từ 3 kênh mô phỏng), **`UC-10`** (Tiếp nhận cập nhật trạng thái nguồn từ kênh mô phỏng) thuộc luồng nền tự động giữa 3 bộ mô phỏng và `POST /api/webhook/:channel` (không có màn hình nhập liệu người dùng). Toàn bộ kết quả xử lý của 2 Use Case này được người dùng kiểm tra trên giao diện tại tab **Nhật ký Webhook (`SCR-WEB-04` · `UC-11`, đọc bảng `webhook_logs`)** và bảng **Đơn hàng tập trung (`orders`)**.
