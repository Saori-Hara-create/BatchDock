# Tuần 7 — Xây dựng Nền tảng Hệ thống và Tích hợp Đơn Đa Kênh

## 1. Mục tiêu tuần 7

Chuyển toàn bộ thiết kế đã khóa ở [Tuần 5](Tuan_5_Thiet_ke_kien_truc.md) và [Tuần 6](Tuan_6_Thiet_ke_du_lieu_va_giao_dien.md) sang mã nguồn chạy thật trên nền **MySQL 8.0 + Node.js/Express + ReactJS + Android Kotlin**, hoàn thành bước đầu của **Chương 4 (Triển khai)** theo `H01` Mục 9 Tuần 7 (`PI 3.1`, `PI 3.2`, `PI 3.3`, `PI 3.4`):

- Dựng cơ sở dữ liệu MySQL 8.0 đầy đủ **15 bảng chuẩn 3NF/BCNF** (`13` chỉ mục, `GENERATED ALWAYS AS (on_hand - reserved) STORED`, `CHECK`, `UNIQUE`, `FK`) từ kịch bản migration và dữ liệu mẫu `seed`.
- Xây dựng Backend REST API theo kiến trúc **3 tầng** (`routes → controllers → services → repositories` + `adapters/`), triển khai Auth/JWT, phân quyền `Owner`/`Staff`, quản lý tài khoản nhân viên, sản phẩm/biến thể SKU, kênh & phí sàn, ánh xạ SKU đa kênh (`1:N`), xử lý `unmapped_skus` (`map`/`ignore`), webhook 3 sàn (`Shopee`, `Lazada`, `TikTok Shop`) chống trùng 2 khóa và danh sách/chi tiết đơn hàng.
- Xây dựng **3 bộ mô phỏng** gửi đơn & cập nhật trạng thái qua webhook (`app/simulators/`).
- Xây dựng **Website quản trị ReactJS** (`app/web/`, theme **Xanh Mint**, desktop `≥ 1280×720`) kết nối API thật cho các màn hình `SCR-WEB-01A`, `SCR-WEB-01B`, `SCR-WEB-02`, `SCR-WEB-03`, `SCR-WEB-04` (bao gồm tab `Nhật ký Webhook` chỉ dành cho `Owner`).
- Khởi tạo khung ứng dụng **Android Kotlin / Jetpack Compose** (`app/android/`, theme **Xanh Mint**, màn hình `SCR-AND-01` Đăng nhập JWT & kiểm tra `GET /api/health`) sẵn sàng nối thao tác kho ở Tuần 8.

---

## 2. Cấu trúc mã nguồn đã xây dựng

| Thành phần | Đường dẫn | Nội dung triển khai trong Tuần 7 |
|---|---|---|
| **Quy tắc Git** | [.gitignore](.gitignore) | Chặn `.env`, `node_modules/`, `dist/`, thư mục build Android để bảo vệ khóa bí mật (`NFR-01`). |
| **CSDL & Migration** | [app/backend/sql/001_init_schema.sql](app/backend/sql/001_init_schema.sql), [migrate.js](app/backend/scripts/migrate.js), [seed.js](app/backend/scripts/seed.js) | Khởi tạo 15 bảng theo 4 tầng DDL (0 vòng lặp FK), seed 3 tài khoản (`owner1`, `staff1`, `staff_cu`), 3 kênh (`6,5% / 5,0% / 6,0%`), 3 sản phẩm, 4 biến thể kèm tồn kho `1:1` và 4 ánh xạ SKU. |
| **Backend API 3 tầng** | [app/backend/src/](app/backend/src/app.js) | `config/`, `utils/`, `middlewares/` (JWT, RBAC, `X-Webhook-Key`, error handler), `adapters/` (`shopee`, `lazada`, `tiktok`), `repositories/` (100% truy vấn tham số hóa `?`), `services/`, `controllers/`, `routes/`. |
| **Kiểm thử tự động & Bruno** | [app/backend/tests/week7.api.test.js](app/backend/tests/week7.api.test.js), [app/docs/bruno/](app/docs/bruno/bruno.json) | Bộ **12 ca test** tích hợp **Vitest + Supertest** chạy trực tiếp trên MySQL 8.0 (`batchdock_test`) cùng bộ sưu tập **21 request mẫu Bruno** (`Health`, `Auth`, `Users`, `Products/Variants` đọc & ghi, `Channels` đọc/tạo/cập nhật, `SKU Mappings` đọc & ghi, `Unmapped SKUs resolve`, `Orders & Logs`, `Webhook Logs`, `3` Webhook `ORDER_CREATED` và `ORDER_STATUS_CHANGE`). |
| **3 Bộ mô phỏng kênh** | [app/simulators/](app/simulators/run-all.js) | `shopee.js`, `lazada.js`, `tiktok.js`, `run-all.js` gửi đúng payload mẫu tại [sample-payloads.md](app/docs/sample-payloads.md) (chạy độc lập từng kênh `npm run shopee` / `lazada` / `tiktok` hoặc gộp `npm run all`). |
| **Website ReactJS** | [app/web/src/](app/web/src/App.jsx) | React 18 + Vite, bảng màu **Xanh Mint** (`#062F28` / `#0F766E` / `#2DD4BF` / `#F0FAF7`), đầy đủ thao tác Xem–Thêm–Sửa–Khóa/Ẩn/Tắt có hộp thoại `<dialog>` xác nhận cho `SCR-WEB-01A/01B/02/03/04`, quản lý kênh bán & hiển thị endpoint `POST /api/webhook/{code}` kèm nút sao chép (`CopyEndpointButton`) và trạng thái adapter/key, tải biến thể song song `Promise.all`, bảng đáp ứng (`responsive-table`) và kiểm tra lỗi nhập liệu truy cập tốt (`:user-invalid` + `aria-invalid`). |
| **Khung Android Kotlin** | [app/android/](app/android/app/src/main/java/vn/ictu/batchdock/MainActivity.kt) | Gradle Wrapper **`9.6.0`** (`gradlew.bat`), AGP **`9.4.1`**, Kotlin **`2.2.10`**, [proguard-rules.pro](app/android/app/proguard-rules.pro), Jetpack Compose Material 3 theme **Xanh Mint** (`BatchDockTheme.kt`), `Retrofit + OkHttp` (`BatchDockApi.kt`), màn hình `SCR-AND-01` đăng nhập JWT & kiểm tra `GET /api/health` (đã biên dịch xanh `:app:assembleDebug`). |

> **Phạm vi tách chặng Tuần 7 → Tuần 8:** Theo [kế hoạch phát triển](Ke_hoach_phat_trien_cho_agent.md), trong Tuần 7 đơn nhận từ webhook nếu đủ ánh xạ sẽ ở trạng thái `pending` và đơn thiếu ánh xạ ở `on_hold (unmapped_sku)`. Bước giữ tồn toàn đơn tự động (`pending → ready_to_ship`), kiểm tra lại đơn `PUT /api/orders/:id/status`, nhập kho/kiểm kê, gom đợt xuất và các màn hình thao tác kho Android (`SCR-AND-02..05`) sẽ được triển khai ở **Tuần 8**.

---

## 3. Hướng dẫn chạy và tự kiểm tra (Local Windows)

### Bước 1 — Cấu hình biến môi trường Backend
Sao chép `app/backend/.env.example` thành `app/backend/.env` và điền thông tin MySQL 8.0 cục bộ (`DB_USER`, `DB_PASSWORD`, `DB_NAME=batchdock`, `DB_TEST_NAME=batchdock_test`).

### Bước 2 — Khởi tạo CSDL 15 bảng và nạp dữ liệu mẫu
```powershell
cd D:\OmniRoute\app\backend
npm install
npm run db:reset
```

### Bước 3 — Khởi chạy Backend API (cổng `3000`)
```powershell
cd D:\OmniRoute\app\backend
npm run dev
```

### Bước 4 — Chạy 3 bộ mô phỏng Shopee, Lazada, TikTok Shop
Mở cửa sổ terminal khác khi Backend đang chạy:
```powershell
cd D:\OmniRoute\app\simulators
npm run all
```

### Bước 5 — Khởi chạy Website quản trị ReactJS (cổng `5173`)
```powershell
cd D:\OmniRoute\app\web
npm install
npm run dev
```
Truy cập `http://localhost:5173`, đăng nhập thử bằng:
- **Chủ cửa hàng (`Owner`):** `owner1` / `owner123` (thấy đủ Đơn hàng, Tab Nhật ký Webhook, Ánh xạ SKU, Sản phẩm + giá vốn + phí sàn, Tài khoản nhân viên).
- **Nhân viên (`Staff`):** `staff1` / `staff123` (ẩn mục Tài khoản nhân viên, ẩn Tab Nhật ký Webhook, ẩn giá vốn; vẫn thao tác được Ánh xạ SKU theo `G2`).
- **Tài khoản đã khóa mềm:** `staff_cu` / `staff123` → nhận `401 AUTH_ACCOUNT_DISABLED`.

### Bước 6 — Chạy bộ kiểm thử tự động & kiểm tra chất lượng mã nguồn
```powershell
# Backend Vitest + ESLint
cd D:\OmniRoute\app\backend
$env:NODE_ENV='test'; npm test
npm run lint

# Frontend ESLint + Production Build
cd D:\OmniRoute\app\web
npm run lint
npm run build
```

---

## 4. Kết quả nghiệm thu thực tế đã đo kiểm

| Hạng mục nghiệm thu | Lệnh / Cách kiểm tra | Kết quả thực tế ghi nhận |
|---|---|---|
| **Khởi tạo CSDL MySQL 8.0 (`PI 3.1`)** | `node scripts/migrate.js --reset` & `node scripts/seed.js` trên MySQL `8.0.25` | **Đạt:** Dựng đủ **`15` bảng** (`0` lỗi FK), seed thành công `3` users, `3` channels, `3` products, `4` variants, `4` inventory (`1:1`), `4` sku_channel_mappings. |
| **Kiểm thử tích hợp API (`Vitest + Supertest`)** | `npm test` trên CSDL tách biệt `batchdock_test` | **Đạt `12/12` test (`2.29s`):** phủ đủ `GET /api/health`, `401` sai mật khẩu/SQLi/tài khoản khóa mềm, `403` RBAC Staff, CRUD `PUT/DELETE` sản phẩm & biến thể + tự tạo dòng `inventory (0/0/0)`, `409 DUPLICATE_SKU`, CRUD kênh bán (`POST/PUT /api/channels`), validate `code` & `fee_rate [0..100]`, metadata tích hợp `webhook_endpoint`/`adapter_supported`/`webhook_key_configured` (không lộ secret), chặn webhook `403 CHANNEL_INACTIVE` khi kênh tạm tắt, chuỗi chống trùng 2 khóa webhook (`created → duplicate_event → duplicate_order → duplicate_event`), `409 ORDER_NOT_FOUND` gửi lại thành công, `ignored_stale`, `unmapped_skus` `map` backfill `cost_price` & `ignore` cô lập 1 bản ghi, kích hoạt lại ánh xạ SKU đã tắt mà không ghi đè `cost_price` lịch sử, lọc đa tiêu chí `GET /api/orders` + `GET /api/orders/:id/logs`, và đủ `7/7` giá trị `webhook_logs.result`. |
| **Chạy thật 3 bộ mô phỏng (`PI 3.2`, `PI 3.4`)** | `npm run all` và chạy lẻ từng lệnh `npm run shopee`, `npm run lazada`, `npm run tiktok` vào Backend thật (`batchdock`) | **Đạt 100%:** Tạo `5` đơn (`2` Shopee, `2` Lazada, `1` TikTok `on_hold/unmapped_sku`), `9` bản ghi `webhook_events`; chạy lại từng simulator độc lập trên Windows trả đều `200 duplicate_event`, không nhân đôi đơn. |
| **Website ReactJS chạy thật (`PI 3.2`, `NFR-06`, `NFR-08`)** | `npm run lint`, `npm run build` và kiểm thử trực tiếp trên trình duyệt tại `http://localhost:5173` ở kích thước **`1280×720`** với cả `owner1` và `staff1` | **Đạt:** `0` lỗi ESLint, `vite build` sạch (`1.49s`); trên trình duyệt thực tế (`1280×720`): `0` lỗi console, `0` lỗi mạng ở các luồng đã đăng nhập, `0` tràn ngang (`boundingBox` mọi bảng nằm gọn trong viewport); `owner1` thực hiện đầy đủ CRUD sản phẩm/biến thể, thêm–sửa–bật/tắt kênh bán có hộp thoại xác nhận, sao chép `POST /api/webhook/{code}` (`Đã chép`), xem `Nhật ký Webhook` và cột `Giá vốn`; `staff1` bị ẩn hoàn toàn menu `Tài khoản nhân viên`, tab `Nhật ký Webhook`, cột `Giá vốn` và mọi nút CRUD quản trị. |
| **Biên dịch Android Kotlin (`PI 3.2`)** | `.\gradlew.bat :app:assembleDebug --no-daemon` (Gradle `9.6.0`, AGP `9.4.1`, Kotlin `2.2.10`, JBR `25.0.3`, Android SDK `37`) | **Đạt:** `BUILD SUCCESSFUL` (`38` tác vụ, `0` lỗi), sinh đủ Gradle Wrapper (`gradlew`, `gradlew.bat`, `gradle/wrapper/*`) và tệp `app-debug.apk` sẵn sàng nối màn hình kho `SCR-AND-02..05` ở Tuần 8. |
| **Chất lượng mã nguồn & Bảo mật (`NFR-01`)** | `npm run lint` (`app/backend`) + `gitleaks dir D:\OmniRoute` | **Đạt:** `0` lỗi ESLint Backend; `gitleaks` báo **`no leaks found`** (`app/backend/.env` và `app/android/local.properties` đều bị chặn bởi `.gitignore`). |

> **Lưu ý kỹ thuật đã xử lý trong quá trình chạy thật (`debugging-and-error-recovery`):** (1) Khi chạy `mysql2@3.26.1` trên **Node.js `v24.12.0`** với **MySQL `8.0.25`**, phương thức nhị phân `conn.execute()` bị treo ở tầng giao thức chuẩn bị câu lệnh; đã chuẩn hóa tầng repository sang `conn.query(sql, params)` (vẫn giữ 100% tham số hóa `?` chống SQL Injection theo `NFR-01`) giúp toàn bộ `migrate`, `seed` và **`12/12` ca kiểm thử** chạy ổn định trong ~2,3 giây. (2) Bổ sung `allowPublicKeyRetrieval: true` trong `db.js`, `migrate.js`, `seed.js` để kết nối cục bộ MySQL 8.0 (`caching_sha2_password`) không bị lỗi lấy khóa RSA ngay sau khi khởi động lại Windows/dịch vụ `MySQL80`.

---

## 5. Đối chiếu chuẩn đầu ra `H01` và Kế hoạch 7 ngày Tuần 7

- **`PI 3.1` (5%):** Hoàn thành toàn bộ cấu trúc CSDL MySQL 8.0 gồm 15 bảng, khóa `PK`/`FK`/`UNIQUE`/`CHECK`, cột sinh tự động `available` và 13 chỉ mục từ [erd.md](app/docs/erd.md).
- **`PI 3.2` (5% — chặng 1/2):** Đã dựng và chạy thông suốt Backend Node.js/Express, MySQL 8.0, Website quản trị ReactJS, 3 bộ mô phỏng và khung ứng dụng Android Kotlin.
- **`PI 3.3` & `PI 3.4` (chặng nền tảng):** Hoàn thành JWT, phân quyền RBAC `Owner`/`Staff`, quản lý sản phẩm/SKU/kênh/phí, ánh xạ SKU `1:N`, xử lý `unmapped_skus` và chống trùng webhook 2 khóa có bộ test tự động xác nhận.

| Ngày | Công việc trong ngày | Đầu ra cuối ngày |
|---|---|---|
| Ngày 1 | Thiết lập `.gitignore`, khởi tạo `app/backend`, viết `001_init_schema.sql` (15 bảng 4 tầng DDL) và script `migrate.js` / `seed.js`. | CSDL `batchdock` dựng sạch trên MySQL 8.0 với dữ liệu mẫu ban đầu. |
| Ngày 2 | Triển khai tầng `config`, `middlewares` (JWT, RBAC, `X-Webhook-Key`, `errorHandler`), Auth & Users (`UC-01`, `UC-02`). | API `/api/health`, `/api/auth/*`, `/api/users/*`. |
| Ngày 3 | Triển khai Products, Variants (tự khởi tạo `inventory 0/0/0` trong transaction) và Channels/Phí sàn (`UC-03..UC-05`). | API `/api/products/*`, `/api/variants/*`, `/api/channels/*`. |
| Ngày 4 | Triển khai SKU Mappings `1:N` (tự backfill `order_items` khi `variant_id IS NULL`) và `unmapped_skus` (`map`/`ignore`) (`UC-06..UC-08`). | API `/api/sku-mappings/*`, `/api/unmapped-skus/*`. |
| Ngày 5 | Triển khai 3 Adapter (`Shopee`, `Lazada`, `TikTok Shop`), webhook chống trùng 2 khóa, `webhook_logs`, Orders (`UC-09..UC-12`) và bộ 3 Simulator. | `POST /api/webhook/:channel`, `GET /api/webhook-logs`, `GET /api/orders/*`, `app/simulators/`. |
| Ngày 6 | Viết và chạy trọn bộ kiểm thử tích hợp **Vitest + Supertest** (**`12/12` test**) cùng kiểm tra chạy thật 3 bộ mô phỏng trên MySQL 8.0. | `app/backend/tests/week7.api.test.js` đạt 100%, `0` lỗi ESLint. |
| Ngày 7 | Dựng Website quản trị ReactJS (`app/web/`, theme **Xanh Mint**, `SCR-WEB-01A/01B/02/03/04`, đủ CRUD kênh bán & hiển thị Webhook Endpoint), khung Android Kotlin kèm Gradle Wrapper (`app/android/`, `:app:assembleDebug` xanh), bộ Bruno `21` request, quét `gitleaks` và hoàn thiện báo cáo Tuần 7. | Hồ sơ & mã nguồn Tuần 7 hoàn chỉnh sẵn sàng chuyển sang **Tuần 8 (Tồn kho, Gom đợt & Android kho)**. |
