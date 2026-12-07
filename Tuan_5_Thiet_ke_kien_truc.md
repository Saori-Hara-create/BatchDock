# Tuần 5 — Thiết kế kiến trúc, hoàn thiện hợp đồng API và dữ liệu mẫu

## 1. Mục tiêu tuần 5

Mở đầu **Chương 3 (Thiết kế hệ thống)** theo **PI 2.2** và **Mục 9 — Tuần 5** của đề cương `H01`:

- Thiết kế kiến trúc tổng thể dùng chung Backend **Node.js/Express** và **MySQL 8.0** cho **Website quản trị ReactJS**, **Ứng dụng Android Kotlin** và **3 bộ mô phỏng kênh bán** (`Shopee`, `Lazada`, `TikTok Shop`).
- Thiết kế kiến trúc 3 tầng phụ thuộc một chiều (`Presentation → Business → Persistence`), 3 bộ chuyển đổi payload (*Adapter Pattern*) và mô hình bảo mật phân tầng.
- Dựng bộ 4 sơ đồ chuẩn hóa (**Component Diagram**, **Deployment Diagram** và **2 Sequence Diagram 3 tầng**) cho luồng tiếp nhận–giữ tồn và luồng gom đơn–bàn giao.
- Hoàn thiện hợp đồng REST API ([api-contract.md](app/docs/api-contract.md)) đủ bảng mã lỗi chuẩn, response mẫu và ánh xạ `UC-01..UC-20`; hoàn thiện dữ liệu mẫu ([sample-payloads.md](app/docs/sample-payloads.md)) đủ `ORDER_CREATED` và `ORDER_STATUS_CHANGE` cho cả 3 kênh.

Bản đặc tả kiến trúc chi tiết nằm tại [app/docs/architecture.md](app/docs/architecture.md).

---

## 2. Kiến trúc 3 tầng và bộ sơ đồ thiết kế

### 2.1 Sơ đồ thành phần (Component Diagram)

Website ReactJS và ứng dụng Android Kotlin kết nối qua cùng REST API bảo vệ bởi JWT; 3 bộ mô phỏng kết nối qua cổng webhook có khóa `X-Webhook-Key` riêng từng kênh. Nội bộ Backend tách 3 tầng độc lập (`Routes/Controllers → Adapters/Services → Repositories/Transaction Pool`) phụ thuộc một chiều xuống MySQL 8.0.

![Sơ đồ kiến trúc thành phần hệ thống BatchDock](app/docs/diagrams/tuan-5-kien-truc-thanh-phan.png)

*Hình 3.1: Sơ đồ kiến trúc thành phần 3 tầng hệ thống BatchDock.*

[Mã nguồn Mermaid có thể chỉnh sửa](app/docs/diagrams/tuan-5-kien-truc-thanh-phan.mmd)

### 2.2 Thiết kế 3 Adapter chuẩn hóa kênh bán

| Kênh (`:channel`) | Adapter | Định danh & dòng hàng nguồn | Trường SKU kênh | Thời gian nguồn → UTC |
|---|---|---|---|---|
| **Shopee** (`shopee`) | `ShopeeAdapter` | `order_sn`, `item_list[]` | `model_sku` *(dự phòng `item_sku` nếu rỗng)* | Unix timestamp giây → ISO UTC |
| **Lazada** (`lazada`) | `LazadaAdapter` | `order_id`, `order_items[]` | `sku` | ISO có múi giờ (`+07:00`) → ISO UTC |
| **TikTok Shop** (`tiktok`) | `TikTokAdapter` | `data.order_id`, `data.line_items[]` | `seller_sku` | Unix timestamp giây → ISO UTC |

### 2.3 Sơ đồ tuần tự 3 tầng — Tiếp nhận đơn, chống trùng và giữ tồn toàn đơn

![Sơ đồ tuần tự tiếp nhận đơn và giữ tồn toàn đơn](app/docs/diagrams/tuan-5-sequence-nhan-don-va-giu-ton.png)

*Hình 3.2: Sơ đồ tuần tự 3 tầng — Tiếp nhận đơn, chống trùng và giữ tồn toàn đơn.*

[Mã nguồn Mermaid có thể chỉnh sửa](app/docs/diagrams/tuan-5-sequence-nhan-don-va-giu-ton.mmd)

### 2.4 Sơ đồ tuần tự 3 tầng — Gom đơn theo hãng, nhặt–đóng gói và bàn giao trừ tồn 1 lần

![Sơ đồ tuần tự gom đơn và bàn giao đợt xuất](app/docs/diagrams/tuan-5-sequence-gom-don-va-ban-giao.png)

*Hình 3.3: Sơ đồ tuần tự 3 tầng — Gom đơn theo hãng vận chuyển, nhặt–đóng gói và bàn giao trừ tồn một lần.*

[Mã nguồn Mermaid có thể chỉnh sửa](app/docs/diagrams/tuan-5-sequence-gom-don-va-ban-giao.mmd)

### 2.5 Sơ đồ triển khai (Deployment Diagram)

![Sơ đồ triển khai hệ thống BatchDock](app/docs/diagrams/tuan-5-so-do-trien-khai.png)

*Hình 3.4: Sơ đồ triển khai hệ thống BatchDock (Web ReactJS, Android Kotlin, Node.js/Express, MySQL 8.0 và 3 bộ mô phỏng).*

[Mã nguồn Mermaid có thể chỉnh sửa](app/docs/diagrams/tuan-5-so-do-trien-khai.mmd)

---

## 3. Bảo mật phân tầng và hoàn thiện Hợp đồng API / Payload

### 3.1 Mô hình bảo mật 3 tầng (`NFR-01`, `NFR-04`, `NFR-05`)
- **Tầng Presentation:** Xác thực danh tính JWT có thời hạn (`JWT Auth Guard`, gắn `req.user`) cho API nội bộ (`401`), xác thực `X-Webhook-Key` riêng cho từng kênh (`401 WEBHOOK_KEY_INVALID`), kiểm tra khuôn dạng dữ liệu đầu vào (`400 VALIDATION_ERROR`), cấu hình CORS rõ nguồn và ẩn stack trace khi lỗi `500`.
- **Tầng Business:** Kiểm tra phân quyền RBAC (`Owner` / `Staff`) thống nhất tại các Services (`403 FORBIDDEN_ROLE`), băm mật khẩu bằng `bcrypt`, chặn tài khoản đã vô hiệu hóa (`401 AUTH_ACCOUNT_DISABLED`), kiểm soát chặt máy trạng thái 5 bước đợt xuất và ràng buộc kiểm kê `new_on_hand >= reserved`.
- **Tầng Persistence:** 100% truy vấn dùng *Parameterized Query* chống SQL Injection, khóa `UNIQUE` chống trùng sự kiện và trùng đơn, giao dịch MySQL ACID khóa dòng (`SELECT ... FOR UPDATE`) theo thứ tự `variant_id` tăng dần.

### 3.2 Các điểm đã hoàn thiện ở Hợp đồng API và Dữ liệu mẫu
- **[app/docs/api-contract.md](app/docs/api-contract.md):** Bổ sung bảng **21 mã lỗi chuẩn** (`HTTP Status` + `error_code` cụ thể), hoàn thiện đầy đủ **46 endpoint**, response mẫu cho đơn hàng, nhập kho, tạo đợt xuất, báo cáo theo sản phẩm và báo cáo số đơn, đồng thời lập bảng ánh xạ trực tiếp toàn bộ endpoint sang **`UC-01..UC-20`**.
- **[app/docs/sample-payloads.md](app/docs/sample-payloads.md):** Chốt quy tắc lấy `model_sku` (dự phòng `item_sku` khi rỗng) cho Shopee; bổ sung đủ payload mẫu **`ORDER_STATUS_CHANGE` cho cả 3 kênh** (Shopee, Lazada, TikTok Shop) cùng mốc `22/11/2026 11:00+07:00` (`1795320000`); bổ sung response mẫu cho `duplicate_order`, `ignored_stale`, `409 ORDER_NOT_FOUND` và `401 WEBHOOK_KEY_INVALID`.

---

## 4. Kết quả tuần 5 và đối chiếu chuẩn đầu ra `PI 2.2`

### Đầu ra đã hoàn thành
- Tài liệu thiết kế kiến trúc đầy đủ: [app/docs/architecture.md](app/docs/architecture.md).
- Hợp đồng REST API hoàn chỉnh: [app/docs/api-contract.md](app/docs/api-contract.md).
- Bộ dữ liệu JSON mẫu đủ 3 kênh: [app/docs/sample-payloads.md](app/docs/sample-payloads.md).
- Báo cáo tổng hợp Tuần 5: [Tuan_5_Thiet_ke_kien_truc.md](Tuan_5_Thiet_ke_kien_truc.md).
- Bộ 4 cặp sơ đồ `.mmd` và `.png` trong `app/docs/diagrams/`:
  - `tuan-5-kien-truc-thanh-phan.png` / `.mmd`
  - `tuan-5-so-do-trien-khai.png` / `.mmd`
  - `tuan-5-sequence-nhan-don-va-giu-ton.png` / `.mmd`
  - `tuan-5-sequence-gom-don-va-ban-giao.png` / `.mmd`

### Đối chiếu `PI 2.2` (10% trọng số)
- Đã thiết kế hoàn chỉnh kiến trúc dùng chung **ReactJS**, **Android Kotlin**, **Node.js/Express** và **MySQL 8.0** qua **Component Diagram** và **Deployment Diagram** kèm giao thức kết nối.
- Đã mô tả rõ **3 Adapter** mô phỏng Shopee, Lazada, TikTok Shop và **2 Sequence Diagram 3 tầng** thể hiện đầy đủ luồng nhận đơn, ánh xạ SKU, giữ tồn toàn đơn, gom đơn theo hãng vận chuyển và bàn giao trừ tồn đúng một lần.
- Sẵn sàng chuyển sang **Tuần 6** (`PI 2.1` & `PI 2.3`): hoàn thiện ERD vật lý MySQL kèm ảnh PNG và bộ mockup Web ReactJS / Android Kotlin có truy vết `Entity ↔ Screen`.

---

## 5. Kế hoạch công việc chi tiết trong 7 ngày

| Ngày | Công việc trong ngày | Đầu ra cuối ngày |
|---|---|---|
| Ngày 1 | Chốt mô hình Client–Server 3 tầng phụ thuộc một chiều và phân trách nhiệm các module Backend, Web, Android, 3 Simulator. | Kiến trúc phân tầng và cấu trúc thư mục `app/`. |
| Ngày 2 | Thiết kế giao diện chung `ChannelOrderAdapter` và bảng chuẩn hóa dữ liệu/thời gian cho Shopee, Lazada, TikTok Shop. | Thiết kế 3 Adapter và quy tắc `model_sku`/`item_sku`. |
| Ngày 3 | Dựng Component Diagram và Deployment Diagram (gắn giao thức `HTTPS/REST`, `TCP/MySQL`), xuất PNG và kiểm tra trực quan. | 2 cặp sơ đồ kiến trúc và triển khai. |
| Ngày 4 | Dựng 2 Sequence Diagram 3 tầng cho luồng tiếp nhận–giữ tồn và luồng gom đơn–bàn giao trừ tồn 1 lần, xuất PNG và kiểm tra trực quan. | 2 cặp sơ đồ tuần tự đầy đủ nhánh `alt`/`loop`. |
| Ngày 5 | Hoàn thiện thiết kế bảo mật phân tầng và biên soạn đầy đủ `app/docs/architecture.md`. | Bản đặc tả kiến trúc `architecture.md`. |
| Ngày 6 | Hoàn thiện `api-contract.md` (bảng mã lỗi chuẩn, response mẫu, ánh xạ `UC-01..UC-20`) và `sample-payloads.md` (đủ `ORDER_STATUS_CHANGE` 3 kênh). | Hợp đồng API và bộ payload mẫu hoàn chỉnh. |
| Ngày 7 | Kiểm tra nhất quán hai chiều với `use-cases.md`, `requirements.md` và `PI 2.2`, tổng hợp báo cáo Tuần 5. | Hồ sơ Tuần 5 hoàn chỉnh sẵn sàng sang Tuần 6. |

### Tiêu chí hoàn thành tuần 5

- Có `app/docs/architecture.md` kèm 4 cặp sơ đồ `.mmd`/`.png` (Component, Deployment và 2 Sequence 3 tầng) rõ chữ tiếng Việt, đúng luồng và bảo mật phân tầng.
- Web ReactJS và Android Kotlin dùng chung Backend Express/MySQL; hợp đồng API trong `api-contract.md` khớp `100%` với 20 Use Case và có bảng mã lỗi thống nhất.
- Bộ payload trong `sample-payloads.md` đủ cả sự kiện tạo đơn và cập nhật trạng thái cho cả 3 kênh Shopee, Lazada, TikTok Shop kèm đầy đủ mẫu phản hồi thành công và lỗi.
