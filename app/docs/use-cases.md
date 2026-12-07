# Phân tích Tác nhân, Sơ đồ và Đặc tả Use Case — Hệ thống BatchDock

Tài liệu này tổng hợp đầy đủ đầu ra của **Tuần 3 (Phân tích tác nhân và sơ đồ Use Case)** và **Tuần 4 (Đặc tả chi tiết Use Case)** — hoàn thành trọn vẹn chuẩn đầu ra **PI 1.3** trong đề cương `H01_DTC235180026_TRINH_VAN_CHINH_KTPMK22B.docx`, được xây dựng trực tiếp từ bộ yêu cầu tại [requirements.md](requirements.md) (43 FR, 11 NFR).

---

## 1. Phân tích Tác nhân (Actors)

Hệ thống **BatchDock** gồm **2 tác nhân con người nội bộ** và **3 tác nhân hệ thống ngoài (bộ mô phỏng sàn thương mại điện tử)** tương tác với cùng một backend Node.js/Express và cơ sở dữ liệu MySQL.

| STT | Tác nhân | Mã định danh | Loại | Nền tảng tương tác | Phạm vi trách nhiệm và giới hạn quyền |
|---:|---|---|---|---|---|
| 1 | **Chủ cửa hàng** | `Owner` | Tác nhân chính (con người) | Web ReactJS *(toàn bộ)*, Android Kotlin *(thao tác kho)* | Toàn quyền quản trị trên Web: quản lý tài khoản nhân viên (`G1`), CRUD sản phẩm/biến thể/SKU nội bộ/giá vốn, cấu hình kênh và tỷ lệ phí sàn (`fee_rate`), xem nhật ký webhook, điều chỉnh kiểm kê kho (`adjustment`), xem báo cáo doanh thu–giá vốn–phí–lợi nhuận ước tính. **Kế thừa toàn bộ quyền tác nghiệp của Nhân viên** trên Web và Android. |
| 2 | **Nhân viên** | `Staff` | Tác nhân chính (con người) | Web ReactJS, Android Kotlin | Thực hiện vận hành hằng ngày: đăng nhập JWT; xem sản phẩm/SKU/kênh/ánh xạ trên Web & Android; tạo/sửa/tắt ánh xạ SKU và xử lý SKU chưa ánh xạ trên Web (`G2`); xem/lọc đơn và kiểm tra lại đơn `on_hold` trên Web & Android; xem tồn và nhập kho (`stock-in`) trên Web & Android; gom đơn cùng hãng tạo đợt xuất trên Web; cập nhật phiếu nhặt, đóng gói và bàn giao trên Web & Android; xem báo cáo số đơn đã bàn giao trên Web (`G3`). **Không có quyền** sửa sản phẩm/giá vốn/phí sàn, kiểm kê kho, quản lý nhân viên, xem nhật ký webhook hoặc xem doanh thu/lợi nhuận. |
| 3 | **Bộ mô phỏng Shopee** | `Shopee Simulator` | Hệ thống ngoài | REST API / Webhook (`POST /api/webhook/shopee`) | Gửi sự kiện tạo đơn mới (`ORDER_CREATED`) và cập nhật trạng thái nguồn (`ORDER_STATUS_CHANGE`) theo định dạng payload Shopee (`order_sn`, `item_list`, Unix timestamp), xác thực bằng header `X-Webhook-Key` riêng của kênh Shopee. |
| 4 | **Bộ mô phỏng Lazada** | `Lazada Simulator` | Hệ thống ngoài | REST API / Webhook (`POST /api/webhook/lazada`) | Gửi sự kiện tạo đơn mới (`ORDER_CREATED`) và cập nhật trạng thái nguồn (`ORDER_STATUS_CHANGE`) theo định dạng payload Lazada (`order_id`, `order_items`, chuỗi thời gian ISO `+07:00`), xác thực bằng header `X-Webhook-Key` riêng của kênh Lazada. |
| 5 | **Bộ mô phỏng TikTok Shop** | `TikTok Shop Simulator` | Hệ thống ngoài | REST API / Webhook (`POST /api/webhook/tiktok`) | Gửi sự kiện tạo đơn mới (`ORDER_CREATED`) và cập nhật trạng thái nguồn (`ORDER_STATUS_CHANGE`) theo định dạng payload TikTok Shop (`data.order_id`, `data.line_items`, Unix timestamp), xác thực bằng header `X-Webhook-Key` riêng của kênh TikTok Shop. |

> **Quan hệ kế thừa tác nhân:** `Chủ cửa hàng (Owner)` kế thừa mọi ca sử dụng tác nghiệp của `Nhân viên (Staff)`, đồng thời sở hữu riêng các ca sử dụng quản trị danh mục, cấu hình phí sàn, kiểm kê kho, nhật ký webhook và báo cáo tài chính (`UC-02`, `UC-03`, `UC-05`, `UC-11`, `UC-16`, `UC-20`).

---

## 2. Sơ đồ Use Case

Các sơ đồ dưới đây được chia thành **1 sơ đồ tổng quát** và **2 sơ đồ chi tiết theo phân hệ** để tránh chồng chéo đường nối và thể hiện rõ quyền hạn của từng tác nhân cũng như các quan hệ `«include»` và `«extend»`.

### 2.1 Sơ đồ Use Case tổng quát hệ thống BatchDock

![Sơ đồ Use Case tổng quát hệ thống BatchDock](diagrams/tuan-3-use-case-tong-quat.png)

[Mã nguồn Mermaid có thể chỉnh sửa](diagrams/tuan-3-use-case-tong-quat.mmd)

### 2.2 Sơ đồ Use Case phân hệ Xác thực, Danh mục, Ánh xạ SKU và Báo cáo

Sơ đồ chi tiết cho các ca sử dụng `UC-01..UC-08`, `UC-11`, `UC-19`, `UC-20` (phân tách rõ các ca sử dụng chỉ dành riêng cho `Owner` bằng nền tím nhạt và các ca dùng chung giữa `Staff` và `Owner`).

![Sơ đồ Use Case phân hệ Xác thực, Danh mục, Ánh xạ SKU và Báo cáo](diagrams/tuan-3-use-case-quan-tri-sku-va-bao-cao.png)

[Mã nguồn Mermaid có thể chỉnh sửa](diagrams/tuan-3-use-case-quan-tri-sku-va-bao-cao.mmd)

### 2.3 Sơ đồ Use Case phân hệ Tiếp nhận đơn, Xử lý đơn, Tồn kho một kho và Đợt xuất

Sơ đồ chi tiết cho các ca sử dụng `UC-09`, `UC-10`, `UC-12..UC-18`, thể hiện 3 bộ mô phỏng kênh bán gửi sự kiện webhook, quy trình kiểm tra/giữ tồn toàn đơn và luồng gom đợt xuất đến bàn giao trừ tồn đúng một lần.

![Sơ đồ Use Case phân hệ Tiếp nhận đơn, Xử lý đơn, Tồn kho và Đợt xuất](diagrams/tuan-3-use-case-nhan-don-ton-kho-va-dot-xuat.png)

[Mã nguồn Mermaid có thể chỉnh sửa](diagrams/tuan-3-use-case-nhan-don-ton-kho-va-dot-xuat.mmd)

---

## 3. Danh mục Use Case chi tiết và liên kết mã yêu cầu

Toàn bộ **20 Use Case (`UC-01..UC-20`)** dưới đây bao phủ đủ **43/43 yêu cầu chức năng (`FR-*`)** đã chốt trong [requirements.md](requirements.md), đúng quyền từng tác nhân và ranh giới nền tảng Web ReactJS / Android Kotlin (`G4`).

### 3.1 Nhóm 1 — Xác thực và Tài khoản

| Mã UC | Tên Use Case | Tác nhân | Nền tảng | Mã yêu cầu liên kết | Mô tả tóm tắt & Điểm tương thích API/ERD |
|---|---|---|---|---|---|
| **UC-01** | Đăng nhập và xác thực phiên JWT | Owner, Staff | Web, Android | `FR-AUTH-01`, `FR-AUTH-02`, `FR-AUTH-03`, `FR-AUTH-04` | Đăng nhập qua `POST /api/auth/login`, lấy thông tin phiên qua `GET /api/auth/me`; chặn tài khoản bị vô hiệu hóa (`401`) và kiểm tra quyền bằng middleware JWT (`403`). |
| **UC-02** | Quản lý tài khoản nhân viên *(G1)* | Owner | Web | `FR-AUTH-05` | Xem, tạo, sửa và vô hiệu hóa (`soft delete`) tài khoản qua `/api/users`; giữ nguyên lịch sử thao tác cũ của tài khoản bị khóa. |

### 3.2 Nhóm 2 — Sản phẩm, Kênh bán và Ánh xạ SKU

| Mã UC | Tên Use Case | Tác nhân | Nền tảng | Mã yêu cầu liên kết | Mô tả tóm tắt & Điểm tương thích API/ERD |
|---|---|---|---|---|---|
| **UC-03** | Quản lý sản phẩm, biến thể và SKU nội bộ | Owner | Web | `FR-PROD-01`, `FR-PROD-02`, `FR-PROD-03` | Thêm/sửa/vô hiệu hóa sản phẩm và biến thể (`sku` duy nhất, `sale_price`, `cost_price`) qua `/api/products`, `/api/variants`; tự khởi tạo dòng `inventory (0, 0, 0)` khi tạo biến thể. |
| **UC-04** | Xem và tìm kiếm sản phẩm, SKU nội bộ | Owner, Staff | Web, Android | `FR-PROD-04` | Xem danh sách/chi tiết sản phẩm, biến thể và tìm kiếm theo tên/SKU/danh mục qua `GET /api/products`, `GET /api/products/:id`. |
| **UC-05** | Quản lý kênh bán và cấu hình tỷ lệ phí sàn | Owner | Web | `FR-CHAN-01`, `FR-CHAN-05` | Khai báo và cập nhật 3 kênh mô phỏng (`shopee`, `lazada`, `tiktok`) cùng tỷ lệ phí sàn `fee_rate (%)` qua `POST /api/channels`, `PUT /api/channels/:id`. |
| **UC-06** | Xem kênh bán, bảng ánh xạ và SKU chưa ánh xạ | Owner, Staff | Web, Android | `FR-CHAN-02`, `FR-CHAN-04`, `FR-CHAN-05` | Xem danh sách kênh (`GET /api/channels`), tra cứu bảng ánh xạ SKU (`GET /api/sku-mappings`) và danh sách SKU chưa ánh xạ (`GET /api/unmapped-skus`). |
| **UC-07** | Quản lý ánh xạ SKU đa kênh *(G2)* | Owner, Staff | Web | `FR-CHAN-02`, `FR-CHAN-03` | Tạo/sửa/bật-tắt ánh xạ `(channel_id, channel_sku_code) → variant_id` qua `/api/sku-mappings`; hỗ trợ `1:N` từ SKU nội bộ ra nhiều kênh; khi tạo/kích hoạt ánh xạ chỉ cập nhật ngược `variant_id` và `cost_price` cho các dòng đơn chưa gắn biến thể (`variant_id IS NULL`) thuộc đơn đang `on_hold`. |
| **UC-08** | Xử lý SKU chưa ánh xạ (`unmapped_skus`) *(G2)* | Owner, Staff | Web | `FR-CHAN-04`, `FR-CHAN-02` | Chọn `map` (mở rộng `«extend»` từ `UC-07` khi chọn `map`) để gắn mã SKU lạ vào biến thể nội bộ, cập nhật các dòng `unmapped_skus` cùng `(channel_id, channel_sku_code)` và dòng đơn `on_hold` liên quan; hoặc chọn `ignore` để ẩn khỏi danh sách chờ (`POST /api/unmapped-skus/:id/resolve`). |

### 3.3 Nhóm 3 — Tiếp nhận đơn và sự kiện từ bộ mô phỏng

| Mã UC | Tên Use Case | Tác nhân | Nền tảng | Mã yêu cầu liên kết | Mô tả tóm tắt & Điểm tương thích API/ERD |
|---|---|---|---|---|---|
| **UC-09** | Tiếp nhận đơn hàng mới từ bộ mô phỏng (`ORDER_CREATED`) | Shopee, Lazada, TikTok Shop Simulator | API/Webhook | `FR-SIM-01..05`, `FR-INV-04`, `FR-INV-06`, `FR-INV-07` | Xác thực `X-Webhook-Key`, chuẩn hóa payload 3 sàn về schema chung (UTC), chống lặp sự kiện `(channel_id, event_id)` và chống trùng đơn `(channel_id, channel_order_id)`, ghi `webhook_logs`, kiểm tra ánh xạ & tồn khả dụng (cộng dồn theo `variant_id`) để giữ tồn toàn đơn (`ready_to_ship`) hoặc tạm giữ (`on_hold`). |
| **UC-10** | Tiếp nhận sự kiện cập nhật trạng thái nguồn (`ORDER_STATUS_CHANGE`) | Shopee, Lazada, TikTok Shop Simulator | API/Webhook | `FR-SIM-01..06` | Xác thực `X-Webhook-Key`, chống lặp `(channel_id, event_id)`, tìm đơn (`409 ORDER_NOT_FOUND` nếu chưa có), chỉ cập nhật `channel_status` và `channel_status_at` khi mới hơn (bỏ qua nếu cũ `ignored_stale`); **giữ nguyên `orders.status` nội bộ và tồn kho**. |
| **UC-11** | Tra cứu nhật ký tiếp nhận webhook | Owner | Web | `FR-SIM-07` | Xem và lọc lịch sử các lượt gọi webhook đã xác thực (tạo mới, cập nhật, trùng, cũ, lỗi payload) qua `GET /api/webhook-logs`. |

### 3.4 Nhóm 4 — Quản lý và xử lý đơn hàng tập trung

| Mã UC | Tên Use Case | Tác nhân | Nền tảng | Mã yêu cầu liên kết | Mô tả tóm tắt & Điểm tương thích API/ERD |
|---|---|---|---|---|---|
| **UC-12** | Xem, lọc danh sách và chi tiết đơn hàng tập trung | Owner, Staff | Web, Android | `FR-ORD-01`, `FR-ORD-02`, `FR-ORD-04`, `FR-ORD-05` | Xem danh sách đơn đa kênh, lọc theo kênh/trạng thái/hãng vận chuyển/mã đơn/thời gian (`GET /api/orders`), xem chi tiết đơn tách biệt `status` nội bộ & `channel_status` nguồn kèm `hold_reason` và lịch sử trạng thái (`GET /api/orders/:id`, `/logs`). |
| **UC-13** | Kiểm tra lại đơn tạm giữ (`on_hold`) và giữ tồn | Owner, Staff | Web, Android | `FR-ORD-03`, `FR-ORD-04`, `FR-INV-04`, `FR-INV-06`, `FR-INV-07` | Sau khi bổ sung ánh xạ SKU hoặc nhập kho, gọi `PUT /api/orders/:id/status` (`status: "confirmed"`) để kiểm tra lại toàn đơn: đủ thì giữ tồn và sang `ready_to_ship` (xóa `hold_reason`); gọi lặp trên đơn đã `ready_to_ship` không giữ tồn lần hai. |

### 3.5 Nhóm 5 — Quản lý tồn kho một kho

| Mã UC | Tên Use Case | Tác nhân | Nền tảng | Mã yêu cầu liên kết | Mô tả tóm tắt & Điểm tương thích API/ERD |
|---|---|---|---|---|---|
| **UC-14** | Xem số dư tồn kho và lịch sử biến động tồn | Owner, Staff | Web, Android | `FR-INV-01`, `FR-INV-05` | Xem tồn kho (`on_hand`, `reserved`, `available = on_hand - reserved`), lọc hàng sắp hết và tra cứu sổ cái biến động (`GET /api/inventory`, `/:variantId/transactions`). |
| **UC-15** | Nhập kho bổ sung (`stock_in`) | Owner, Staff | Web, Android | `FR-INV-02`, `FR-INV-05` | Nhập thêm hàng (`quantity > 0`, bắt buộc lý do) qua `POST /api/inventory/stock-in`; tăng `on_hand` và `available`, giữ nguyên `reserved` và ghi lịch sử `stock_in`. |
| **UC-16** | Điều chỉnh / kiểm kê tồn kho (`adjustment`) | Owner | Web | `FR-INV-03`, `FR-INV-05` | Đặt lại số đếm thực tế `new_on_hand` qua `POST /api/inventory/adjustment`; chặn nếu `new_on_hand < reserved` (`409 INVENTORY_BELOW_RESERVED`, còn thiếu trường/sai kiểu trả `400 VALIDATION_ERROR`), tính lại `available` và ghi lịch sử `adjustment`. |

### 3.6 Nhóm 6 — Gom đơn và quản lý đợt xuất kho

| Mã UC | Tên Use Case | Tác nhân | Nền tảng | Mã yêu cầu liên kết | Mô tả tóm tắt & Điểm tương thích API/ERD |
|---|---|---|---|---|---|
| **UC-17** | Gom đơn theo hãng vận chuyển tạo đợt xuất và phiếu nhặt | Owner, Staff | Web | `FR-BAT-01`, `FR-BAT-02`, `FR-BAT-04`, `FR-BAT-05` | Chọn tập đơn `ready_to_ship`, cùng `shipping_carrier` và `batch_id IS NULL` gửi `POST /api/batches`; kiểm tra nguyên tử (sai 1 đơn trả `409` rollback cả nhóm), chuyển đơn sang `in_batch` và cộng gộp `batch_pick_items` theo `variant_id`. |
| **UC-18** | Xem đợt xuất, cập nhật phiếu nhặt và tiến độ đóng gói–bàn giao | Owner, Staff | Web, Android *(trọng tâm)* | `FR-BAT-03`, `FR-BAT-05`, `FR-BAT-06`, `FR-ORD-04`, `FR-INV-04`, `FR-INV-05`, `FR-INV-06` | Xem chi tiết đợt/phiếu nhặt; chuyển tiến độ tuần tự `created → picking → packing → packed → handed_over` (`PUT /api/batches/:id/status`); cập nhật số lượng tuyệt đối đã nhặt khi ở `picking` (`PUT /api/batches/:id/pick-list`); chặn nhảy bước (`409`); khi `handed_over` cập nhật đơn, lưu `handed_over_at` & `fee_rate_snapshot` và trừ `on_hand`/`reserved` đúng 1 lần (idempotent). |

### 3.7 Nhóm 7 — Báo cáo và lợi nhuận ước tính

| Mã UC | Tên Use Case | Tác nhân | Nền tảng | Mã yêu cầu liên kết | Mô tả tóm tắt & Điểm tương thích API/ERD |
|---|---|---|---|---|---|
| **UC-19** | Xem báo cáo số đơn đã bàn giao theo kênh *(G3)* | Owner, Staff | Web | `FR-RPT-01` | Xem số đơn `handed_over` theo từng kênh, lọc theo ngày bàn giao `UTC+7` (`GET /api/reports/order-count`), không hiển thị giá vốn và lợi nhuận. |
| **UC-20** | Xem báo cáo doanh thu, giá vốn, phí sàn và lợi nhuận ước tính | Owner | Web | `FR-RPT-02`, `FR-RPT-03`, `FR-RPT-04` | Xem báo cáo tổng quan, theo kênh và theo sản phẩm (`GET /api/reports/overview`, `/by-channel`, `/by-product`) lọc theo ngày bàn giao `UTC+7`, kênh, sản phẩm; tính phí từng dòng `round(R_i × fee_rate_snapshot / 100)` (`HALF_UP`) và đếm đơn phân biệt theo sản phẩm. |

---

## 4. Ma trận truy vết đầy đủ từ Yêu cầu chức năng (`FR-*`) sang Use Case

| Nhóm yêu cầu (`requirements.md`) | Danh sách mã FR | Số FR | Use Case bao phủ | Độ phủ |
|---|---|---:|---|---:|
| 1.1 Xác thực & tài khoản | `FR-AUTH-01`, `FR-AUTH-02`, `FR-AUTH-03`, `FR-AUTH-04`, `FR-AUTH-05` | 5 | `UC-01`, `UC-02` | 5/5 (100%) |
| 1.2 Sản phẩm, biến thể & SKU | `FR-PROD-01`, `FR-PROD-02`, `FR-PROD-03`, `FR-PROD-04` | 4 | `UC-03`, `UC-04` | 4/4 (100%) |
| 1.3 Kênh bán & ánh xạ SKU | `FR-CHAN-01`, `FR-CHAN-02`, `FR-CHAN-03`, `FR-CHAN-04`, `FR-CHAN-05` | 5 | `UC-05`, `UC-06`, `UC-07`, `UC-08` | 5/5 (100%) |
| 1.4 Simulator & webhook | `FR-SIM-01`, `FR-SIM-02`, `FR-SIM-03`, `FR-SIM-04`, `FR-SIM-05`, `FR-SIM-06`, `FR-SIM-07` | 7 | `UC-09`, `UC-10`, `UC-11` | 7/7 (100%) |
| 1.5 Danh sách & xử lý đơn | `FR-ORD-01`, `FR-ORD-02`, `FR-ORD-03`, `FR-ORD-04`, `FR-ORD-05` | 5 | `UC-12`, `UC-13` | 5/5 (100%) |
| 1.6 Tồn kho một kho | `FR-INV-01`, `FR-INV-02`, `FR-INV-03`, `FR-INV-04`, `FR-INV-05`, `FR-INV-06`, `FR-INV-07` | 7 | `UC-14`, `UC-15`, `UC-16`, `UC-09`, `UC-13`, `UC-18` | 7/7 (100%) |
| 1.7 Gom đơn & đợt xuất | `FR-BAT-01`, `FR-BAT-02`, `FR-BAT-03`, `FR-BAT-04`, `FR-BAT-05`, `FR-BAT-06` | 6 | `UC-17`, `UC-18` | 6/6 (100%) |
| 1.8 Báo cáo lợi nhuận | `FR-RPT-01`, `FR-RPT-02`, `FR-RPT-03`, `FR-RPT-04` | 4 | `UC-19`, `UC-20` | 4/4 (100%) |
| **Tổng cộng** | **43 mã FR** | **43** | **20 Use Case (`UC-01..UC-20`)** | **43/43 (100%)** |

---

## 5. Đối chiếu với đề cương H01 (PI 1.3 & Tuần 3) và quy ước thiết kế

- **Phạm vi Tuần 3 (đã hoàn thành):** Xác định đủ Chủ cửa hàng, Nhân viên và ba bộ mô phỏng (Shopee, Lazada, TikTok Shop); dựng sơ đồ Use Case tổng quát và 2 sơ đồ chi tiết bao phủ đầy đủ đăng nhập/phân quyền, sản phẩm/SKU, ánh xạ SKU, nhận và xử lý đơn, tồn kho một kho, gom đơn/đợt xuất và báo cáo lợi nhuận ước tính; liên kết 100% mã `FR-*` và khớp đúng quyền/nền tảng của [requirements.md](requirements.md).
- **Quy ước thiết kế kế thừa từ Tuần 2 (`G1..G5` đã thống nhất):**
  - `UC-02` (Quản lý tài khoản nhân viên — `G1`), `UC-07`/`UC-08` (Nhân viên thao tác ánh xạ SKU trên Web — `G2`), `UC-19` (Nhân viên xem số đơn đã bàn giao — `G3`), và ranh giới thao tác trên Web ReactJS vs Android Kotlin (`G4`: Android xem SP/SKU/Ánh xạ/Đơn/Tồn và thao tác Nhập kho, Kiểm tra lại đơn `on_hold`, Phiếu nhặt, Đóng gói, Bàn giao; không quản trị danh mục, tạo đợt hay xem báo cáo trên Android).

---

## 6. Đặc tả chi tiết các Use Case chính

Mục này trình bày đặc tả chi tiết cho **15 Use Case trọng tâm** theo **biểu mẫu 10 mục chuẩn** (tách riêng phần luồng nghiệp vụ thuần ngôn ngữ tự nhiên với dòng ghi chú đối chiếu hợp đồng API ở bên dưới từng bảng), kèm bảng tóm tắt **5 Use Case tra cứu và quản trị bổ trợ** để bao phủ trọn vẹn toàn bộ 20 Use Case của hệ thống.

---

### 6.1 Nhóm Xác thực nền tảng

#### Đặc tả UC-01 — Đăng nhập và xác thực phiên làm việc

| Mục | Nội dung đặc tả |
|---|---|
| **1. Tên Use Case** | Đăng nhập và xác thực phiên làm việc |
| **2. Mã định danh** | `UC-01` |
| **3. Tác nhân chính** | Chủ cửa hàng (`Owner`), Nhân viên (`Staff`) — trên Web ReactJS và Android Kotlin |
| **4. Tổng quan** | Cho phép người dùng nội bộ đăng nhập bằng tên đăng nhập và mật khẩu để mở phiên làm việc có phân quyền tương ứng trên Web hoặc ứng dụng Android. |
| **5. Độ ưu tiên** | `Must` |
| **6. Mối quan hệ** | Là tiền điều kiện bắt buộc cho mọi ca sử dụng nội bộ (`UC-02..UC-08`, `UC-11..UC-20`). |
| **7. Tiền điều kiện** | Người dùng đã có tài khoản đang hoạt động trong hệ thống và đang ở màn hình đăng nhập trên Web hoặc Android. |
| **8. Dòng sự kiện chính** | 1. Tác nhân mở màn hình đăng nhập và nhập tên đăng nhập cùng mật khẩu.<br>2. Tác nhân chọn lệnh *Đăng nhập*.<br>3. Hệ thống kiểm tra dữ liệu đầu vào không để trống.<br>4. Hệ thống tra cứu tài khoản theo tên đăng nhập và kiểm tra trạng thái hoạt động.<br>5. Hệ thống đối chiếu mật khẩu nhập vào với mật khẩu đã băm lưu trong hệ thống.<br>6. Hệ thống cấp phiên làm việc có thời hạn kèm thông tin vai trò (`Owner` hoặc `Staff`).<br>7. Hệ thống chuyển người dùng vào màn hình chính và hiển thị đúng nhóm chức năng theo vai trò và nền tảng. |
| **9. Dòng sự kiện thay thế & ngoại lệ** | - **E1 (Tại bước 3 — Thiếu thông tin):** Tên đăng nhập hoặc mật khẩu để trống → Hệ thống hiển thị thông báo yêu cầu nhập đủ thông tin, giữ nguyên màn hình đăng nhập.<br>- **E2 (Tại bước 4–5 — Sai thông tin hoặc tài khoản bị khóa):** Không tìm thấy tài khoản, tài khoản đang bị vô hiệu hóa hoặc mật khẩu không khớp → Hệ thống từ chối đăng nhập, hiển thị thông báo lỗi chung (không tiết lộ tên đăng nhập có tồn tại hay không).<br>- **E3 (Sau khi đăng nhập — Phiên hết hạn):** Khi người dùng gọi thao tác nội bộ với phiên đã hết hạn hoặc không hợp lệ → Hệ thống từ chối truy cập và yêu cầu đăng nhập lại. |
| **10. Hậu điều kiện** | - **Thành công:** Người dùng được xác thực vai trò hợp lệ và mở đúng không gian làm việc theo quyền.<br>- **Thất bại:** Không cấp phiên làm việc; không lộ thông tin nhạy cảm. |

*Đối chiếu API & Yêu cầu:* `POST /api/auth/login`, `GET /api/auth/me` | `FR-AUTH-01..04`, `NFR-01` | Kịch bản kiểm thử: `SC-01`, `SC-02`.

---

### 6.2 Nhóm Sản phẩm, Kênh bán và Ánh xạ SKU

#### Đặc tả UC-03 — Quản lý sản phẩm, biến thể và SKU nội bộ

| Mục | Nội dung đặc tả |
|---|---|
| **1. Tên Use Case** | Quản lý sản phẩm, biến thể và SKU nội bộ |
| **2. Mã định danh** | `UC-03` |
| **3. Tác nhân chính** | Chủ cửa hàng (`Owner`) — trên Web ReactJS |
| **4. Tổng quan** | Cho phép Chủ cửa hàng tạo mới, cập nhật hoặc vô hiệu hóa sản phẩm gốc và các biến thể kèm mã SKU nội bộ duy nhất, giá bán tham chiếu và giá vốn, đồng thời tự khởi tạo số dư tồn ban đầu cho biến thể mới. |
| **5. Độ ưu tiên** | `Must` |
| **6. Mối quan hệ** | Không có `«include»`/`«extend»` trực tiếp; là nguồn dữ liệu gốc cho `UC-07` và tồn kho `UC-14..UC-16`. |
| **7. Tiền điều kiện** | Chủ cửa hàng đã đăng nhập thành công (`UC-01`) trên Web ReactJS với vai trò `Owner`. |
| **8. Dòng sự kiện chính** | 1. Chủ cửa hàng mở màn hình quản lý sản phẩm và chọn *Thêm sản phẩm* (hoặc chọn một sản phẩm hiện có để thêm biến thể).<br>2. Chủ cửa hàng nhập thông tin sản phẩm (tên, mô tả, danh mục, ảnh minh họa) và thông tin biến thể (tên biến thể, thuộc tính màu/cỡ, mã SKU nội bộ, giá bán, giá vốn).<br>3. Chủ cửa hàng chọn *Lưu*.<br>4. Hệ thống kiểm tra quyền `Owner`, định dạng trường bắt buộc, tính không âm của giá bán/giá vốn và tính duy nhất của mã SKU nội bộ.<br>5. Hệ thống lưu thông tin sản phẩm và biến thể mới.<br>6. Hệ thống tự động khởi tạo bản ghi tồn kho ban đầu cho biến thể mới với tồn thực tế = 0, đã giữ = 0 và khả dụng = 0.<br>7. Hệ thống hiển thị thông báo thành công và cập nhật danh sách sản phẩm/biến thể. |
| **9. Dòng sự kiện thay thế & ngoại lệ** | - **A1 (Tại bước 1 — Cập nhật sản phẩm/biến thể):** Chủ cửa hàng chọn sản phẩm hoặc biến thể hiện có, sửa thông tin rồi chọn *Lưu*. Hệ thống kiểm tra trùng SKU (nếu đổi SKU) và lưu cập nhật; việc đổi giá vốn chỉ áp dụng cho các dòng đơn được ánh xạ về sau, không sửa ngược đơn cũ.<br>- **A2 (Tại bước 1 — Vô hiệu hóa):** Chủ cửa hàng chọn *Vô hiệu hóa* sản phẩm hoặc biến thể; hệ thống chuyển trạng thái ngừng hoạt động (xóa mềm) để giữ nguyên lịch sử đơn hàng và tồn kho cũ.<br>- **E1 (Tại bước 4 — Trùng mã SKU nội bộ):** Mã SKU nội bộ đã tồn tại → Hệ thống từ chối lưu, báo lỗi trùng SKU và giữ nguyên dữ liệu cũ.<br>- **E2 (Tại bước 4 — Giá không hợp lệ):** Thiếu tên/SKU hoặc giá bán/giá vốn nhỏ hơn 0 → Hệ thống báo lỗi chi tiết theo trường và không lưu.<br>- **E3 (Tại bước 4 — Sai vai trò):** Tài khoản `Staff` cố gọi thao tác ghi → Hệ thống từ chối truy cập do không đủ quyền. |
| **10. Hậu điều kiện** | - **Thành công:** Sản phẩm/biến thể được lưu hoặc vô hiệu hóa đúng quy tắc; mỗi biến thể mới có đúng một bản ghi tồn kho `(0 / 0 / 0)`.<br>- **Thất bại:** Dữ liệu danh mục và tồn kho không bị thay đổi. |

*Đối chiếu API & Yêu cầu:* `POST /api/products`, `PUT/DELETE /api/products/:id`, `POST /api/products/:productId/variants`, `PUT/DELETE /api/variants/:id` | `FR-PROD-01..03` | Kịch bản kiểm thử: `SC-03`, `SC-04`.

---

#### Đặc tả UC-05 — Quản lý kênh bán và cấu hình tỷ lệ phí sàn

| Mục | Nội dung đặc tả |
|---|---|
| **1. Tên Use Case** | Quản lý kênh bán và cấu hình tỷ lệ phí sàn |
| **2. Mã định danh** | `UC-05` |
| **3. Tác nhân chính** | Chủ cửa hàng (`Owner`) — trên Web ReactJS |
| **4. Tổng quan** | Cho phép Chủ cửa hàng khai báo và cập nhật thông tin 3 kênh bán mô phỏng (`Shopee`, `Lazada`, `TikTok Shop`) cùng tỷ lệ phí sàn (`%`) dùng để ước tính lợi nhuận khi bàn giao đơn. |
| **5. Độ ưu tiên** | `Must` |
| **6. Mối quan hệ** | Cung cấp tỷ lệ phí sàn hiện hành cho bước chốt bàn giao trong `UC-18` và báo cáo `UC-20`. |
| **7. Tiền điều kiện** | Chủ cửa hàng đã đăng nhập thành công (`UC-01`) trên Web ReactJS với vai trò `Owner`. |
| **8. Dòng sự kiện chính** | 1. Chủ cửa hàng mở màn hình *Cấu hình kênh bán*.<br>2. Hệ thống hiển thị danh sách các kênh hiện có kèm mã kênh, tên kênh, tỷ lệ phí sàn (`%`) và trạng thái.<br>3. Chủ cửa hàng chọn một kênh cần cập nhật (ví dụ Shopee) và nhập tỷ lệ phí sàn mới (ví dụ `6,5%`).<br>4. Chủ cửa hàng chọn *Lưu cấu hình*.<br>5. Hệ thống kiểm tra quyền `Owner` và xác thực tỷ lệ phí nằm trong khoảng từ `0%` đến `100%`.<br>6. Hệ thống lưu tỷ lệ phí mới cho kênh và ghi nhận thời điểm cập nhật.<br>7. Hệ thống hiển thị thông báo cập nhật thành công và làm mới danh sách kênh. |
| **9. Dòng sự kiện thay thế & ngoại lệ** | - **A1 (Tại bước 3 — Thêm kênh mới):** Chủ cửa hàng chọn *Thêm kênh*, nhập mã kênh duy nhất, tên kênh và tỷ lệ phí sàn; hệ thống kiểm tra không trùng mã kênh rồi tạo mới.<br>- **E1 (Tại bước 5 — Tỷ lệ phí ngoài phạm vi):** Tỷ lệ phí nhỏ hơn `0` hoặc lớn hơn `100` (hoặc không phải số) → Hệ thống từ chối lưu và thông báo lỗi dữ liệu.<br>- **E2 (Tại bước 5 — Trùng mã kênh):** Khi thêm mới, mã kênh đã tồn tại → Hệ thống từ chối và báo lỗi trùng.<br>- **E3 (Tại bước 5 — Sai vai trò):** Nhân viên (`Staff`) cố gọi thao tác thêm/sửa kênh → Hệ thống từ chối truy cập.<br>- **Lưu ý nghiệp vụ:** Việc đổi tỷ lệ phí sàn chỉ áp dụng cho các đơn bàn giao sau thời điểm cập nhật; số liệu báo cáo của các đơn đã bàn giao trước đó giữ nguyên không đổi. |
| **10. Hậu điều kiện** | - **Thành công:** Cấu hình kênh và tỷ lệ phí mới được lưu; số liệu lịch sử của các đơn đã bàn giao không bị thay đổi.<br>- **Thất bại:** Cấu hình kênh giữ nguyên như trước khi thao tác. |

*Đối chiếu API & Yêu cầu:* `GET/POST /api/channels`, `PUT /api/channels/:id` | `FR-CHAN-01`, `FR-CHAN-05` | Kịch bản kiểm thử: `SC-05`, `SC-26`.

---

#### Đặc tả UC-07 — Quản lý ánh xạ SKU đa kênh

| Mục | Nội dung đặc tả |
|---|---|
| **1. Tên Use Case** | Quản lý ánh xạ SKU đa kênh |
| **2. Mã định danh** | `UC-07` |
| **3. Tác nhân chính** | Nhân viên (`Staff`), Chủ cửa hàng (`Owner`) — trên Web ReactJS |
| **4. Tổng quan** | Cho phép tạo, sửa hoặc bật/tắt liên kết từ mã SKU của từng kênh mô phỏng về biến thể nội bộ, đồng thời tự động cập nhật ngược biến thể và giá vốn chỉ cho các dòng đơn chưa gắn biến thể (`variant_id IS NULL`) thuộc các đơn đang tạm giữ có cùng kênh và mã SKU kênh. |
| **5. Độ ưu tiên** | `Must` |
| **6. Mối quan hệ** | Mở rộng (`«extend»`) cho `UC-08` khi nhân viên chọn thao tác ánh xạ từ danh sách SKU chưa ánh xạ. |
| **7. Tiền điều kiện** | Người dùng đã đăng nhập (`UC-01`) trên Web ReactJS; kênh bán và biến thể nội bộ mục tiêu đều đang hoạt động. |
| **8. Dòng sự kiện chính** | 1. Tác nhân mở màn hình *Ánh xạ SKU* và chọn *Thêm ánh xạ mới*.<br>2. Tác nhân chọn kênh bán, nhập mã SKU kênh và chọn biến thể nội bộ tương ứng.<br>3. Tác nhân chọn *Lưu ánh xạ*.<br>4. Hệ thống kiểm tra kênh bán, biến thể nội bộ hợp lệ và cặp `(kênh, mã SKU kênh)` chưa có ánh xạ đang hoạt động.<br>5. Hệ thống lưu bản ghi ánh xạ ở trạng thái hoạt động.<br>6. Hệ thống tự động tìm các dòng hàng chưa gắn biến thể thuộc các đơn đang tạm giữ cùng kênh và mã SKU kênh đó để điền biến thể nội bộ và sao chép giá vốn hiện tại của biến thể vào dòng hàng.<br>7. Hệ thống tự động chuyển các bản ghi đang chờ xử lý tương ứng trong danh sách SKU chưa ánh xạ sang trạng thái đã ánh xạ.<br>8. Hệ thống thông báo lưu thành công và cập nhật bảng ánh xạ. |
| **9. Dòng sự kiện thay thế & ngoại lệ** | - **A1 (Tại bước 4 — Kích hoạt lại ánh xạ đã tắt):** Cặp `(kênh, mã SKU kênh)` đã từng tồn tại nhưng đang ở trạng thái ngừng hoạt động → Hệ thống cập nhật biến thể đích mới, bật lại trạng thái hoạt động và thực hiện tiếp bước 6–8.<br>- **A2 (Tại bước 1 — Sửa hoặc tắt ánh xạ):** Tác nhân chỉnh sửa biến thể đích của ánh xạ hiện có hoặc chọn *Tắt ánh xạ*; khi tắt, hệ thống chuyển bản ghi sang ngừng hoạt động mà không xóa lịch sử các đơn đã tạo.<br>- **E1 (Tại bước 4 — Trùng cặp đang hoạt động):** Cặp `(kênh, mã SKU kênh)` đã có ánh xạ đang hoạt động → Hệ thống từ chối và báo lỗi trùng ánh xạ.<br>- **E2 (Tại bước 4 — Dữ liệu không hợp lệ):** Thiếu mã SKU kênh, kênh hoặc biến thể không tồn tại/ngừng hoạt động → Hệ thống báo lỗi và không lưu. |
| **10. Hậu điều kiện** | - **Thành công:** Ánh xạ được lưu/cập nhật/tắt đúng trạng thái; các dòng đơn đang tạm giữ khớp `(kênh, mã SKU kênh)` đã có biến thể và giá vốn để nhân viên kiểm tra lại ở `UC-13`.<br>- **Thất bại:** Bảng ánh xạ và các dòng đơn giữ nguyên. |

*Đối chiếu API & Yêu cầu:* `GET/POST /api/sku-mappings`, `PUT/DELETE /api/sku-mappings/:id` | `FR-CHAN-02`, `FR-CHAN-03` | Kịch bản kiểm thử: `SC-06`, `SC-07`.

---

#### Đặc tả UC-08 — Xử lý SKU chưa ánh xạ

| Mục | Nội dung đặc tả |
|---|---|
| **1. Tên Use Case** | Xử lý SKU chưa ánh xạ |
| **2. Mã định danh** | `UC-08` |
| **3. Tác nhân chính** | Nhân viên (`Staff`), Chủ cửa hàng (`Owner`) — trên Web ReactJS |
| **4. Tổng quan** | Cho phép xử lý các mã SKU kênh lạ phát sinh khi tiếp nhận đơn bằng cách ánh xạ về một biến thể nội bộ hoặc ẩn mục đó khỏi danh sách chờ xử lý. |
| **5. Độ ưu tiên** | `Must` |
| **6. Mối quan hệ** | Được mở rộng (`«extend»`) bởi `UC-07` khi tác nhân chọn phương án ánh xạ (`map`). |
| **7. Tiền điều kiện** | Người dùng đã đăng nhập (`UC-01`) trên Web ReactJS và có ít nhất một mã SKU kênh đang ở trạng thái chờ xử lý (`pending`). |
| **8. Dòng sự kiện chính** | 1. Tác nhân mở màn hình *SKU chưa ánh xạ* (mặc định lọc trạng thái chờ xử lý).<br>2. Hệ thống hiển thị danh sách gồm kênh nguồn, mã SKU kênh lạ, mã đơn phát sinh và thời điểm ghi nhận.<br>3. Tác nhân chọn một mục cần xử lý, chọn phương án *Ánh xạ* (`map`) và chọn biến thể nội bộ tương ứng.<br>4. Tác nhân xác nhận lưu.<br>5. Hệ thống thực thi hành vi tạo hoặc kích hoạt lại ánh xạ (`UC-07`) cho cặp `(kênh, mã SKU kênh)` đó.<br>6. Hệ thống cập nhật toàn bộ các bản ghi đang chờ xử lý có cùng `(kênh, mã SKU kênh)` sang trạng thái đã ánh xạ kèm thời điểm xử lý.<br>7. Hệ thống điền biến thể nội bộ và giá vốn hiện hành vào mọi dòng đơn chưa gắn biến thể (`variant_id IS NULL`) của các đơn đang tạm giữ tương ứng (không ghi đè dòng đã ánh xạ trước đó), rồi hiển thị thông báo hoàn tất kèm gợi ý kiểm tra lại các đơn liên quan (`UC-13`). |
| **9. Dòng sự kiện thay thế & ngoại lệ** | - **A1 (Tại bước 3 — Chọn bỏ qua `ignore`):** Tác nhân chọn phương án *Bỏ qua* để ẩn mã SKU khỏi danh sách chờ → Hệ thống chuyển trạng thái bản ghi sang đã bỏ qua (`ignored`) mà không tạo ánh xạ; các đơn liên quan vẫn ở trạng thái tạm giữ cho đến khi đủ điều kiện.<br>- **E1 (Tại bước 4 — Thiếu biến thể khi chọn `map`):** Tác nhân chọn *Ánh xạ* nhưng chưa chọn biến thể nội bộ hợp lệ → Hệ thống từ chối và yêu cầu chọn biến thể.<br>- **E2 (Tại bước 4 — Bản ghi đã được xử lý trước đó):** Mục này đã chuyển khỏi trạng thái chờ xử lý (do người khác xử lý trước) → Hệ thống từ chối thao tác trùng và tải lại danh sách mới nhất. |
| **10. Hậu điều kiện** | - **Thành công (khi `map`):** Có bản ghi ánh xạ hoạt động, mọi mục chờ cùng `(kênh, mã SKU kênh)` chuyển sang đã ánh xạ và các dòng đơn `on_hold` tương ứng đã được gắn biến thể + giá vốn.<br>- **Thành công (khi `ignore`):** Bản ghi chuyển sang đã bỏ qua; đơn liên quan không đổi trạng thái.<br>- **Thất bại:** Toàn bộ giao dịch được hoàn tác, không tạo dữ liệu dở dang. |

*Đối chiếu API & Yêu cầu:* `GET /api/unmapped-skus`, `POST /api/unmapped-skus/:id/resolve` | `FR-CHAN-04`, `FR-CHAN-02` | Kịch bản kiểm thử: `SC-07`, `SC-08`.

---

### 6.3 Nhóm Tiếp nhận đơn và sự kiện từ bộ mô phỏng

#### Đặc tả UC-09 — Tiếp nhận đơn hàng mới từ bộ mô phỏng (`ORDER_CREATED`)

| Mục | Nội dung đặc tả |
|---|---|
| **1. Tên Use Case** | Tiếp nhận đơn hàng mới từ bộ mô phỏng (`ORDER_CREATED`) |
| **2. Mã định danh** | `UC-09` |
| **3. Tác nhân chính** | Bộ mô phỏng Shopee, Bộ mô phỏng Lazada, Bộ mô phỏng TikTok Shop — qua cổng Webhook |
| **4. Tổng quan** | Tiếp nhận thông điệp tạo đơn mới theo định dạng riêng của từng sàn, xác thực khóa kênh, chuẩn hóa về cấu trúc đơn thống nhất, chống trùng theo hai khóa riêng, kiểm tra ánh xạ SKU và tồn kho để giữ tồn toàn đơn hoặc đưa đơn vào tạm giữ. |
| **5. Độ ưu tiên** | `Must` |
| **6. Mối quan hệ** | Bao gồm (`«include»`) bước *Xác thực khóa kênh, chuẩn hóa và ghi nhật ký* và bước *Kiểm tra ánh xạ SKU và giữ tồn toàn đơn*. |
| **7. Tiền điều kiện** | Kênh bán tương ứng đang hoạt động và có khóa xác thực riêng; bộ mô phỏng gửi thông điệp loại tạo đơn mới (`ORDER_CREATED`). |
| **8. Dòng sự kiện chính** | 1. Bộ mô phỏng gửi thông điệp tạo đơn mới kèm khóa xác thực của kênh.<br>2. Hệ thống đối chiếu kênh hợp lệ và kiểm tra khóa xác thực kênh.<br>3. Bộ chuyển đổi của kênh xác thực cấu trúc dữ liệu, chuẩn hóa các trường đơn hàng (mã đơn kênh, hãng vận chuyển, người nhận, dòng hàng, thời điểm theo chuẩn UTC) và lưu nguyên bản dữ liệu gốc.<br>4. Hệ thống kiểm tra cặp `(kênh, mã sự kiện)` và cặp `(kênh, mã đơn kênh)` đều chưa tồn tại.<br>5. Hệ thống tạo đơn mới kèm các dòng hàng, tra ánh xạ hoạt động cho toàn bộ dòng hàng và sao chép giá vốn hiện tại của biến thể vào từng dòng đã ánh xạ.<br>6. Hệ thống cộng dồn số lượng cần xuất theo từng biến thể nội bộ trong đơn và khóa các bản ghi tồn kho liên quan trong cùng một giao dịch.<br>7. Khi mọi dòng đã ánh xạ và tồn khả dụng của mọi biến thể đều lớn hơn hoặc bằng tổng số lượng cần, hệ thống tăng lượng đã giữ (giảm khả dụng tương ứng), ghi sổ biến động giữ tồn, chuyển đơn qua xác nhận sang sẵn sàng xuất (`ready_to_ship`) và ghi lịch sử trạng thái.<br>8. Hệ thống ghi nhận mã sự kiện đã xử lý cùng nhật ký tiếp nhận thành công, rồi phản hồi kết quả tạo đơn mới cho bộ mô phỏng. |
| **9. Dòng sự kiện thay thế & ngoại lệ** | - **E1 (Tại bước 2 — Sai hoặc thiếu khóa xác thực):** Khóa kênh không khớp hoặc thiếu → Hệ thống từ chối ngay yêu cầu, không xử lý dữ liệu.<br>- **E2 (Tại bước 3 — Kênh không hỗ trợ hoặc dữ liệu sai/thiếu trường):** Kênh không thuộc 3 sàn hoặc thiếu trường bắt buộc/số lượng không dương → Hệ thống từ chối yêu cầu; với yêu cầu đã xác thực khóa kênh, hệ thống ghi một dòng nhật ký lỗi.<br>- **A1 (Tại bước 4 — Trùng mã sự kiện):** Cặp `(kênh, mã sự kiện)` đã được xử lý trước đó → Hệ thống ghi nhật ký lượt gửi lặp (`duplicate_event`), phản hồi thành công không xử lý lại, giữ nguyên đơn và tồn kho.<br>- **A2 (Tại bước 4 — Trùng mã đơn kênh):** Mã sự kiện mới nhưng cặp `(kênh, mã đơn kênh)` đã tồn tại → Hệ thống ghi nhật ký trùng đơn (`duplicate_order`), phản hồi thành công mà không tạo đơn mới và không giữ tồn lần hai.<br>- **A3 (Tại bước 5–7 — Có dòng chưa ánh xạ SKU):** Ít nhất một dòng hàng chưa có ánh xạ hoạt động → Hệ thống lưu dòng hàng chưa gắn biến thể (để trống giá vốn), ghi nhận mã SKU lạ vào danh sách chờ ánh xạ, chuyển cả đơn sang tạm giữ (`on_hold`) với lý do thiếu ánh xạ và **không giữ tồn cho bất kỳ dòng nào**.<br>- **A4 (Tại bước 6–7 — Thiếu tồn khả dụng):** Mọi dòng đã ánh xạ nhưng có ít nhất một biến thể có tổng số lượng cộng dồn vượt tồn khả dụng → Hệ thống chuyển cả đơn sang tạm giữ (`on_hold`) với lý do thiếu tồn kho và **không giữ tồn cho bất kỳ dòng nào**. |
| **10. Hậu điều kiện** | - **Thành công (đủ điều kiện):** Đơn ở trạng thái `ready_to_ship`, tồn đã giữ tăng đúng tổng số lượng đơn, có lịch sử đơn, lịch sử tồn, mã sự kiện đã xử lý và nhật ký tiếp nhận.<br>- **Thành công (tạm giữ):** Đơn ở trạng thái `on_hold` kèm đúng lý do, lượng giữ tồn tăng `0`, mã sự kiện và nhật ký được lưu.<br>- **Thất bại / trùng lặp:** Không tạo đơn trùng và không thay đổi số dư tồn kho. |

*Đối chiếu API & Yêu cầu:* `POST /api/webhook/:channel` (`shopee` / `lazada` / `tiktok`) | `FR-SIM-01..05`, `FR-INV-04`, `FR-INV-06`, `FR-INV-07`, `NFR-04`, `NFR-05` | Kịch bản kiểm thử: `SC-09..SC-14`.

---

#### Đặc tả UC-10 — Tiếp nhận sự kiện cập nhật trạng thái nguồn (`ORDER_STATUS_CHANGE`)

| Mục | Nội dung đặc tả |
|---|---|
| **1. Tên Use Case** | Tiếp nhận sự kiện cập nhật trạng thái nguồn (`ORDER_STATUS_CHANGE`) |
| **2. Mã định danh** | `UC-10` |
| **3. Tác nhân chính** | Bộ mô phỏng Shopee, Bộ mô phỏng Lazada, Bộ mô phỏng TikTok Shop — qua cổng Webhook |
| **4. Tổng quan** | Tiếp nhận sự kiện thay đổi trạng thái từ sàn mô phỏng để cập nhật trạng thái nguồn khi sự kiện mới hơn, đồng thời bảo đảm cô lập hoàn toàn trạng thái xử lý kho nội bộ và số dư tồn kho. |
| **5. Độ ưu tiên** | `Must` |
| **6. Mối quan hệ** | Bao gồm (`«include»`) bước *Xác thực khóa kênh, chuẩn hóa và ghi nhật ký*. |
| **7. Tiền điều kiện** | Kênh bán đang hoạt động và có khóa xác thực riêng; đơn hàng mục tiêu đã được tạo trước đó trên hệ thống. |
| **8. Dòng sự kiện chính** | 1. Bộ mô phỏng gửi thông điệp cập nhật trạng thái nguồn kèm khóa xác thực kênh.<br>2. Hệ thống xác thực kênh và khóa xác thực.<br>3. Bộ chuyển đổi chuẩn hóa mã sự kiện, mã đơn kênh, trạng thái nguồn mới và thời điểm phát sinh sự kiện về chuẩn UTC.<br>4. Hệ thống kiểm tra cặp `(kênh, mã sự kiện)` chưa được xử lý trước đó.<br>5. Hệ thống tìm đơn hàng hiện có theo cặp `(kênh, mã đơn kênh)`.<br>6. Hệ thống so sánh thời điểm sự kiện mới nhận với thời điểm trạng thái nguồn đang lưu của đơn và xác nhận sự kiện mới hơn.<br>7. Hệ thống cập nhật riêng trạng thái nguồn và thời điểm trạng thái nguồn (giữ nguyên trạng thái xử lý kho nội bộ và tồn kho), đồng thời ghi nhận mã sự kiện đã xử lý và nhật ký tiếp nhận.<br>8. Hệ thống phản hồi kết quả cập nhật thành công cho bộ mô phỏng. |
| **9. Dòng sự kiện thay thế & ngoại lệ** | - **E1 (Tại bước 2 — Sai khóa xác thực):** Hệ thống từ chối yêu cầu ngay.<br>- **E2 (Tại bước 3 — Dữ liệu sai/thiếu trường):** Thiếu mã đơn, trạng thái hoặc thời điểm hợp lệ → Hệ thống từ chối yêu cầu và ghi nhật ký lỗi.<br>- **A1 (Tại bước 4 — Trùng mã sự kiện):** Cặp `(kênh, mã sự kiện)` đã xử lý trước đó → Hệ thống ghi nhật ký lượt lặp (`duplicate_event`), phản hồi thành công và không cập nhật lại.<br>- **A2 (Tại bước 6 — Sự kiện cũ hơn hoặc bằng):** Thời điểm sự kiện nhỏ hơn hoặc bằng thời điểm trạng thái nguồn đã lưu → Hệ thống bỏ qua cập nhật, ghi nhật ký sự kiện cũ (`ignored_stale`) và phản hồi thành công.<br>- **E3 (Tại bước 5 — Sự kiện đến trước khi có đơn):** Chưa tìm thấy đơn khớp `(kênh, mã đơn kênh)` → Hệ thống ghi nhật ký không tìm thấy đơn (`order_not_found`), **không lưu mã sự kiện vào tập đã xử lý** và phản hồi xung đột tạm thời để bộ mô phỏng gửi lại sau khi đơn được tạo. |
| **10. Hậu điều kiện** | - **Thành công:** Chỉ trạng thái nguồn và thời điểm trạng thái nguồn được cập nhật; trạng thái xử lý nội bộ và số dư tồn kho giữ nguyên hoàn toàn.<br>- **Sự kiện cũ / lặp / chưa có đơn:** Đơn và tồn kho không bị thay đổi; mọi lượt gọi đã xác thực đều có nhật ký. |

*Đối chiếu API & Yêu cầu:* `POST /api/webhook/:channel` | `FR-SIM-01..06`, `NFR-04` | Kịch bản kiểm thử: `SC-15`, `SC-16`.

---

### 6.4 Nhóm Quản lý và xử lý đơn hàng tập trung

#### Đặc tả UC-12 — Xem, lọc danh sách và chi tiết đơn hàng tập trung

| Mục | Nội dung đặc tả |
|---|---|
| **1. Tên Use Case** | Xem, lọc danh sách và chi tiết đơn hàng tập trung |
| **2. Mã định danh** | `UC-12` |
| **3. Tác nhân chính** | Nhân viên (`Staff`), Chủ cửa hàng (`Owner`) — trên Web ReactJS và Android Kotlin |
| **4. Tổng quan** | Cho phép theo dõi tập trung đơn hàng từ cả 3 kênh trên cùng một danh sách, lọc nhanh đơn theo nhiều tiêu chí (kể cả lọc riêng đơn tạm giữ kèm lý do) và xem chi tiết đơn cùng lịch sử chuyển trạng thái. |
| **5. Độ ưu tiên** | `Must` |
| **6. Mối quan hệ** | Là điểm khởi đầu trực quan để nhân viên mở đơn tạm giữ và thực hiện kiểm tra lại ở `UC-13`. |
| **7. Tiền điều kiện** | Người dùng đã đăng nhập (`UC-01`) trên Web ReactJS hoặc Android Kotlin. |
| **8. Dòng sự kiện chính** | 1. Tác nhân mở màn hình *Quản lý đơn hàng*.<br>2. Hệ thống hiển thị danh sách đơn hàng đa kênh có phân trang, kèm kênh nguồn, mã đơn kênh, hãng vận chuyển, trạng thái nội bộ, lý do tạm giữ (nếu có) và thời điểm tạo.<br>3. Tác nhân chọn bộ lọc (kênh bán, trạng thái nội bộ như đang tạm giữ, hãng vận chuyển, khoảng ngày) hoặc nhập từ khóa tìm kiếm theo mã đơn kênh / tên người mua.<br>4. Hệ thống trả về danh sách đơn khớp điều kiện lọc.<br>5. Tác nhân chọn một đơn hàng cụ thể để xem chi tiết.<br>6. Hệ thống hiển thị thông tin người nhận, trạng thái xử lý kho nội bộ tách biệt với trạng thái nguồn từ kênh, danh sách dòng hàng (rõ dòng đã ánh xạ và dòng chờ ánh xạ) và lịch sử chuyển trạng thái theo thứ tự thời gian. |
| **9. Dòng sự kiện thay thế & ngoại lệ** | - **A1 (Tại bước 4 — Không có đơn phù hợp):** Không có đơn nào thỏa bộ lọc → Hệ thống hiển thị trạng thái danh sách trống kèm hướng dẫn bỏ bớt bộ lọc.<br>- **E1 (Tại bước 5 — Đơn không tồn tại):** Mã đơn yêu cầu không tồn tại → Hệ thống hiển thị thông báo không tìm thấy đơn.<br>- **E2 (Mất kết nối mạng / máy chủ lỗi):** Web hoặc Android hiển thị thông báo lỗi tiếng Việt rõ ràng và cho phép tải lại mà không treo ứng dụng. |
| **10. Hậu điều kiện** | - **Thành công:** Người dùng nắm đúng trạng thái nội bộ, trạng thái nguồn, lý do tạm giữ và lịch sử đơn hàng; không làm thay đổi dữ liệu hệ thống. |

*Đối chiếu API & Yêu cầu:* `GET /api/orders`, `GET /api/orders/:id`, `GET /api/orders/:id/logs` | `FR-ORD-01`, `FR-ORD-02`, `FR-ORD-04`, `FR-ORD-05`, `NFR-08` | Kịch bản kiểm thử: `SC-17`.

---

#### Đặc tả UC-13 — Kiểm tra lại đơn tạm giữ (`on_hold`) và giữ tồn

| Mục | Nội dung đặc tả |
|---|---|
| **1. Tên Use Case** | Kiểm tra lại đơn tạm giữ (`on_hold`) và giữ tồn |
| **2. Mã định danh** | `UC-13` |
| **3. Tác nhân chính** | Nhân viên (`Staff`), Chủ cửa hàng (`Owner`) — trên Web ReactJS và Android Kotlin |
| **4. Tổng quan** | Cho phép nhân viên yêu cầu hệ thống đánh giá lại một đơn đang tạm giữ sau khi đã ánh xạ bù SKU hoặc nhập thêm hàng vào kho để giữ tồn toàn đơn và chuyển sang sẵn sàng xuất. |
| **5. Độ ưu tiên** | `Must` |
| **6. Mối quan hệ** | Bao gồm (`«include»`) bước *Kiểm tra ánh xạ SKU và giữ tồn toàn đơn*. |
| **7. Tiền điều kiện** | Người dùng đã đăng nhập (`UC-01`) trên Web hoặc Android; đơn hàng đang ở trạng thái tạm giữ (`on_hold`) hoặc chờ xử lý (`pending`). |
| **8. Dòng sự kiện chính** | 1. Tác nhân mở chi tiết đơn hàng đang tạm giữ (sau khi đã xử lý ánh xạ ở `UC-07`/`UC-08` hoặc nhập kho ở `UC-15`).<br>2. Tác nhân chọn lệnh *Kiểm tra lại đơn* (có thể kèm ghi chú).<br>3. Hệ thống khóa bản ghi đơn hàng và toàn bộ bản ghi tồn kho liên quan trong cùng một giao dịch.<br>4. Hệ thống xác minh mọi dòng hàng trong đơn đều đã gắn biến thể nội bộ.<br>5. Hệ thống cộng dồn số lượng theo từng biến thể nội bộ và xác nhận mọi biến thể đều có tồn khả dụng lớn hơn hoặc bằng tổng số lượng cần.<br>6. Hệ thống tăng lượng tồn đã giữ (giảm khả dụng tương ứng), ghi sổ biến động giữ tồn, xóa lý do tạm giữ, chuyển đơn qua trạng thái xác nhận sang sẵn sàng xuất (`ready_to_ship`) và ghi lịch sử chuyển trạng thái kèm người thực hiện.<br>7. Hệ thống hiển thị trạng thái mới sẵn sàng xuất và cập nhật số dư tồn kho. |
| **9. Dòng sự kiện thay thế & ngoại lệ** | - **A1 (Tại bước 4 — Vẫn còn dòng thiếu ánh xạ):** Ít nhất một dòng hàng vẫn chưa gắn biến thể nội bộ → Hệ thống giữ nguyên đơn ở trạng thái tạm giữ (`on_hold`) với lý do thiếu ánh xạ, không giữ tồn và thông báo cho nhân viên.<br>- **A2 (Tại bước 5 — Vẫn thiếu tồn khả dụng):** Tổng số lượng cộng dồn của ít nhất một biến thể vẫn lớn hơn tồn khả dụng → Hệ thống cập nhật lý do tạm giữ là thiếu tồn kho, giữ nguyên `on_hold`, không giữ tồn một phần và thông báo SKU đang thiếu.<br>- **A3 (Tại bước 3 — Gọi lặp trên đơn đã sẵn sàng xuất):** Đơn đã ở trạng thái `ready_to_ship` trước đó → Hệ thống trả về nguyên trạng thái hiện tại và **không giữ tồn lần hai**.<br>- **E1 (Tại bước 3 — Đơn đã vào đợt xuất trở đi):** Đơn đang ở trạng thái từ vào đợt (`in_batch`) đến đã bàn giao (`handed_over`) → Hệ thống từ chối thao tác và thông báo đơn đang do luồng đợt xuất quản lý. |
| **10. Hậu điều kiện** | - **Thành công (đủ điều kiện):** Đơn ở `ready_to_ship`, lý do tạm giữ bị xóa, tồn đã giữ tăng đúng tổng lượng đơn, có lịch sử đơn và sổ cái kho.<br>- **Chưa đủ điều kiện / lỗi:** Đơn giữ nguyên `on_hold` kèm lý do chính xác; tồn kho không bị giữ một phần hoặc giữ trùng. |

*Đối chiếu API & Yêu cầu:* `PUT /api/orders/:id/status` | `FR-ORD-03`, `FR-ORD-04`, `FR-INV-04`, `FR-INV-06`, `FR-INV-07`, `NFR-05` | Kịch bản kiểm thử: `SC-13`, `SC-14`, `SC-18`.

---

### 6.5 Nhóm Quản lý tồn kho một kho

#### Đặc tả UC-15 — Nhập kho bổ sung (`stock_in`)

| Mục | Nội dung đặc tả |
|---|---|
| **1. Tên Use Case** | Nhập kho bổ sung (`stock_in`) |
| **2. Mã định danh** | `UC-15` |
| **3. Tác nhân chính** | Nhân viên (`Staff`), Chủ cửa hàng (`Owner`) — trên Web ReactJS và Android Kotlin |
| **4. Tổng quan** | Cho phép ghi nhận số lượng hàng nhập thêm vào kho duy nhất cho một biến thể nội bộ, làm tăng tồn thực tế và tồn khả dụng trong khi giữ nguyên lượng hàng đang giữ cho các đơn. |
| **5. Độ ưu tiên** | `Must` |
| **6. Mối quan hệ** | Hỗ trợ xử lý thiếu tồn để chuyển sang kiểm tra lại đơn tạm giữ (`UC-13`). |
| **7. Tiền điều kiện** | Người dùng đã đăng nhập (`UC-01`) trên Web hoặc Android; biến thể nội bộ cần nhập đang tồn tại và hoạt động. |
| **8. Dòng sự kiện chính** | 1. Tác nhân mở màn hình *Tồn kho* (hoặc chi tiết một SKU) và chọn *Nhập kho*.<br>2. Tác nhân chọn biến thể nội bộ, nhập số lượng nhập dương và ghi rõ lý do nhập kho.<br>3. Tác nhân chọn *Xác nhận nhập kho*.<br>4. Hệ thống kiểm tra biến thể hợp lệ, số lượng nhập lớn hơn 0 và lý do không để trống.<br>5. Trong cùng một giao dịch khóa dòng tồn kho, hệ thống tăng tồn thực tế đúng bằng số lượng nhập (tồn khả dụng tự động tăng tương ứng, lượng đã giữ không đổi).<br>6. Hệ thống ghi một bản ghi biến động nhập kho vào sổ cái tồn kèm số lượng thay đổi, số dư sau biến động, lý do, người thực hiện và thời điểm.<br>7. Hệ thống hiển thị thông báo nhập kho thành công và cập nhật ngay số dư mới (đồng bộ giữa Web và Android). |
| **9. Dòng sự kiện thay thế & ngoại lệ** | - **E1 (Tại bước 4 — Số lượng hoặc lý do không hợp lệ):** Số lượng nhập nhỏ hơn hoặc bằng 0, không phải số nguyên dương hoặc bỏ trống lý do → Hệ thống từ chối và báo lỗi nhập liệu.<br>- **E2 (Tại bước 4 — Biến thể không hợp lệ):** Biến thể không tồn tại hoặc đã bị vô hiệu hóa → Hệ thống từ chối và báo lỗi không tìm thấy SKU hợp lệ. |
| **10. Hậu điều kiện** | - **Thành công:** Tồn thực tế và tồn khả dụng tăng đúng số lượng nhập, lượng đã giữ không đổi, sổ cái kho có thêm 1 dòng biến động nhập kho khớp số dư.<br>- **Thất bại:** Số dư kho và sổ cái không thay đổi. |

*Đối chiếu API & Yêu cầu:* `POST /api/inventory/stock-in` | `FR-INV-02`, `FR-INV-05`, `NFR-05`, `NFR-07` | Kịch bản kiểm thử: `SC-19`.

---

#### Đặc tả UC-16 — Điều chỉnh / kiểm kê tồn kho (`adjustment`)

| Mục | Nội dung đặc tả |
|---|---|
| **1. Tên Use Case** | Điều chỉnh / kiểm kê tồn kho (`adjustment`) |
| **2. Mã định danh** | `UC-16` |
| **3. Tác nhân chính** | Chủ cửa hàng (`Owner`) — trên Web ReactJS |
| **4. Tổng quan** | Cho phép Chủ cửa hàng cập nhật lại số lượng tồn thực tế theo kết quả kiểm kê kho thực tế, đồng thời bảo vệ phần hàng đang được giữ cho các đơn hàng chưa bàn giao. |
| **5. Độ ưu tiên** | `Must` |
| **6. Mối quan hệ** | Chỉ dành riêng cho Chủ cửa hàng (`Owner`), không kế thừa từ Nhân viên. |
| **7. Tiền điều kiện** | Chủ cửa hàng đã đăng nhập (`UC-01`) trên Web ReactJS với vai trò `Owner`; biến thể nội bộ tồn tại trong kho. |
| **8. Dòng sự kiện chính** | 1. Chủ cửa hàng mở màn hình *Tồn kho* trên Web và chọn *Điều chỉnh / kiểm kê* cho một biến thể nội bộ.<br>2. Hệ thống hiển thị số dư hiện tại gồm tồn thực tế, lượng đã giữ và tồn khả dụng.<br>3. Chủ cửa hàng nhập số lượng tồn thực tế mới sau kiểm kê cùng lý do điều chỉnh rồi chọn *Xác nhận*.<br>4. Hệ thống kiểm tra quyền `Owner`, lý do không để trống và khóa dòng tồn kho trong cùng giao dịch.<br>5. Hệ thống kiểm tra số tồn thực tế mới lớn hơn hoặc bằng lượng hàng đang giữ cho các đơn.<br>6. Hệ thống cập nhật tồn thực tế sang giá trị mới (tồn khả dụng tự động tính lại bằng tồn thực tế trừ lượng đã giữ) và tính độ chênh lệch.<br>7. Hệ thống ghi một bản ghi biến động điều chỉnh vào sổ cái kho kèm chênh lệch (dương hoặc âm), số dư sau điều chỉnh, lý do, người thực hiện và thời điểm, rồi thông báo thành công. |
| **9. Dòng sự kiện thay thế & ngoại lệ** | - **E1 (Tại bước 5 — Số đếm mới nhỏ hơn lượng đã giữ):** Tồn thực tế mới nhỏ hơn số hàng đang giữ (`reserved`) hoặc là số âm → Hệ thống từ chối điều chỉnh, báo rõ mức tối thiểu không được thấp hơn lượng đang giữ và giữ nguyên số dư.<br>- **E2 (Tại bước 4 — Thiếu lý do kiểm kê):** Không nhập lý do → Hệ thống từ chối và yêu cầu nhập lý do.<br>- **E3 (Tại bước 4 — Sai vai trò):** Tài khoản `Staff` cố thực hiện kiểm kê → Hệ thống từ chối truy cập. |
| **10. Hậu điều kiện** | - **Thành công:** Tồn thực tế cập nhật đúng số đếm mới, luôn thỏa `tồn khả dụng = tồn thực tế − đã giữ ≥ 0`, sổ cái kho ghi đủ chứng từ điều chỉnh.<br>- **Thất bại:** Số dư tồn kho và sổ cái không thay đổi. |

*Đối chiếu API & Yêu cầu:* `POST /api/inventory/adjustment` | `FR-INV-03`, `FR-INV-05`, `NFR-05` | Kịch bản kiểm thử: `SC-20`.

---

### 6.6 Nhóm Gom đơn và quản lý đợt xuất kho

#### Đặc tả UC-17 — Gom đơn theo hãng vận chuyển tạo đợt xuất và phiếu nhặt

| Mục | Nội dung đặc tả |
|---|---|
| **1. Tên Use Case** | Gom đơn theo hãng vận chuyển tạo đợt xuất và phiếu nhặt |
| **2. Mã định danh** | `UC-17` |
| **3. Tác nhân chính** | Nhân viên (`Staff`), Chủ cửa hàng (`Owner`) — trên Web ReactJS |
| **4. Tổng quan** | Cho phép chọn các đơn hàng sẵn sàng xuất có cùng hãng vận chuyển và chưa thuộc đợt nào để gom thành một đợt xuất mới, đồng thời tự động sinh phiếu nhặt tổng hợp số lượng theo từng biến thể nội bộ. |
| **5. Độ ưu tiên** | `Must` |
| **6. Mối quan hệ** | Tạo đầu vào trực tiếp cho luồng thực hiện kho tại `UC-18`. |
| **7. Tiền điều kiện** | Người dùng đã đăng nhập (`UC-01`) trên Web ReactJS; có ít nhất một đơn hàng ở trạng thái sẵn sàng xuất (`ready_to_ship`) chưa thuộc đợt xuất nào. |
| **8. Dòng sự kiện chính** | 1. Tác nhân mở màn hình *Tạo đợt xuất* và chọn một hãng vận chuyển (ví dụ `GHN`).<br>2. Hệ thống lọc và hiển thị danh sách các đơn đang sẵn sàng xuất, chưa thuộc đợt nào và có đúng hãng vận chuyển vừa chọn.<br>3. Tác nhân đánh dấu chọn các đơn cần gom (có thể gồm nhiều đơn từ các kênh Shopee, Lazada, TikTok Shop khác nhau) và chọn *Tạo đợt xuất*.<br>4. Hệ thống mở giao dịch khóa toàn bộ các đơn được chọn và xác minh từng đơn đều: đang ở trạng thái `ready_to_ship`, chưa thuộc đợt nào và trùng khớp hãng vận chuyển của đợt.<br>5. Hệ thống sinh mã đợt xuất duy nhất với trạng thái khởi tạo (`created`), lưu người tạo và thời điểm tạo.<br>6. Hệ thống gắn tất cả các đơn trong nhóm vào đợt xuất mới, chuyển trạng thái các đơn sang đã vào đợt (`in_batch`) và ghi lịch sử đơn.<br>7. Hệ thống tự động cộng gộp số lượng theo từng biến thể nội bộ từ toàn bộ các dòng hàng của các đơn trong đợt để sinh phiếu nhặt tổng hợp (số lượng đã nhặt ban đầu bằng 0).<br>8. Hệ thống hiển thị chi tiết đợt xuất mới cùng phiếu nhặt tổng hợp. |
| **9. Dòng sự kiện thay thế & ngoại lệ** | - **E1 (Tại bước 4 — Danh sách đơn rỗng hoặc thiếu hãng vận chuyển):** Không chọn đơn nào hoặc thiếu hãng vận chuyển → Hệ thống báo lỗi và không tạo đợt.<br>- **E2 (Tại bước 4 — Có đơn không hợp lệ trong nhóm):** Ít nhất một đơn trong danh sách không ở `ready_to_ship` (ví dụ đang `on_hold`), khác hãng vận chuyển hoặc vừa được người khác đưa vào đợt khác → Hệ thống từ chối, **hoàn tác toàn bộ giao dịch** để không một đơn nào bị đổi trạng thái và thông báo rõ lý do xung đột. |
| **10. Hậu điều kiện** | - **Thành công:** Tạo được 1 đợt xuất ở trạng thái `created`, mỗi đơn trong nhóm thuộc đúng đợt đó ở trạng thái `in_batch`, phiếu nhặt cộng gộp chính xác theo từng SKU nội bộ, số dư tồn kho không đổi.<br>- **Thất bại:** Không tạo đợt xuất; toàn bộ đơn giữ nguyên trạng thái trước đó. |

*Đối chiếu API & Yêu cầu:* `POST /api/batches`, `GET /api/batches/:id/pick-list` | `FR-BAT-01`, `FR-BAT-02`, `FR-BAT-04`, `FR-BAT-05`, `NFR-05` | Kịch bản kiểm thử: `SC-21`, `SC-22`.

---

#### Đặc tả UC-18 — Xem đợt xuất, cập nhật phiếu nhặt và tiến độ đóng gói–bàn giao

| Mục | Nội dung đặc tả |
|---|---|
| **1. Tên Use Case** | Xem đợt xuất, cập nhật phiếu nhặt và tiến độ đóng gói–bàn giao |
| **2. Mã định danh** | `UC-18` |
| **3. Tác nhân chính** | Nhân viên (`Staff`), Chủ cửa hàng (`Owner`) — trên Android Kotlin *(trọng tâm tại kho)* và Web ReactJS |
| **4. Tổng quan** | Cho phép xem chi tiết đợt xuất/phiếu nhặt, cập nhật số lượng đã nhặt theo từng biến thể và chuyển tuần tự tiến độ đợt qua 5 bước (`đã tạo → đang nhặt → đang đóng gói → đã đóng gói → đã bàn giao`), đồng thời chốt trừ tồn thực tế và lưu tỷ lệ phí sàn đúng một lần khi bàn giao. |
| **5. Độ ưu tiên** | `Must` |
| **6. Mối quan hệ** | Được mở rộng (`«extend»`) bởi hành vi *Trừ tồn 1 lần và lưu tỷ lệ phí lúc bàn giao* khi đợt chuyển từ `đã đóng gói` sang `đã bàn giao`. |
| **7. Tiền điều kiện** | Người dùng đã đăng nhập (`UC-01`) trên Android hoặc Web; đợt xuất đã được tạo ở `UC-17`. |
| **8. Dòng sự kiện chính** | 1. Tác nhân mở danh sách đợt xuất, chọn một đợt để xem danh sách đơn và phiếu nhặt tổng hợp theo SKU nội bộ.<br>2. Tác nhân chọn *Bắt đầu nhặt*; hệ thống chuyển đợt và các đơn trong đợt sang trạng thái đang nhặt (`picking`), lưu người thực hiện và thời điểm.<br>3. Khi nhặt hàng trong kho, tác nhân nhập số lượng tuyệt đối đã nhặt cho từng biến thể trên phiếu nhặt và lưu; hệ thống kiểm tra giá trị nằm trong khoảng từ `0` đến tổng cần nhặt rồi cập nhật tiến độ nhặt.<br>4. Sau khi nhặt đủ toàn bộ phiếu nhặt, tác nhân chọn *Chuyển sang đóng gói*; hệ thống kiểm tra mọi dòng phiếu nhặt đã đủ số lượng rồi chuyển đợt sang đang đóng gói (`packing`) để nhân viên chia kiện riêng cho từng đơn.<br>5. Sau khi đóng kiện xong toàn bộ các đơn trong đợt, tác nhân chọn *Xác nhận đã đóng gói*; hệ thống chuyển đợt và toàn bộ đơn trong đợt sang đã đóng gói (`packed`).<br>6. Khi giao toàn bộ kiện hàng cho đơn vị vận chuyển, tác nhân chọn *Xác nhận bàn giao*.<br>7. Trong cùng một giao dịch khóa đợt, đơn và các dòng tồn kho liên quan, hệ thống xác nhận đợt đang ở trạng thái `packed`, chuyển đợt và toàn bộ đơn sang `handed_over`, ghi nhận người và thời điểm bàn giao, sao chép tỷ lệ phí sàn hiện hành của từng kênh vào từng đơn, đồng thời giảm tồn thực tế và lượng đã giữ đúng bằng số lượng đã giữ (tồn khả dụng không đổi) và ghi sổ biến động xuất kho.<br>8. Hệ thống hiển thị trạng thái hoàn tất bàn giao; giao diện Web và Android lập tức hiển thị cùng trạng thái mới. |
| **9. Dòng sự kiện thay thế & ngoại lệ** | - **E1 (Tại bước 3 — Số lượng nhặt sai hoặc sai trạng thái đợt):** Số lượng đã nhặt nhỏ hơn `0`, lớn hơn tổng cần nhặt, hoặc đợt không đang ở trạng thái `picking` → Hệ thống từ chối và báo lỗi.<br>- **E2 (Tại bước 4 — Chưa nhặt đủ hàng):** Còn ít nhất một dòng trên phiếu nhặt có số lượng đã nhặt nhỏ hơn tổng cần nhặt → Hệ thống chặn chuyển sang `packing` và báo các SKU còn thiếu.<br>- **E3 (Tại bước 2, 4, 5, 6 — Chuyển nhảy bước):** Yêu cầu chuyển trạng thái không đúng thứ tự tuần tự (ví dụ từ `picking` nhảy thẳng sang `packed` hoặc yêu cầu `handed_over` khi đợt chưa `packed`) → Hệ thống từ chối chuyển trạng thái.<br>- **A1 (Tại bước 2–7 — Gọi lặp trạng thái hiện tại, gồm gọi lặp bàn giao):** Tác nhân gửi lại yêu cầu chuyển tới đúng trạng thái mà đợt đang giữ (đặc biệt khi bấm lặp *Xác nhận bàn giao* trên đợt đã `handed_over`) → Hệ thống trả về kết quả hiện tại, **không ghi thêm lịch sử thừa và tuyệt đối không trừ tồn kho lần thứ hai**. |
| **10. Hậu điều kiện** | - **Thành công (hoàn tất bàn giao):** Đợt và toàn bộ đơn ở `handed_over`, có đủ người/thời điểm từng mốc, lưu vết `fee_rate_snapshot` và thời điểm bàn giao trên từng đơn; `on_hand` và `reserved` cùng giảm đúng 1 lần, có sổ cái kho đầy đủ.<br>- **Thất bại / bị chặn:** Trạng thái đợt, trạng thái đơn và tồn kho giữ nguyên không bị lệch. |

*Đối chiếu API & Yêu cầu:* `GET /api/batches`, `GET /api/batches/:id`, `GET/PUT /api/batches/:id/pick-list`, `PUT /api/batches/:id/status` | `FR-BAT-03`, `FR-BAT-05`, `FR-BAT-06`, `FR-ORD-04`, `FR-INV-04..06`, `NFR-05`, `NFR-07` | Kịch bản kiểm thử: `SC-23`, `SC-24`.

---

### 6.7 Nhóm Báo cáo và lợi nhuận ước tính

#### Đặc tả UC-19 — Xem báo cáo số đơn đã bàn giao theo kênh

| Mục | Nội dung đặc tả |
|---|---|
| **1. Tên Use Case** | Xem báo cáo số đơn đã bàn giao theo kênh |
| **2. Mã định danh** | `UC-19` |
| **3. Tác nhân chính** | Nhân viên (`Staff`), Chủ cửa hàng (`Owner`) — trên Web ReactJS |
| **4. Tổng quan** | Cho phép thống kê số lượng đơn hàng đã hoàn tất bàn giao phân theo từng kênh bán trong khoảng ngày bàn giao, đồng thời bảo đảm ẩn toàn bộ số liệu tài chính (giá vốn, phí sàn, lợi nhuận) với vai trò Nhân viên. |
| **5. Độ ưu tiên** | `Should` |
| **6. Mối quan hệ** | Tách biệt quyền hiển thị tài chính so với báo cáo đầy đủ của Chủ cửa hàng tại `UC-20`. |
| **7. Tiền điều kiện** | Người dùng đã đăng nhập (`UC-01`) trên Web ReactJS. |
| **8. Dòng sự kiện chính** | 1. Tác nhân mở màn hình *Thống kê số đơn* trên Web.<br>2. Tác nhân chọn khoảng ngày bàn giao (từ ngày – đến ngày, tính theo giờ Việt Nam `UTC+7`).<br>3. Tác nhân chọn *Xem báo cáo*.<br>4. Hệ thống kiểm tra tính hợp lệ của khoảng thời gian.<br>5. Hệ thống lọc riêng các đơn hàng ở trạng thái đã bàn giao (`handed_over`) có thời điểm bàn giao nằm trong khoảng ngày đã chọn và đếm số đơn theo từng kênh (Shopee, Lazada, TikTok Shop).<br>6. Hệ thống hiển thị bảng thống kê số đơn theo từng kênh và tổng số đơn đã bàn giao (không hiển thị doanh thu, giá vốn, phí hay lợi nhuận đối với Nhân viên). |
| **9. Dòng sự kiện thay thế & ngoại lệ** | - **A1 (Tại bước 5 — Không có đơn bàn giao trong kỳ):** Không có đơn `handed_over` nào trong khoảng ngày chọn → Hệ thống hiển thị số đơn bằng `0` cho các kênh.<br>- **E1 (Tại bước 4 — Khoảng ngày không hợp lệ):** Ngày bắt đầu lớn hơn ngày kết thúc hoặc sai định dạng ngày → Hệ thống từ chối truy vấn và báo lỗi cho người dùng.<br>- **Lưu ý nghiệp vụ:** Các đơn còn ở trạng thái tạm giữ, sẵn sàng xuất, đang nhặt hay mới đóng gói chưa bàn giao đều không được tính vào báo cáo. |
| **10. Hậu điều kiện** | - **Thành công:** Hiển thị đúng số lượng đơn đã bàn giao theo từng kênh; không làm thay đổi dữ liệu hệ thống và không lộ thông tin tài chính cho Nhân viên. |

*Đối chiếu API & Yêu cầu:* `GET /api/reports/order-count` | `FR-RPT-01` | Kịch bản kiểm thử: `SC-25`.

---

#### Đặc tả UC-20 — Xem báo cáo doanh thu, giá vốn, phí sàn và lợi nhuận ước tính

| Mục | Nội dung đặc tả |
|---|---|
| **1. Tên Use Case** | Xem báo cáo doanh thu, giá vốn, phí sàn và lợi nhuận ước tính |
| **2. Mã định danh** | `UC-20` |
| **3. Tác nhân chính** | Chủ cửa hàng (`Owner`) — trên Web ReactJS |
| **4. Tổng quan** | Cho phép Chủ cửa hàng theo dõi 5 chỉ số tài chính (số đơn, doanh thu, giá vốn, phí sàn ước tính và lợi nhuận ước tính) ở mức tổng quan, theo từng kênh bán và theo từng sản phẩm trong khoảng ngày bàn giao đã chọn. |
| **5. Độ ưu tiên** | `Must` |
| **6. Mối quan hệ** | Dữ liệu đầu vào phụ thuộc vào mốc bàn giao lưu giá vốn dòng hàng (`UC-07`/`UC-09`) và lưu tỷ lệ phí sàn (`UC-18`). |
| **7. Tiền điều kiện** | Chủ cửa hàng đã đăng nhập (`UC-01`) trên Web ReactJS với vai trò `Owner`. |
| **8. Dòng sự kiện chính** | 1. Chủ cửa hàng mở màn hình *Báo cáo lợi nhuận* trên Web.<br>2. Chủ cửa hàng chọn chế độ xem (Tổng quan, Theo kênh bán hoặc Theo sản phẩm) và nhập bộ lọc khoảng ngày bàn giao theo giờ Việt Nam (`UTC+7`), kèm tùy chọn lọc theo kênh hoặc sản phẩm.<br>3. Chủ cửa hàng chọn *Xem báo cáo*.<br>4. Hệ thống kiểm tra quyền `Owner` và xác thực tính hợp lệ của bộ lọc.<br>5. Hệ thống lọc tập các đơn hàng đã bàn giao (`handed_over`) có thời điểm bàn giao nằm trong khoảng ngày chọn.<br>6. Trên từng dòng hàng của tập đơn này, hệ thống tính doanh thu dòng (`đơn giá × số lượng`), giá vốn dòng (`giá vốn đã lưu trên dòng × số lượng`), và phí sàn ước tính dòng (`doanh thu dòng × tỷ lệ phí đã lưu lúc bàn giao / 100`, làm tròn đến đồng gần nhất với phần lẻ `0,5` đồng làm tròn lên).<br>7. Hệ thống tổng hợp 5 chỉ số theo góc nhìn đang chọn (tổng lợi nhuận ước tính = tổng doanh thu − tổng giá vốn − tổng phí sàn ước tính; ở góc nhìn theo sản phẩm, mỗi đơn có nhiều biến thể cùng một sản phẩm chỉ được đếm tối đa `1` lần trong cột số đơn).<br>8. Hệ thống hiển thị bảng số liệu và các thẻ tổng hợp trên giao diện Web. |
| **9. Dòng sự kiện thay thế & ngoại lệ** | - **A1 (Tại bước 5 — Không có đơn bàn giao trong kỳ):** Hệ thống hiển thị các chỉ số bằng `0` và thông báo chưa có đơn bàn giao trong khoảng thời gian đã chọn.<br>- **E1 (Tại bước 4 — Khoảng ngày sai):** Ngày bắt đầu lớn hơn ngày kết thúc hoặc sai định dạng → Hệ thống từ chối và thông báo lỗi.<br>- **E2 (Tại bước 4 — Sai vai trò):** Tài khoản `Staff` cố truy cập báo cáo tổng quan / theo kênh / theo sản phẩm → Hệ thống từ chối truy cập.<br>- **Lưu ý nghiệp vụ:** Nếu Chủ cửa hàng thay đổi tỷ lệ phí của kênh ở `UC-05` hoặc đổi giá vốn sản phẩm ở `UC-03` sau thời điểm bàn giao, khi xem lại báo cáo của kỳ cũ thì toàn bộ số liệu đã bàn giao vẫn giữ nguyên tuyệt đối. |
| **10. Hậu điều kiện** | - **Thành công:** Chủ cửa hàng nhận đủ 5 chỉ số tài chính khớp đúng công thức làm tròn từng dòng và quy tắc bảo toàn lịch sử; không làm thay đổi dữ liệu hệ thống. |

*Đối chiếu API & Yêu cầu:* `GET /api/reports/overview`, `GET /api/reports/by-channel`, `GET /api/reports/by-product` | `FR-RPT-02..04` | Kịch bản kiểm thử: `SC-25`, `SC-26`.

---

### 6.8 Tóm tắt đặc tả 5 Use Case tra cứu và quản trị bổ trợ

Để bảo đảm trọn vẹn cả `20/20` Use Case trong hệ thống đều có đủ tiền điều kiện, luồng chính/ngoại lệ và hậu điều kiện:

| Mã UC | Tên Use Case & Tác nhân | Tiền điều kiện | Luồng chính tóm tắt | Ngoại lệ chính | Hậu điều kiện |
|---|---|---|---|---|---|
| **UC-02** | Quản lý tài khoản nhân viên (`Owner`, Web) | Đăng nhập `UC-01` với vai trò `Owner` | Xem danh sách, thêm nhân viên mới (mật khẩu được băm), cập nhật thông tin hoặc khóa mềm tài khoản. | Trùng tên đăng nhập/email; thiếu trường bắt buộc; `Staff` truy cập bị chặn. | Tài khoản bị khóa không đăng nhập được nhưng lịch sử thao tác cũ giữ nguyên (`FR-AUTH-05`). |
| **UC-04** | Xem và tìm kiếm sản phẩm, SKU nội bộ (`Owner`/`Staff`, Web & Android) | Đăng nhập `UC-01` | Xem danh sách sản phẩm phân trang, tìm theo tên/SKU, lọc danh mục, mở chi tiết biến thể kèm giá bán và tồn kho. | Không có kết quả khớp bộ lọc; mã sản phẩm không tồn tại. | Hiển thị đúng danh mục sản phẩm/SKU hiện hành (`FR-PROD-04`). |
| **UC-06** | Xem kênh bán, bảng ánh xạ và SKU chưa ánh xạ (`Owner`/`Staff`, Web & Android) | Đăng nhập `UC-01` | Tra cứu 3 kênh mô phỏng, xem bảng ánh xạ theo kênh/SKU và danh sách mã SKU chưa ánh xạ. | Danh sách trống theo bộ lọc. | Hiển thị đúng trạng thái kênh, ánh xạ và SKU lạ (`FR-CHAN-02`, `04`, `05`). |
| **UC-11** | Tra cứu nhật ký tiếp nhận webhook (`Owner`, Web) | Đăng nhập `UC-01` với vai trò `Owner` | Mở nhật ký webhook, lọc theo kênh, kết quả xử lý (tạo mới, cập nhật, lặp, cũ, chưa có đơn, lỗi) và khoảng thời gian; xem nguyên bản dữ liệu nhận vào và thông báo lỗi. | `Staff` truy cập bị chặn; khoảng ngày lọc không hợp lệ. | Hiển thị đầy đủ lịch sử các lượt gọi đã xác thực khóa kênh (`FR-SIM-07`). |
| **UC-14** | Xem số dư tồn kho và lịch sử biến động tồn (`Owner`/`Staff`, Web & Android) | Đăng nhập `UC-01` | Xem tồn 3 chỉ số (`on_hand`, `reserved`, `available`), lọc mã sắp hết hàng, mở sổ cái biến động tồn theo SKU và lọc theo loại/ngày. | SKU không tồn tại; danh sách biến động trống. | Hiển thị chính xác số dư và chuỗi biến động khớp nhau (`FR-INV-01`, `05`). |
