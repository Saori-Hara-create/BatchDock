# Thiết kế Kiến trúc Hệ thống — BatchDock

Tài liệu này là đầu ra chính thức của **Tuần 5 — Thiết kế kiến trúc** (tương ứng chuẩn đầu ra **PI 2.2** và **Mục 9 — Tuần 5** trong đề cương `H01_DTC235180026_TRINH_VAN_CHINH_KTPMK22B.docx`), chuyển hóa bộ yêu cầu ([requirements.md](requirements.md)) và đặc tả 20 Use Case ([use-cases.md](use-cases.md)) thành kiến trúc kỹ thuật thống nhất cho **Website quản trị ReactJS**, **Ứng dụng Android Kotlin**, **Backend Node.js/Express**, **CSDL MySQL 8.0** và **3 bộ mô phỏng kênh bán**.

---

## 1. Kiến trúc tổng thể (Client–Server 3 tầng dùng chung)

Hệ thống **BatchDock** áp dụng mô hình **Client–Server thin 3-tier**: cả Website quản trị ReactJS và Ứng dụng di động Android Kotlin đều là ứng dụng khách không lưu trạng thái nghiệp vụ cục bộ (`NFR-07`), giao tiếp qua cùng một cổng **RESTful JSON API** trên Node.js/Express và đọc/ghi vào một cơ sở dữ liệu **MySQL 8.0** duy nhất (`NFR-02`).

| Thành phần chính | Công nghệ | Vai trò trong kiến trúc |
|---|---|---|
| **Website quản trị** | ReactJS (SPA) | Toàn bộ nghiệp vụ quản trị (nhân viên, sản phẩm/biến thể/SKU nội bộ, kênh & tỷ lệ phí, kiểm kê kho, nhật ký webhook, báo cáo doanh thu–lợi nhuận) và vận hành (ánh xạ SKU, đơn hàng, tạo đợt xuất, tồn kho). |
| **Ứng dụng di động kho** | Android Kotlin (Android Studio, Retrofit/OkHttp) | Giao diện thao tác nhanh tại kho: đăng nhập JWT, tra cứu SP/SKU–ánh xạ–đơn hàng–tồn kho, nhập kho (`stock-in`), kiểm tra lại đơn `on_hold`, cập nhật phiếu nhặt, đóng gói và bàn giao đợt xuất. |
| **Backend REST API** | Node.js / Express | Cổng tiếp nhận yêu cầu duy nhất cho Web, Android và 3 bộ mô phỏng; tổ chức 3 tầng phụ thuộc một chiều để tách bạch giao tiếp, nghiệp vụ và truy cập dữ liệu. |
| **Cơ sở dữ liệu** | MySQL 8.0 (`utf8mb4`) | Lưu trữ tập trung 15 bảng chuẩn 3NF, bảo đảm toàn vẹn bằng khóa `UNIQUE`, cột sinh tự động `available` và giao dịch ACID khóa dòng (`SELECT ... FOR UPDATE`). |
| **3 Bộ mô phỏng kênh bán** | Script HTTP Client (Shopee, Lazada, TikTok Shop) | Tạo và gửi sự kiện `ORDER_CREATED` và `ORDER_STATUS_CHANGE` theo đúng cấu trúc JSON đặc thù từng sàn kèm header `X-Webhook-Key`. |

---

## 2. Sơ đồ thành phần (Component Diagram) và phân tầng Backend

![Sơ đồ kiến trúc thành phần hệ thống BatchDock](diagrams/tuan-5-kien-truc-thanh-phan.png)

[Mã nguồn Mermaid có thể chỉnh sửa](diagrams/tuan-5-kien-truc-thanh-phan.mmd)

### Nguyên tắc phụ thuộc một chiều 3 tầng trong Backend Express

Backend tuân thủ nghiêm ngặt quy tắc phụ thuộc một chiều **`Presentation → Business → Persistence`** (tầng giao tiếp không gọi trực tiếp câu lệnh SQL xuống CSDL, tầng truy cập dữ liệu không chứa quy tắc nghiệp vụ):

| Tầng kiến trúc | Thành phần triển khai (`app/backend/src/`) | Trách nhiệm cốt lõi |
|---|---|---|
| **1. Presentation** | `routes/`, `middlewares/`, `controllers/`, `validators/` | Định tuyến REST API; xác thực `Authorization: Bearer <JWT>` hoặc `X-Webhook-Key`; kiểm tra khuôn dạng và kiểu dữ liệu đầu vào; chuẩn hóa response `{ success, message, data, pagination, error_code }`. |
| **2. Business** | `adapters/`, `services/` | Chuẩn hóa payload 3 sàn qua 3 Adapter độc lập; kiểm tra phân quyền vai trò (`Owner` / `Staff`); thực thi toàn bộ quy tắc nghiệp vụ (chống trùng 2 khóa, ánh xạ SKU & cập nhật ngược dòng đơn `on_hold`, giữ tồn toàn đơn, gom đợt cùng hãng, máy trạng thái 5 bước, công thức phí `HALF_UP` & lợi nhuận `UTC+7`). |
| **3. Persistence** | `repositories/`, `db/` (MySQL Connection Pool + Transaction Helper) | Thực thi truy vấn SQL tham số hóa (*Parameterized Queries* qua `mysql2`); quản lý vòng đời giao dịch `BEGIN / COMMIT / ROLLBACK` và khóa dòng (`SELECT ... FOR UPDATE`) trên các bảng `inventory`, `orders`, `batches`. |

> **Khả năng kiểm thử (Testability):** Nhờ tách riêng `adapters/` và `services/` khỏi lớp HTTP (`controllers/`), toàn bộ các hàm chuẩn hóa payload, tính phí sàn `HALF_UP`, giữ tồn toàn đơn và chuyển trạng thái đợt đều có thể viết kiểm thử đơn vị và kiểm thử tích hợp API độc lập.

---

## 3. Thiết kế 3 Bộ chuyển đổi kênh bán (Adapter Pattern)

Ba sàn mô phỏng gửi cấu trúc JSON, tên trường và định dạng thời gian khác nhau. Backend sử dụng **Adapter Pattern** với một giao diện chuẩn chung `ChannelOrderAdapter` gồm hai phép toán: `validate(rawPayload)` và `normalize(rawPayload) → NormalizedWebhookEvent`.

| Kênh (`:channel`) | Adapter | Mã đơn & Dòng hàng nguồn | Trường SKU kênh | Định dạng thời gian nguồn → Chuẩn hóa |
|---|---|---|---|---|
| **Shopee** (`shopee`) | `ShopeeAdapter` | `order_sn`, `item_list[]` | `model_sku` *(dự phòng `item_sku` nếu `model_sku` rỗng)* | Unix timestamp giây (`create_time`, `update_time`) → ISO UTC |
| **Lazada** (`lazada`) | `LazadaAdapter` | `order_id`, `order_items[]` | `sku` | Chuỗi ISO có múi giờ (`2026-11-22T10:00:00+07:00`) → ISO UTC |
| **TikTok Shop** (`tiktok`) | `TikTokAdapter` | `data.order_id`, `data.line_items[]` | `seller_sku` | Unix timestamp giây (`data.create_time`, `timestamp`) → ISO UTC |

### Quy chuẩn dữ liệu sau khi qua Adapter
1. **Nhận dạng sự kiện thống nhất:** Mọi adapter đều trích xuất `event_id`, `event_type` (`ORDER_CREATED` | `ORDER_STATUS_CHANGE`), `occurred_at` (UTC), `channel_order_id` và `channel_status`.
2. **Bảo toàn dữ liệu gốc:** Chuỗi JSON gốc được lưu nguyên vẹn vào `orders.raw_payload` và `webhook_logs.request_payload` để tra cứu và kiểm chứng đối chiếu.
3. **Cô lập trạng thái nguồn và trạng thái kho:** `channel_status` và `channel_status_at` chỉ phục vụ theo dõi nguồn; mọi chuyển trạng thái kho nội bộ (`pending`, `on_hold`, `ready_to_ship`, `in_batch`, `picking`, `packed`, `handed_over`) do `OrderService` và `BatchService` điều khiển độc lập.

Chi tiết từng JSON mẫu và bảng ánh xạ từng trường được chốt tại [sample-payloads.md](sample-payloads.md).

---

## 4. Sơ đồ tuần tự 3 tầng cho các luồng nghiệp vụ trọng tâm

### 4.1 Luồng tiếp nhận đơn `ORDER_CREATED`, chống trùng và giữ tồn toàn đơn

Sơ đồ dưới đây mô tả chi tiết tương tác giữa bộ mô phỏng kênh và 3 tầng Backend cho kịch bản tiếp nhận đơn mới (kèm đầy đủ các nhánh ngoại lệ: sai khóa `401`, lỗi dữ liệu `400`, trùng sự kiện `duplicate_event`, trùng đơn `duplicate_order`, thiếu ánh xạ SKU `on_hold`, thiếu tồn kho `on_hold`, và giữ tồn toàn đơn thành công `ready_to_ship`):

![Sơ đồ tuần tự tiếp nhận đơn và giữ tồn toàn đơn](diagrams/tuan-5-sequence-nhan-don-va-giu-ton.png)

[Mã nguồn Mermaid có thể chỉnh sửa](diagrams/tuan-5-sequence-nhan-don-va-giu-ton.mmd)

### 4.2 Luồng gom đơn theo hãng vận chuyển, nhặt–đóng gói và bàn giao trừ tồn 1 lần

Sơ đồ dưới đây thể hiện xuyên suốt 3 giai đoạn từ gom đơn tạo đợt trên Web ReactJS, cập nhật phiếu nhặt và đóng gói trên Android/Web, đến xác nhận bàn giao trong một giao dịch MySQL khóa dòng (kèm các nhánh chặn gom đơn sai điều kiện `409`, chặn chưa nhặt đủ / nhảy bước `409`, và bảo đảm tính lũy đẳng khi gọi lặp bàn giao):

![Sơ đồ tuần tự gom đơn và bàn giao đợt xuất](diagrams/tuan-5-sequence-gom-don-va-ban-giao.png)

[Mã nguồn Mermaid có thể chỉnh sửa](diagrams/tuan-5-sequence-gom-don-va-ban-giao.mmd)

---

## 5. Thiết kế bảo mật phân tầng và toàn vẹn dữ liệu

Đáp ứng trực tiếp `NFR-01`, `NFR-04`, `NFR-05` và yêu cầu bảo mật của `PI 3.4`:

| Tầng | Cơ chế bảo vệ | Chi tiết áp dụng trong BatchDock |
|---|---|---|
| **Tầng Presentation (Routes & Middleware)** | Xác thực danh tính & Kiểm tra biên | - Mọi API nội bộ bắt buộc header `Authorization: Bearer <token>` được `JWT Auth Guard` kiểm tra chữ ký (`JWT_SECRET`) và thời hạn (`JWT_EXPIRES_IN`) rồi gắn `req.user` (`id`, `role`); thiếu/sai/hết hạn trả `401`.<br>- Cổng webhook bắt buộc header `X-Webhook-Key` khớp khóa riêng của từng kênh trong `.env`; thiếu/sai trả `401 WEBHOOK_KEY_INVALID` ngay trước khi phân tích payload.<br>- Kiểm tra kiểu dữ liệu, độ dài, giá trị âm/vượt biên ở middleware validation (`400 VALIDATION_ERROR`).<br>- Cấu hình CORS theo danh sách nguồn Web được phép; ẩn stack trace nội bộ khi trả `500`. |
| **Tầng Business (Services)** | Phân quyền RBAC & Chốt quy tắc nghiệp vụ | - Toàn bộ quyết định phân quyền vai trò (`Owner` / `Staff`) theo ngữ cảnh `req.user.role` được kiểm tra thống nhất tại tầng Business Services (`403 FORBIDDEN_ROLE` nếu `Staff` gọi chức năng chỉ dành cho `Owner`).<br>- Băm mật khẩu bằng `bcrypt` (tối thiểu 10–12 vòng), không lưu hoặc trả về mật khẩu gốc; chặn đăng nhập tài khoản `is_active = false` (`401 AUTH_ACCOUNT_DISABLED`).<br>- Chặn nhảy bước máy trạng thái đợt xuất và kiểm tra số đếm kiểm kê `new_on_hand >= reserved`. |
| **Tầng Persistence (Repositories & MySQL)** | Chống SQL Injection & Toàn vẹn ACID | - 100% truy vấn dùng **Parameterized Query** (`?` placeholder của `mysql2`), tuyệt đối không ghép chuỗi trực tiếp từ input người dùng.<br>- Khóa cứng chống trùng bằng `UNIQUE(channel_id, event_id)` trên `webhook_events` và `UNIQUE(channel_id, channel_order_id)` trên `orders`.<br>- Giao dịch ACID kết hợp `SELECT ... FOR UPDATE` khi giữ tồn, kiểm kê, gom đơn tạo đợt và bàn giao trừ tồn (sắp xếp khóa theo `variant_id` tăng dần để tránh deadlock). |

---

## 6. Sơ đồ triển khai (Deployment Diagram) và tổ chức mã nguồn

![Sơ đồ triển khai hệ thống BatchDock](diagrams/tuan-5-so-do-trien-khai.png)

[Mã nguồn Mermaid có thể chỉnh sửa](diagrams/tuan-5-so-do-trien-khai.mmd)

### Giao thức kết nối giữa các nút triển khai
- **Trình duyệt Web (`Chrome` / `Edge ≥ 1280×720`) ↔ Máy chủ Ứng dụng:** Tải gói tĩnh ReactJS và gọi API qua **`HTTPS / REST JSON`** kèm `Authorization: Bearer <JWT>`.
- **Ứng dụng Android APK (`Kotlin`) ↔ Máy chủ Ứng dụng:** Kết nối qua **`HTTPS / REST JSON`** bằng cấu hình `BASE_URL` trỏ tới cùng địa chỉ backend triển khai; kiểm tra kết nối qua `GET /api/health`.
- **3 Bộ mô phỏng kênh ↔ Máy chủ Ứng dụng:** Gửi HTTP `POST /api/webhook/:channel` (`JSON`) kèm `X-Webhook-Key` riêng từng kênh.
- **Backend Node.js/Express ↔ Máy chủ MySQL 8.0:** Kết nối nội bộ qua **`TCP / MySQL` (cổng `3306`)** sử dụng connection pool (`utf8mb4`, múi giờ lưu trữ `UTC`).

### Cấu trúc thư mục mã nguồn dự kiến (cho giai đoạn thi công Tuần 7–10)

```text
app/
├── docs/                # Tài liệu yêu cầu, Use Case, kiến trúc, API, payload, ERD, mockup
├── backend/             # Node.js / Express REST API (routes, middlewares, controllers, adapters, services, repositories, migrations, seeds, tests)
├── web/                 # Website quản trị ReactJS (pages, components, services, hooks, styles)
├── android/             # Dự án Android Studio bằng Kotlin (ui, data/api, model)
└── simulators/          # 3 kịch bản mô phỏng Shopee, Lazada, TikTok Shop
```

---

## 7. Liên kết đồng bộ tài liệu thiết kế Tuần 5

- **Hợp đồng API chi tiết (46 endpoint, bảng 21 mã lỗi chuẩn, response mẫu và ánh xạ `UC-01..UC-20`):** [api-contract.md](api-contract.md).
- **Payload mẫu 3 kênh (`ORDER_CREATED` & `ORDER_STATUS_CHANGE` cho Shopee, Lazada, TikTok Shop):** [sample-payloads.md](sample-payloads.md).
- **Máy trạng thái đơn/đợt và quy tắc nghiệp vụ:** [business-flow.md](business-flow.md).
- **Mô hình dữ liệu ERD (đã chốt mức vật lý MySQL 8.0 gồm 15 bảng chuẩn 3NF/BCNF ở Tuần 6):** [erd.md](erd.md).
- **Thiết kế giao diện Mockup Web ReactJS & Android Kotlin + Ma trận truy vết `Entity ↔ Screen` (Tuần 6):** [mockups/README.md](mockups/README.md).
