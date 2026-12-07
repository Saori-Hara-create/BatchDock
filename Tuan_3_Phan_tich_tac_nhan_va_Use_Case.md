# Tuần 3 — Phân tích tác nhân và sơ đồ Use Case

## 1. Mục tiêu tuần 3

Từ bộ yêu cầu đã chốt ở [Tuần 2](Tuan_2_Phan_tich_yeu_cau.md) và [app/docs/requirements.md](app/docs/requirements.md), thực hiện phân tích tác nhân và xây dựng sơ đồ Use Case cho đồ án **BatchDock** theo **Mục 9 — Tuần 3** và phần 1 của **PI 1.3** trong đề cương `H01`:

- Xác định rõ vai trò, quyền hạn và nền tảng tương tác của **Chủ cửa hàng (`Owner`)**, **Nhân viên (`Staff`)** và **3 bộ mô phỏng kênh bán (`Shopee`, `Lazada`, `TikTok Shop`)**.
- Dựng sơ đồ Use Case bao phủ trọn vẹn 7 nhóm chức năng: xác thực/phân quyền, sản phẩm/SKU/ánh xạ, tiếp nhận đơn mô phỏng, xử lý đơn tập trung, tồn kho một kho, gom đơn/đợt xuất và báo cáo lợi nhuận ước tính.
- Lập danh mục Use Case liên kết 100% với 43 mã yêu cầu chức năng (`FR-*`), chuẩn bị sẵn đầu vào cho **Tuần 4 (Đặc tả chi tiết Use Case)**.

Bản danh mục chi tiết đầy đủ kèm bảng truy vết nằm tại [tài liệu Use Case](app/docs/use-cases.md).

## 2. Phân tích tác nhân

| Tác nhân | Loại | Nền tảng | Phạm vi tương tác chính |
|---|---|---|---|
| **Chủ cửa hàng (`Owner`)** | Tác nhân chính | Web ReactJS, Android Kotlin | Toàn quyền quản trị trên Web (nhân viên, sản phẩm/biến thể/SKU/giá vốn, kênh/tỷ lệ phí sàn, nhật ký webhook, kiểm kê kho, báo cáo doanh thu–lợi nhuận) và **kế thừa toàn bộ quyền tác nghiệp của Nhân viên**. |
| **Nhân viên (`Staff`)** | Tác nhân chính | Web ReactJS, Android Kotlin | Đăng nhập JWT; xem SP/SKU/kênh/ánh xạ; quản lý ánh xạ & xử lý SKU lạ trên Web; xem/lọc đơn & kiểm tra lại đơn `on_hold`; xem tồn & nhập kho; gom đơn tạo đợt xuất trên Web; cập nhật phiếu nhặt, đóng gói & bàn giao trên Web/Android; xem số đơn đã bàn giao trên Web. |
| **Bộ mô phỏng Shopee** | Hệ thống ngoài | Webhook (`POST /api/webhook/shopee`) | Gửi `ORDER_CREATED` và `ORDER_STATUS_CHANGE` định dạng Shopee (`order_sn`, `item_list`), xác thực bằng `X-Webhook-Key`. |
| **Bộ mô phỏng Lazada** | Hệ thống ngoài | Webhook (`POST /api/webhook/lazada`) | Gửi `ORDER_CREATED` và `ORDER_STATUS_CHANGE` định dạng Lazada (`order_id`, `order_items`), xác thực bằng `X-Webhook-Key`. |
| **Bộ mô phỏng TikTok Shop** | Hệ thống ngoài | Webhook (`POST /api/webhook/tiktok`) | Gửi `ORDER_CREATED` và `ORDER_STATUS_CHANGE` định dạng TikTok (`data.order_id`, `data.line_items`), xác thực bằng `X-Webhook-Key`. |

## 3. Bộ sơ đồ Use Case

### 3.1 Sơ đồ Use Case tổng quát

![Sơ đồ Use Case tổng quát hệ thống BatchDock](app/docs/diagrams/tuan-3-use-case-tong-quat.png)

*Hình 2.2: Sơ đồ Use Case tổng quát hệ thống BatchDock (`UC-01..UC-20`).*

[Mã nguồn Mermaid có thể chỉnh sửa](app/docs/diagrams/tuan-3-use-case-tong-quat.mmd)

### 3.2 Sơ đồ Use Case phân hệ Xác thực, Danh mục, Ánh xạ SKU và Báo cáo

![Sơ đồ Use Case phân hệ Xác thực, Danh mục, Ánh xạ SKU và Báo cáo](app/docs/diagrams/tuan-3-use-case-quan-tri-sku-va-bao-cao.png)

*Hình 2.3: Sơ đồ Use Case phân hệ Xác thực, Danh mục, Ánh xạ SKU và Báo cáo.*

[Mã nguồn Mermaid có thể chỉnh sửa](app/docs/diagrams/tuan-3-use-case-quan-tri-sku-va-bao-cao.mmd)

### 3.3 Sơ đồ Use Case phân hệ Tiếp nhận đơn, Xử lý đơn, Tồn kho và Đợt xuất

![Sơ đồ Use Case phân hệ Tiếp nhận đơn, Xử lý đơn, Tồn kho và Đợt xuất](app/docs/diagrams/tuan-3-use-case-nhan-don-ton-kho-va-dot-xuat.png)

*Hình 2.4: Sơ đồ Use Case phân hệ Tiếp nhận đơn, Xử lý đơn, Tồn kho một kho và Đợt xuất.*

[Mã nguồn Mermaid có thể chỉnh sửa](app/docs/diagrams/tuan-3-use-case-nhan-don-ton-kho-va-dot-xuat.mmd)

## 4. Tóm tắt danh mục 20 Use Case và độ bao phủ mã yêu cầu

| Nhóm Use Case | Danh mục UC | Tác nhân | Nền tảng | Mã FR bao phủ |
|---|---|---|---|---|
| 1. Xác thực & Tài khoản | `UC-01` (Đăng nhập JWT), `UC-02` (Quản lý nhân viên — `G1`) | Owner, Staff (`UC-02` chỉ Owner) | Web, Android (`UC-02` chỉ Web) | `FR-AUTH-01..05` (5/5) |
| 2. Sản phẩm, Kênh & Ánh xạ SKU | `UC-03` (CRUD SP/SKU), `UC-04` (Xem SP/SKU), `UC-05` (Kênh/phí sàn), `UC-06` (Xem kênh/mapping), `UC-07` (Ánh xạ SKU — `G2`), `UC-08` (Xử lý SKU lạ — `G2`) | Owner (`UC-03`, `UC-05`); Owner & Staff (`UC-04`, `UC-06..08`) | Web (`UC-03`, `UC-05`, `UC-07`, `UC-08`); Web & Android (`UC-04`, `UC-06`) | `FR-PROD-01..04`, `FR-CHAN-01..05` (9/9) |
| 3. Tiếp nhận đơn mô phỏng | `UC-09` (`ORDER_CREATED`), `UC-10` (`ORDER_STATUS_CHANGE`), `UC-11` (Xem nhật ký webhook) | 3 Simulator (`UC-09..10`); Owner (`UC-11`) | API/Webhook (`UC-09..10`); Web (`UC-11`) | `FR-SIM-01..07` (7/7) |
| 4. Quản lý & Xử lý đơn | `UC-12` (Xem/lọc/chi tiết đơn), `UC-13` (Kiểm tra lại đơn `on_hold`) | Owner, Staff | Web, Android | `FR-ORD-01..05` (5/5) |
| 5. Tồn kho một kho | `UC-14` (Xem tồn & lịch sử), `UC-15` (Nhập kho), `UC-16` (Kiểm kê điều chỉnh) | Owner & Staff (`UC-14`, `UC-15`); Owner (`UC-16`) | Web & Android (`UC-14`, `UC-15`); Web (`UC-16`) | `FR-INV-01..07` (7/7) |
| 6. Gom đơn & Đợt xuất | `UC-17` (Gom đơn tạo đợt & phiếu nhặt), `UC-18` (Phiếu nhặt, đóng gói & bàn giao) | Owner, Staff | Web (`UC-17`); Web & Android trọng tâm (`UC-18`) | `FR-BAT-01..06` (6/6) |
| 7. Báo cáo & Lợi nhuận | `UC-19` (Báo cáo số đơn — `G3`), `UC-20` (Báo cáo doanh thu & lợi nhuận ước tính) | Owner & Staff (`UC-19`); Owner (`UC-20`) | Web | `FR-RPT-01..04` (4/4) |

**Độ bao phủ:** `20/20` Use Case ánh xạ đủ **`43/43` mã `FR-*`** của [requirements.md](app/docs/requirements.md), bao phủ trọn vẹn phạm vi chức năng của đề cương `H01`.

## 5. Kết quả tuần 3 và phần chuyển sang tuần 4

### Đầu ra đã hoàn thành (Tuần 3 — phần 1 của PI 1.3)
- Tài liệu tổng hợp Tuần 3: [Tuan_3_Phan_tich_tac_nhan_va_Use_Case.md](Tuan_3_Phan_tich_tac_nhan_va_Use_Case.md).
- Danh mục Use Case & liên kết FR: [app/docs/use-cases.md](app/docs/use-cases.md).
- 3 cặp mã nguồn `.mmd` và ảnh `.png` trong `app/docs/diagrams/`:
  - `tuan-3-use-case-tong-quat.png` / `.mmd`
  - `tuan-3-use-case-quan-tri-sku-va-bao-cao.png` / `.mmd`
  - `tuan-3-use-case-nhan-don-ton-kho-va-dot-xuat.png` / `.mmd`

### Quy ước thiết kế kế thừa và công việc của Tuần 4
- Tiếp tục áp dụng thống nhất 5 quy ước thiết kế `G1..G5` từ Tuần 2 (`UC-02` quản lý tài khoản nhân viên, `UC-07`/`UC-08` nhân viên thao tác ánh xạ SKU trên Web, `UC-19` nhân viên xem số đơn đã bàn giao và ranh giới Android ở `G4`).
- **Tuần 4** sẽ hoàn thiện phần 2 của **PI 1.3**: viết đặc tả chi tiết (tiền điều kiện, luồng chính, luồng thay thế/ngoại lệ và hậu điều kiện) vào Mục 6 của [app/docs/use-cases.md](app/docs/use-cases.md) cho các ca sử dụng trọng tâm (ánh xạ SKU, tiếp nhận/xử lý đơn, tồn kho, gom & xử lý đợt xuất, báo cáo lợi nhuận ước tính).

## 6. Kế hoạch công việc chi tiết trong 7 ngày

| Ngày | Công việc trong ngày | Đầu ra cuối ngày |
|---|---|---|
| Ngày 1 | Rà lại danh sách 43 FR và ma trận quyền–nền tảng từ Tuần 2; xác định danh sách 5 tác nhân (2 nội bộ, 3 bộ mô phỏng). | Bảng phân tích tác nhân và quan hệ kế thừa quyền. |
| Ngày 2 | Rút trích và đặt mã danh mục Use Case cho nhóm Xác thực, Tài khoản, Sản phẩm/SKU, Kênh bán và Ánh xạ SKU (`UC-01..UC-08`). | Danh mục `UC-01..UC-08` gắn mã `FR-*`. |
| Ngày 3 | Rút trích danh mục Use Case cho nhóm Tiếp nhận đơn webhook, Xử lý đơn, Tồn kho, Đợt xuất và Báo cáo (`UC-09..UC-20`). | Danh mục đầy đủ `UC-01..UC-20` bao phủ 43/43 FR. |
| Ngày 4 | Dựng mã nguồn Mermaid cho Sơ đồ Use Case tổng quát và Sơ đồ phân hệ Quản trị–SKU–Báo cáo. | 2 file `.mmd` đầu tiên của Tuần 3. |
| Ngày 5 | Dựng mã nguồn Mermaid cho Sơ đồ phân hệ Tiếp nhận đơn–Tồn kho–Đợt xuất với đầy đủ quan hệ `«include»` và `«extend»`. | Hoàn tất bộ 3 file `.mmd` của Tuần 3. |
| Ngày 6 | Xuất ảnh PNG độ phân giải 2x vào `app/docs/diagrams/`, mở kiểm tra trực tiếp chữ tiếng Việt, nhãn, hướng mũi tên và bố cục. | Bộ 3 ảnh PNG sắc nét, đúng dấu tiếng Việt. |
| Ngày 7 | Hoàn thiện `app/docs/use-cases.md` và `Tuan_3_Phan_tich_tac_nhan_va_Use_Case.md`, kiểm tra toàn bộ liên kết và đối chiếu PI 1.3. | Hồ sơ Tuần 3 hoàn chỉnh sẵn sàng sang Tuần 4. |

### Tiêu chí hoàn thành tuần 3

- Xác định rõ Chủ cửa hàng, Nhân viên và ba bộ mô phỏng Shopee, Lazada, TikTok Shop cùng đúng phạm vi quyền và nền tảng.
- Có sơ đồ Use Case bao phủ đăng nhập/phân quyền, sản phẩm/SKU, ánh xạ SKU, nhận/xử lý đơn, tồn kho, đợt xuất và báo cáo, xuất kèm mã nguồn `.mmd` và ảnh `.png` đã kiểm tra trực quan.
- Danh mục Use Case trong `app/docs/use-cases.md` liên kết đủ `43/43` mã `FR-*`, đúng phân quyền và phân công nền tảng Web/Android.
