# Tuần 6 — Thiết kế Dữ liệu (ERD MySQL 8.0) và Giao diện Mockup Web / Android

## 1. Mục tiêu tuần 6

Hoàn tất **Chương 3 (Thiết kế hệ thống)** với hai chuẩn đầu ra quan trọng trong đề cương `H01`: **PI 2.1 (Thiết kế cấu trúc dữ liệu — 15% trọng số)** và **PI 2.3 (Thiết kế mockup giao diện — 5% trọng số)**, kết nối chặt chẽ với kiến trúc 3 tầng và 46 endpoint đã chốt ở [Tuần 5](Tuan_5_Thiet_ke_kien_truc.md):

- Nâng cấp hoàn chỉnh [app/docs/erd.md](app/docs/erd.md) từ bản nháp sớm lên **đặc tả mức vật lý MySQL 8.0** gồm **15 bảng chuẩn 3NF/BCNF**, đầy đủ kiểu dữ liệu (`DECIMAL(12,0)`, `DECIMAL(5,2)`, `utf8mb4_unicode_ci`, cột sinh tự động `GENERATED ALWAYS AS (on_hand - reserved) STORED`), khóa `PK`/`FK`/`UNIQUE`/`NOT NULL`/`CHECK`, chiến lược `INDEX` và sơ đồ ERD xuất kèm ảnh PNG.
- Xây dựng bộ **Design System thống nhất** và **13 màn hình mockup** cho **Website quản trị ReactJS (`SCR-WEB-01A/01B`, `SCR-WEB-02..07`)** và **Ứng dụng kho Android Kotlin (`SCR-AND-01..05`)** kèm 2 bản HTML/CSS tương tác, **11 ảnh PNG** độ phân giải cao và bảng **truy vết dữ liệu `Entity ↔ Screen`** phủ kín 15/15 bảng ERD & 20/20 Use Case.

---

## 2. Kết quả Thiết kế Cơ sở Dữ liệu Mức Vật lý (`PI 2.1` — 15%)

### 2.1 Sơ đồ ERD 15 bảng chuẩn 3NF/BCNF

![Sơ đồ ERD cơ sở dữ liệu MySQL 8.0 của hệ thống BatchDock](app/docs/diagrams/tuan-6-erd-csdl-batchdock.png)

*Hình 3.5: Sơ đồ Thực thể — Liên kết (ERD) cơ sở dữ liệu MySQL 8.0 gồm 15 bảng chuẩn 3NF/BCNF của hệ thống BatchDock.*

[Mã nguồn Mermaid có thể chỉnh sửa](app/docs/diagrams/tuan-6-erd-csdl-batchdock.mmd) · [Đặc tả vật lý chi tiết 15 bảng, ràng buộc và chỉ mục](app/docs/erd.md)

### 2.2 Tóm tắt 4 nhóm bảng và các điểm chốt kỹ thuật quan trọng

| Nhóm bảng | Danh sách bảng (15 bảng) | Điểm chốt vật lý MySQL 8.0 & chuẩn hóa (`CSDL` B3/B5/B6) |
|---|---|---|
| **1. Xác thực & Danh mục** | `users`, `products`, `product_variants` | `INT UNSIGNED AUTO_INCREMENT`, `utf8mb4_unicode_ci`, mật khẩu băm `bcrypt`, xóa mềm `is_active`, tiền tệ `DECIMAL(12,0)` kèm `CHECK >= 0`; tạo `product_variants` tự khởi tạo 1:1 bản ghi `inventory (0/0/0)`. |
| **2. Kênh bán & Ánh xạ SKU** | `channels`, `sku_channel_mappings`, `unmapped_skus` | `channels.fee_rate` kiểu `DECIMAL(5,2)` với `CHECK (0..100)`; `UNIQUE(channel_id, channel_sku_code)` trên bảng ánh xạ; backfill `variant_id` và `cost_price` chỉ áp dụng cho dòng `variant_id IS NULL` thuộc đơn `on_hold`. |
| **3. Đơn hàng & Webhook** | `orders`, `order_items`, `order_status_logs`, `webhook_events`, `webhook_logs` | Tách 2 khóa chống trùng: `UNIQUE(channel_id, event_id)` (`webhook_events`) và `UNIQUE(channel_id, channel_order_id)` (`orders`); `raw_payload`/`request_payload` dùng `LONGTEXT`; lưu snapshot `order_items.cost_price` (lúc ánh xạ lần đầu) và `orders.fee_rate_snapshot` (lúc bàn giao). |
| **4. Tồn một kho & Đợt xuất** | `inventory`, `inventory_transactions`, `batches`, `batch_pick_items` | Không tạo bảng thừa `warehouses` do phạm vi 1 kho (`CSDL` B3, tr. 16); `inventory.available` là `GENERATED ALWAYS AS (on_hand - reserved) STORED` + `CHECK (on_hand >= reserved)`; quy ước dấu `quantity_change` đủ 4 loại (`stock_in +q`, `reserve +q`, `commit -q`, `adjustment new-old`); `UNIQUE(batch_id, variant_id)` + `CHECK (picked_quantity <= total_quantity)` trên phiếu nhặt. |

- **Chiến lược chỉ mục (`13 INDEX`):** Đã lập đầy đủ chỉ mục tổng hợp cho các truy vấn nóng (`orders(status, shipping_carrier, batch_id)`, `orders(status, handed_over_at, channel_id)`, `order_items(variant_id, channel_sku_code)`, `unmapped_skus(status, channel_id, channel_sku_code)`, `inventory_transactions(variant_id, created_at)`) bảo đảm ngưỡng phản hồi `NFR-11 ≤ 3 giây`.

---

## 3. Kết quả Thiết kế Giao diện Mockup Web & Android (`PI 2.3` — 5%)

Toàn bộ tài liệu đặc tả giao diện, bộ **11 ảnh PNG** và bảng truy vết đầy đủ **`Entity ↔ Screen`** (`HDT` Bài 6, tr. 5–8; `KTTKPM` Bài 8, tr. 25–29) nằm tại [app/docs/mockups/README.md](app/docs/mockups/README.md), kèm 2 bản chạy thử tương tác trên trình duyệt: [web-mockups.html](app/docs/mockups/web-mockups.html) và [android-mockups.html](app/docs/mockups/android-mockups.html).

### 3.1 Website Quản trị ReactJS (`SCR-WEB-01A/01B`, `SCR-WEB-02..07` — Desktop `≥ 1280×720`)

| Mã màn hình | Chức năng chính | Quyền (`Owner` / `Staff`) | Điểm nghiệp vụ thể hiện trên mockup |
|---|---|---|---|
| `SCR-WEB-01A` | Đăng nhập JWT độc lập ngoài App Shell (`UC-01`) | Public → All | Form JWT độc lập tách biệt ngữ cảnh bảo mật, thông báo lỗi `401` tiếng Việt (`NFR-08`). |
| `SCR-WEB-01B` | Quản trị tài khoản nhân viên trong App Shell (`UC-02` · `G1`) | Chỉ `Owner` | Bảng nhân viên khóa mềm `is_active = 0`; vai trò `Staff` không thấy menu và nhận cảnh báo `403`. |
| `SCR-WEB-02` | Sản phẩm, Biến thể SKU nội bộ & Kênh bán / Phí sàn | Xem: All · Ghi: Owner | Bảng SKU nội bộ kèm giá bán/giá vốn (ẩn giá vốn với Staff), cấu hình 3 kênh (`6,5% / 5,0% / 6,0%`). |
| `SCR-WEB-03` | Ánh xạ SKU đa kênh (`1:N`) & Hàng đợi SKU lạ (`G2`) | Owner, Staff | `AT-001-RED-M` gắn đồng thời mã Shopee & Lazada; nút `Ánh xạ (map)` / `Bỏ qua (ignore)` cho `unmapped_skus`. |
| `SCR-WEB-04` | Danh sách & Chi tiết Đơn hàng tập trung + Tab Nhật ký Webhook | Đơn: All · Log: Owner | Lọc đa kênh/`on_hold`/hãng VC; tách biệt `status` kho với `channel_status` sàn; nút *Kiểm tra lại đơn* (`UC-13`); tab tương tác `Nhật ký Webhook` (`UC-11`). |
| `SCR-WEB-05` | Tồn kho một kho & Sổ cái biến động | Nhập: All · Kiểm kê: Owner | Số dư `10 / 5 / 5` khớp ví dụ Tuần 1–2; modal nhập kho (`+q`) và kiểm kê có cảnh báo `new_on_hand >= reserved`. |
| `SCR-WEB-06` | Gom đơn cùng hãng tạo đợt xuất & Phiếu nhặt | Owner, Staff | Chọn `KS-S01` (Shopee 2) + `KS-L01` (Lazada 3) cùng hãng `GHN` → phiếu nhặt `AT-001-RED-M × 5`; thanh 5 bước chặn nhảy bước `409`. |
| `SCR-WEB-07` | Báo cáo Doanh thu, Phí sàn & Lợi nhuận ước tính (`G3`) | Số đơn: All · Tài chính: Owner | Lọc ngày bàn giao `UTC+7`; 5 thẻ KPI + biểu đồ cột + bảng 3 kênh khớp tỷ lệ phí từng kênh (`6,5% / 5,0% / 6,0%`, chuyển sang `Staff` tự ẩn tài chính). |

#### Minh họa 2 màn hình trọng tâm của Website quản trị

![Mockup Website quản trị — Danh sách và chi tiết đơn hàng đa kênh](app/docs/mockups/images/scr-web-04-don-hang-da-kenh.png)
*Hình 3.10: Mockup Website quản trị (`SCR-WEB-04`) — Danh sách và chi tiết đơn hàng đa kênh tập trung.*

![Mockup Website quản trị — Báo cáo doanh thu, phí sàn và lợi nhuận ước tính](app/docs/mockups/images/scr-web-07-bao-cao-loi-nhuan.png)
*Hình 3.14: Mockup Website quản trị (`SCR-WEB-07`) — Báo cáo doanh thu, giá vốn, phí sàn và lợi nhuận ước tính.*

### 3.2 Ứng dụng Kho Android Kotlin (`SCR-AND-01..05` — Material 3, vùng chạm `≥ 48dp`)

| Mã màn hình | Chức năng chính | Giới hạn ranh giới `G4` |
|---|---|---|
| `SCR-AND-01` | Đăng nhập JWT & hiển thị `BASE_URL` + trạng thái `GET /api/health` | Dùng chung backend Express/MySQL (`NFR-07`, `NFR-10`). |
| `SCR-AND-02` | Tra cứu đơn hàng đa kênh, lọc `on_hold` & nút *Kiểm tra lại đơn* (`UC-13`) | Phục vụ kiểm tra lại ngay sau khi nhập kho tại chỗ. |
| `SCR-AND-03` | Tra cứu tồn kho 3 chỉ số (`10 / 5 / 5`) & Nhập kho nhanh (`stock_in`) | **Không có** kiểm kê điều chỉnh (`adjustment` chỉ của Owner trên Web). |
| `SCR-AND-04` | **Trọng tâm kho:** Chi tiết đợt xuất, phiếu nhặt `− / + / Đủ`, tiến độ 5 bước & bàn giao | **Không có** tạo đợt xuất (tạo đợt trên Web); hiện lỗi rõ khi chưa nhặt đủ (`409`). |
| `SCR-AND-05` | Tra cứu sản phẩm/SKU nội bộ, bảng ánh xạ và danh sách SKU chưa ánh xạ | **Chỉ xem** (không thêm/sửa sản phẩm, không sửa ánh xạ trên Android). |

#### Minh họa trọn bộ 5 màn hình ứng dụng Android Kotlin

![Mockup Android Kotlin — Màn hình SCR-AND-01 đến SCR-AND-03](app/docs/mockups/images/scr-and-01-03-dang-nhap-don-ton-kho.png)
*Hình 3.15: Mockup ứng dụng Android Kotlin — Màn hình `SCR-AND-01`, `SCR-AND-02` và `SCR-AND-03`.*

![Mockup Android Kotlin — Màn hình SCR-AND-04 và SCR-AND-05](app/docs/mockups/images/scr-and-04-05-dot-xuat-va-tra-sku.png)
*Hình 3.16: Mockup ứng dụng Android Kotlin — Màn hình `SCR-AND-04` và `SCR-AND-05`.*

---

## 4. Kết quả tuần 6 và đối chiếu chuẩn đầu ra `PI 2.1` & `PI 2.3`

### Đầu ra đã hoàn thành
- Đặc tả CSDL & ERD mức vật lý MySQL 8.0 (15 bảng, 3NF/BCNF, 13 chỉ mục, quy ước dấu tồn kho & công thức lợi nhuận): [app/docs/erd.md](app/docs/erd.md).
- Cặp sơ đồ ERD nguồn và ảnh PNG đã kiểm tra trực quan: `app/docs/diagrams/tuan-6-erd-csdl-batchdock.mmd` & `.png`.
- Bộ tài liệu thiết kế giao diện + Ma trận truy vết `Entity ↔ Screen`: [app/docs/mockups/README.md](app/docs/mockups/README.md).
- 2 bản mockup HTML/CSS tương tác ([web-mockups.html](app/docs/mockups/web-mockups.html), [android-mockups.html](app/docs/mockups/android-mockups.html)) kèm **11 ảnh PNG** trong `app/docs/mockups/images/`.
- Báo cáo tổng hợp Tuần 6: [Tuan_6_Thiet_ke_du_lieu_va_giao_dien.md](Tuan_6_Thiet_ke_du_lieu_va_giao_dien.md).

### Đối chiếu chuẩn đầu ra `H01`
- **`PI 2.1` (15% trọng số):** Đầy đủ ERD 15 bảng cho người dùng, sản phẩm/biến thể/SKU nội bộ, kênh & phí sàn, ánh xạ SKU & hàng đợi mã lạ, đơn hàng & nhật ký webhook, tồn một kho (`on_hand / reserved / available`), đợt xuất/phiếu nhặt; lưu đầy đủ giá bán, giá vốn snapshot và `fee_rate_snapshot` tính lợi nhuận.
- **`PI 2.3` (5% trọng số):** Đầy đủ mockup Website quản trị ReactJS (`SCR-WEB-01A/01B`, `SCR-WEB-02..07`) và ứng dụng Android Kotlin (`SCR-AND-01..05`) cho quản lý đơn, SKU, tồn kho, đợt xuất và báo cáo Web; phân tách rành mạch chức năng quan sát vs cập nhật theo `G4` và quyền `Owner`/`Staff`; 100% trường giao diện truy vết khớp cột ERD và API (kèm chú thích phủ kín 15/15 bảng & 20/20 UC).

---

## 5. Kế hoạch công việc chi tiết trong 7 ngày

| Ngày | Công việc trong ngày | Đầu ra cuối ngày |
|---|---|---|
| Ngày 1 | Rà lại `erd.md` bản 1 với 46 endpoint ở `api-contract.md` và chốt toàn bộ kiểu dữ liệu MySQL 8.0 (`DECIMAL`, `utf8mb4`, `GENERATED`, `CHECK`). | Danh sách cột & ràng buộc vật lý cho 15 bảng. |
| Ngày 2 | Kiểm chứng chuẩn hóa 1NF–3NF/BCNF, thiết kế chiến lược 13 chỉ mục (`INDEX`) và vẽ sơ đồ ERD `.mmd` + xuất ảnh PNG kiểm tra trực quan. | `app/docs/erd.md` hoàn chỉnh + `tuan-6-erd-csdl-batchdock.mmd`/`.png`. |
| Ngày 3 | Chốt Design System thống nhất theo bảng màu Xanh Mint (nền, trạng thái, kiểu chữ tiếng Việt, icon SVG, chuẩn vùng chạm Android `≥ 48dp`). | Quy chuẩn thiết kế cho Web và Android. |
| Ngày 4 | Dựng mockup tương tác Website quản trị ReactJS (`SCR-WEB-01A/01B`, `SCR-WEB-02..07`) kèm chuyển vai trò `Owner`/`Staff`, tab `Nhật ký Webhook` và các hộp thoại `<dialog>`. | `app/docs/mockups/web-mockups.html`. |
| Ngày 5 | Dựng mockup Ứng dụng kho Android Kotlin (`SCR-AND-01..05`) theo đúng ranh giới thao tác kho `G4`. | `app/docs/mockups/android-mockups.html`. |
| Ngày 6 | Xuất bộ 11 ảnh PNG độ phân giải 2x, kiểm tra trực quan từng màn hình (không tràn bảng ở `1280×720` và `1440px`, khớp số liệu kiểm chứng `10/5/5` và tỷ lệ phí 3 kênh). | 11 ảnh PNG trong `app/docs/mockups/images/`. |
| Ngày 7 | Lập bảng truy vết `Entity ↔ Screen` trong `app/docs/mockups/README.md`, tổng hợp báo cáo `Tuan_6_Thiet_ke_du_lieu_va_giao_dien.md`, rà liên kết và đối chiếu `PI 2.1` & `PI 2.3`. | Hồ sơ Tuần 6 hoàn chỉnh sẵn sàng bước sang Tuần 7 (Thi công nền tảng & tích hợp đơn). |

### Tiêu chí hoàn thành tuần 6

- `app/docs/erd.md` hoàn thiện ở mức vật lý MySQL 8.0 (đạt chuẩn 3NF/BCNF, đầy đủ `PK`/`FK`/`UNIQUE`/`NOT NULL`/`CHECK`/`GENERATED`/`INDEX`) kèm ảnh PNG sơ đồ ERD rõ chữ, không chồng lấp.
- Bộ mockup Web (`SCR-WEB-01A/01B`, `SCR-WEB-02..07`) và Android (`SCR-AND-01..05`) trong `app/docs/mockups/` bao phủ đủ đơn hàng, nhật ký webhook, SKU/ánh xạ, tồn kho, đợt xuất và báo cáo Web; đúng quyền `Owner`/`Staff` và ranh giới `G4`.
- Có ma trận truy vết `Entity ↔ Screen` khớp 100% giữa giao diện, ERD và hợp đồng API để chuyển thẳng sang lập trình ở **Tuần 7**.
