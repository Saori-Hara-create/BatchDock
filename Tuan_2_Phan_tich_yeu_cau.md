# Tuần 2 — Phân tích yêu cầu

## 1. Mục tiêu phân tích yêu cầu

Cụ thể hóa kết quả khảo sát nghiệp vụ ở [Tuần 1](Tuan_1_Khao_sat_nghiep_vu.md) thành bộ yêu cầu phần mềm đầy đủ cho đồ án **BatchDock** theo **PI 1.2** và **Mục 9 — Tuần 2** của đề cương `H01`:

- Chốt danh mục yêu cầu chức năng (`FR-*`) và phi chức năng (`NFR-*`) có mã định danh và tiêu chí nghiệm thu quan sát được.
- Chốt ma trận phân quyền Chủ cửa hàng (`Owner`) / Nhân viên (`Staff`) và phân định rõ ranh giới thao tác giữa **Website quản trị ReactJS** và **Ứng dụng Android Kotlin**.
- Chốt quy tắc chống trùng webhook, ánh xạ SKU, quản lý tồn một kho, gom đơn xuất kho và công thức tính lợi nhuận ước tính kèm ví dụ tính tay đối chiếu.

Bản đặc tả đầy đủ từng mã yêu cầu và tiêu chí nghiệm thu chi tiết nằm tại [tài liệu yêu cầu chi tiết](app/docs/requirements.md).

## 2. Tổng hợp hệ thống yêu cầu

### 2.1 Tóm tắt 8 nhóm yêu cầu chức năng (43 FR)

| Nhóm chức năng | Mã yêu cầu | Số lượng | Vai trò chính | Nội dung cốt lõi |
|---|---|---:|---|---|
| Xác thực, phân quyền & tài khoản | `FR-AUTH-01..05` | 5 | Owner, Staff, Hệ thống | Đăng nhập JWT, phân quyền Owner/Staff, middleware kiểm tra token/quyền, tài khoản mẫu seed, quản lý tài khoản nhân viên (`soft delete`). |
| Sản phẩm, biến thể & SKU nội bộ | `FR-PROD-01..04` | 4 | Owner (CUD), All (R) | CRUD sản phẩm/biến thể, giá bán, giá vốn, SKU nội bộ duy nhất, tự khởi tạo tồn kho `0 / 0 / 0` khi tạo biến thể, tìm kiếm/lọc. |
| Kênh bán & ánh xạ SKU | `FR-CHAN-01..05` | 5 | Owner (kênh/phí), All (ánh xạ) | Khai báo 3 kênh mô phỏng (`shopee`, `lazada`, `tiktok`) và `fee_rate (%)`, ánh xạ `1:N` SKU nội bộ ↔ mã kênh, xử lý `unmapped_skus` (`map`/`ignore`) và cập nhật ngược đơn `on_hold`. |
| Bộ mô phỏng & tiếp nhận webhook | `FR-SIM-01..07` | 7 | Simulator, Hệ thống, Owner (log) | 3 simulator gửi `ORDER_CREATED` và `ORDER_STATUS_CHANGE`, xác thực `X-Webhook-Key`, chuẩn hóa về UTC, chống trùng bằng 2 khóa riêng, cô lập `channel_status`, nhật ký webhook. |
| Danh sách & xử lý đơn tập trung | `FR-ORD-01..05` | 5 | Owner, Staff, Hệ thống | Danh sách tập trung đa kênh, bộ lọc/tìm kiếm, chi tiết đơn (`status` nội bộ tách `channel_status` nguồn), nút kiểm tra lại đơn `on_hold`, lịch sử trạng thái. |
| Quản lý tồn kho một kho | `FR-INV-01..07` | 7 | Owner, Staff, Hệ thống | Số dư 3 chỉ số (`on_hand`, `reserved`, `available`), nhập kho, điều chỉnh kiểm kê (`new_on_hand >= reserved`), giữ tồn toàn đơn (all-or-nothing), trừ tồn 1 lần lúc bàn giao, sổ cái biến động. |
| Gom đơn & quản lý đợt xuất | `FR-BAT-01..06` | 6 | Owner, Staff, Hệ thống | Gom đơn `ready_to_ship` cùng hãng vận chuyển, 1 đơn tối đa 1 đợt, tổng hợp phiếu nhặt theo SKU, cập nhật số lượng tuyệt đối đã nhặt, tiến độ 5 bước `created → picking → packing → packed → handed_over`. |
| Báo cáo & lợi nhuận ước tính | `FR-RPT-01..04` | 4 | Owner (đầy đủ), Staff (số đơn) | Đếm đơn đã bàn giao theo kênh; báo cáo tổng quan, theo kênh, theo sản phẩm; tính phí sàn & lợi nhuận ước tính theo `fee_rate_snapshot` và lọc theo ngày bàn giao `UTC+7`. |

### 2.2 Tóm tắt yêu cầu phi chức năng (11 NFR theo FURPS+ / 3 trụ cột PI 1.2)

| Nhóm PI 1.2 / FURPS+ | Mã yêu cầu | Tóm tắt tiêu chí nghiệm thu |
|---|---|---|
| **Bảo mật (Security)** | `NFR-01` | Mật khẩu băm `bcrypt`, JWT có thời hạn, `X-Webhook-Key` theo kênh, truy vấn SQL tham số hóa chống SQL Injection; thiếu/sai trả `401`, sai quyền trả `403`. |
| **Ổn định & Toàn vẹn (Reliability)** | `NFR-04`, `NFR-05`, `NFR-08` | Khóa duy nhất DB chống trùng đơn và sự kiện; giao dịch MySQL (ACID + khóa dòng) bảo vệ giữ/trừ tồn và gom đợt; hiển thị lỗi rõ ràng trên Web/Android, không văng ứng dụng. |
| **Hiệu năng (Performance)** | `NFR-11` | Thời gian phản hồi các API danh sách/báo cáo `≤ 3 giây` trên dữ liệu mẫu; giữ tồn và trừ tồn hoàn tất đồng bộ tức thời trong giao dịch. |
| **Web, Android, API & Triển khai** | `NFR-02`, `NFR-03`, `NFR-06`, `NFR-07`, `NFR-09`, `NFR-10` | Đúng stack ReactJS, Kotlin/Android Studio, Node.js/Express, MySQL dùng chung; REST JSON chuẩn; Web hiển thị không vỡ bố cục từ `1280×720` trên Chrome/Edge mới nhất; Android thin-client; bộ dữ liệu mẫu 3 kênh và triển khai thử nghiệm kèm APK. |

Toàn bộ `43 FR` và `11 NFR` trong [requirements.md](app/docs/requirements.md) đều được gán độ ưu tiên **MoSCoW** (`Must`/`Should`), kèm mục **Ngoài phạm vi** và **Từ điển thuật ngữ (`TERM-01..15`)**.

## 3. Ma trận phân quyền và phân công nền tảng

Ký hiệu: **✅ Toàn quyền (Xem & Thao tác)** | **👁️ Chỉ xem** | **❌ Không có quyền**

| Nhóm | Thao tác nghiệp vụ | Owner | Staff | Web ReactJS | Android Kotlin |
|---|---|---:|---:|---|---|
| **Tài khoản** | Đăng nhập, xem thông tin phiên | ✅ | ✅ | Đăng nhập, giữ phiên | Đăng nhập, giữ phiên |
| | Quản lý tài khoản nhân viên *(G1)* | ✅ | ❌ | Xem, thêm, sửa, khóa | Không hỗ trợ |
| **Sản phẩm / SKU** | Xem, tìm kiếm sản phẩm & SKU nội bộ | 👁️ | 👁️ | Xem danh sách, chi tiết, lọc | Xem, tìm kiếm theo tên/SKU |
| | Thêm, sửa, vô hiệu hóa SP & biến thể | ✅ | ❌ | Thêm, sửa, vô hiệu hóa | Không hỗ trợ |
| **Kênh & Ánh xạ** | Xem danh sách kênh bán | 👁️ | 👁️ | Xem & lọc đơn/mapping | Dùng cho bộ lọc đơn/SKU |
| | Thêm kênh, cấu hình phí sàn (`fee_rate`) | ✅ | ❌ | Thêm, sửa cấu hình phí | Không hỗ trợ |
| | Xem ánh xạ SKU & SKU chưa ánh xạ | 👁️ | 👁️ | Xem, lọc theo kênh/trạng thái | Xem, tra cứu ánh xạ & SKU lạ |
| | Tạo, sửa, tắt ánh xạ; resolve SKU lạ *(G2)* | ✅ | ✅ | Tạo, sửa, tắt, resolve | Không hỗ trợ (làm trên Web) |
| **Webhook** | Xem nhật ký webhook (`webhook-logs`) | 👁️ | ❌ | Xem, lọc log | Không hỗ trợ |
| **Đơn hàng** | Xem danh sách tập trung, chi tiết & lịch sử | 👁️ | 👁️ | Xem, lọc, chi tiết, log | Xem, lọc, chi tiết đơn |
| | Kiểm tra lại đơn `on_hold` | ✅ | ✅ | Nút kiểm tra lại & giữ tồn | Nút kiểm tra lại sau nhập kho |
| **Tồn kho** | Xem số dư tồn & lịch sử biến động | 👁️ | 👁️ | Xem tồn, lọc sắp hết, sổ cái | Xem tồn theo SKU & lịch sử |
| | Nhập kho bổ sung (`stock-in`) | ✅ | ✅ | Tạo phiếu nhập kho | Nhập kho nhanh tại kho |
| | Điều chỉnh / kiểm kê (`adjustment`) | ✅ | ❌ | Điều chỉnh số đếm kiểm kê | Không hỗ trợ |
| **Đợt xuất** | Xem danh sách đợt, chi tiết & phiếu nhặt | 👁️ | 👁️ | Xem đợt & phiếu nhặt | Xem đợt & phiếu nhặt |
| | Gom đơn cùng hãng tạo đợt xuất | ✅ | ✅ | Chọn đơn cùng hãng, tạo đợt | Không hỗ trợ (tạo trên Web) |
| | Cập nhật số lượng nhặt trên phiếu nhặt | ✅ | ✅ | Cập nhật số lượng đã nhặt | **Trọng tâm:** cập nhật nhặt tại kho |
| | Chuyển tiến độ (`picking → handed_over`) | ✅ | ✅ | Cập nhật trạng thái đợt | **Trọng tâm:** nhặt, đóng gói, bàn giao |
| **Báo cáo** | Báo cáo số đơn đã bàn giao *(G3)* | 👁️ | 👁️ | Xem số đơn theo kênh | Không hỗ trợ |
| | Báo cáo doanh thu, giá vốn, phí & lợi nhuận | 👁️ | ❌ | Dashboard & bảng báo cáo | Không hỗ trợ |

## 4. Quy tắc nhập/xuất tồn kho, chống trùng và ví dụ kiểm chứng

### 4.1 Quy tắc cốt lõi đã chốt

1. **Chống trùng webhook & tách trạng thái nguồn:**
   - Xác thực từng kênh bằng `X-Webhook-Key`; mọi lượt gửi đã xác thực (kể cả trùng, cũ, payload lỗi) đều ghi `webhook_logs`.
   - Chống lặp sự kiện bằng `UNIQUE(channel_id, event_id)` (`webhook_events`); chống trùng đơn bằng `UNIQUE(channel_id, channel_order_id)` (`orders`).
   - Sự kiện `ORDER_STATUS_CHANGE` chỉ cập nhật `channel_status` và `channel_status_at` khi mới hơn (cũ hơn trả `ignored_stale`, chưa có đơn trả `409 ORDER_NOT_FOUND`), **không đổi `orders.status` nội bộ và không chạm tồn kho**.
2. **Tồn một kho & giữ hàng toàn đơn:**
   - Số dư luôn thỏa `available = on_hand - reserved`. Nhập kho tăng `on_hand` và `available`; kiểm kê từ chối nếu `new_on_hand < reserved`.
   - Cộng dồn số lượng theo từng `variant_id` trong đơn trước khi kiểm tra tồn; giữ toàn bộ (`confirmed → ready_to_ship`) trong 1 giao dịch MySQL hoặc đưa cả đơn vào `on_hold` (`hold_reason` là `unmapped_sku` hoặc `insufficient_stock`, lượng giữ bằng `0`).
   - Sau khi ánh xạ bù SKU (chỉ cập nhật ngược `variant_id` và snapshot `cost_price` vào các dòng đơn `on_hold` chưa gắn SKU `variant_id IS NULL`) hoặc nhập kho, nhân viên bấm kiểm tra lại đơn (`PUT /api/orders/:id/status`); gọi lặp trên đơn đã `ready_to_ship` không giữ tồn lần hai.
3. **Gom đợt xuất & bàn giao trừ tồn đúng một lần:**
   - Chỉ gom các đơn `ready_to_ship`, cùng `shipping_carrier` và `batch_id IS NULL`; vi phạm bất kỳ đơn nào trả `409` và rollback cả nhóm.
   - Tiến độ bắt buộc tuần tự `created → picking → packing → packed → handed_over` (nhảy bước hoặc chưa nhặt đủ trả `409`).
   - Tại bước `packed → handed_over`: cập nhật đợt + đơn sang `handed_over`, lưu `handed_over_at` và `fee_rate_snapshot`, giảm `on_hand` và `reserved` đúng 1 lần trong cùng giao dịch.

### 4.2 Kiểm chứng với ví dụ Tuần 1 (kho 10 áo `AT-001-RED-M`, hai đơn mua 2 và 3 áo)

| Bước | Sự kiện / Thao tác | Kết quả xử lý | `on_hand` | `reserved` | `available` |
|---:|---|---|---:|---:|---:|
| 0 | Tồn đầu kỳ | Chưa có đơn | **10** | **0** | **10** |
| 1 | Nhận đơn Shopee `KS-S01` (`SP-AT-001-RED-M × 2`, `GHN`) | Ánh xạ đủ, giữ 2 áo → `ready_to_ship` | **10** | **2** | **8** |
| 2 | Nhận đơn Lazada `KS-L01` (`LZ-AT-001-RED-M × 3`, `GHN`) | Ánh xạ đủ, giữ 3 áo → `ready_to_ship` | **10** | **5** | **5** |
| 3 | **Shopee gửi lại sự kiện cũ** (`duplicate_event` / `duplicate_order`) | Trả `200`, ghi log lượt lặp, **không giữ tồn lại** | **10** | **5** | **5** |
| 4 | Gom `KS-S01` + `KS-L01` tạo đợt `GHN` | Đợt `created`, phiếu nhặt **`AT-001-RED-M × 5`** | **10** | **5** | **5** |
| 5 | Nhặt đủ `5`, đóng gói chia 2 kiện, xác nhận `packed` | Đợt và 2 đơn chuyển sang `packed` | **10** | **5** | **5** |
| 6 | Xác nhận bàn giao (`packed → handed_over`) | Lưu `handed_over_at` & `fee_rate_snapshot`, **trừ tồn 5 áo** | **5** | **0** | **5** |
| 7 | **Gọi lặp thao tác bàn giao** | Trả `200` trạng thái hiện tại, **không trừ tồn lần hai** | **5** | **0** | **5** |

## 5. Quy tắc tính lợi nhuận ước tính và ví dụ đối chiếu 6,5%

- **Điều kiện & thời gian lọc:** Chỉ tính đơn có `status = handed_over`; lọc `from..to` (`YYYY-MM-DD`, gồm cả hai ngày) theo `orders.handed_over_at` quy đổi sang giờ Việt Nam (`UTC+7`).
- **Bảo toàn số liệu lịch sử:** Dùng `order_items.cost_price` (lưu lúc ánh xạ dòng hàng) và `orders.fee_rate_snapshot` (lưu từ kênh lúc bàn giao); đổi tỷ lệ phí của kênh sau bàn giao không ảnh hưởng số liệu cũ.
- **Công thức thống nhất trên từng dòng hàng `i`:**

```text
Doanh thu dòng (R_i)        = unit_price_i × quantity_i
Giá vốn dòng (C_i)          = cost_price_i × quantity_i
Phí sàn ước tính dòng (F_i) = round(R_i × fee_rate_snapshot / 100)   [làm tròn đến đồng, lẻ 0,5 làm tròn lên]
Lợi nhuận ước tính tổng     = tổng R_i − tổng C_i − tổng F_i
```

- **Ví dụ kiểm chứng chuẩn (tỷ lệ phí 6,5%):**
  - Dòng hàng đã bàn giao có doanh thu `200.000` đồng, giá vốn cả dòng `120.000` đồng, tỷ lệ phí `6,5%`.
  - Phí sàn ước tính = `round(200.000 × 6,5 / 100) = 13.000` đồng.
  - Lợi nhuận ước tính = `200.000 − 120.000 − 13.000 = 67.000` đồng.
- **Ví dụ kiểm chứng làm tròn lẻ 0,5 đồng:**
  - Đơn có 2 dòng, mỗi dòng doanh thu `100.010` đồng, giá vốn `60.000` đồng, tỷ lệ phí `5%`: phí mỗi dòng = `100.010 × 5 / 100 = 5.000,5` → làm tròn lên **`5.001` đồng**; tổng phí 2 dòng = **`10.002` đồng**; tổng lợi nhuận = **`70.018` đồng**.

## 6. Đối chiếu đề cương H01 (PI 1.2) và các quy ước thiết kế

- **Độ bao phủ H01:** Toàn bộ yêu cầu chức năng (sản phẩm/SKU, nhận đơn qua API mô phỏng 3 sàn, quản lý tồn một kho, gom đơn theo hãng vận chuyển, báo cáo lợi nhuận ước tính) và các tiêu chí phi chức năng của PI 1.2 (**bảo mật**, **ổn định**, **dùng được trên Web/Android** — kèm `NFR-11` bổ sung ngưỡng hiệu năng `≤ 3 giây` và tranh chấp đồng thời) đều được ánh xạ đầy đủ sang `43 FR` và `11 NFR` tại [Mục 6 của requirements.md](app/docs/requirements.md#6-đối-chiếu-yêu-cầu-với-đề-cương-h01).
- **Từ điển thuật ngữ:** 15 thuật ngữ cốt lõi của hệ thống được định nghĩa thống nhất tại [Mục 7 — Glossary](app/docs/requirements.md#7-từ-điển-thuật-ngữ-glossary).

### Các quy ước và giả định thiết kế đã thống nhất

| Mã | Quy ước áp dụng từ Tuần 2 |
|---|---|
| **G1** | Bổ sung `FR-AUTH-05` cho Chủ cửa hàng quản lý tài khoản nhân viên trên Web ngoài 2 tài khoản mẫu seed. |
| **G2** | Cho phép cả Owner và Staff tạo/sửa/tắt ánh xạ SKU và xử lý SKU chưa ánh xạ trên Web (chỉ Owner sửa sản phẩm gốc, giá vốn và phí kênh). |
| **G3** | Nhân viên được xem báo cáo số đơn đã bàn giao theo kênh (`FR-RPT-01`); doanh thu, giá vốn, phí và lợi nhuận (`FR-RPT-02..04`) chỉ dành cho Owner. |
| **G4** | Web ReactJS làm đủ quản trị, ánh xạ SKU, tạo đợt xuất và báo cáo; Android Kotlin phục vụ xem/tra cứu (SP/SKU, ánh xạ, đơn hàng, tồn kho) và thao tác kho (nhập kho, kiểm tra lại đơn `on_hold`, nhặt hàng, đóng gói, bàn giao). |
| **G5** | Áp dụng thống nhất 3 quy tắc kho từ Tuần 1 ([Tuan_1_Khao_sat_nghiep_vu.md](Tuan_1_Khao_sat_nghiep_vu.md), Mục 6): tạm giữ toàn đơn không giữ một phần; trừ tồn thực tế khi bàn giao đợt đã đóng gói xong; nhặt gộp theo SKU rồi chia kiện riêng cho từng đơn. |

## 7. Kết quả tuần 2

- Tài liệu tổng hợp Tuần 2: [Tuan_2_Phan_tich_yeu_cau.md](Tuan_2_Phan_tich_yeu_cau.md).
- Bản đặc tả yêu cầu đầy đủ (43 FR, 11 NFR kèm độ ưu tiên MoSCoW, tiêu chí nghiệm thu quan sát được, ma trận quyền & nền tảng, ngoài phạm vi, quy tắc nghiệp vụ, công thức lợi nhuận, bảng truy vết H01 và từ điển thuật ngữ): [app/docs/requirements.md](app/docs/requirements.md).

## 8. Kế hoạch công việc chi tiết trong 7 ngày

| Ngày | Công việc trong ngày | Đầu ra cuối ngày |
|---|---|---|
| Ngày 1 | Đối chiếu đề cương H01 (PI 1.2, Mục 9 Tuần 2) và kết quả khảo sát Tuần 1; lập danh mục 8 nhóm chức năng, yêu cầu phi chức năng và phạm vi loại trừ. | Cấu trúc bộ yêu cầu và phạm vi phân tích. |
| Ngày 2 | Hoàn thiện mã định danh và tiêu chí nghiệm thu quan sát được cho nhóm Xác thực, Sản phẩm/SKU và Kênh/Ánh xạ SKU (`FR-AUTH`, `FR-PROD`, `FR-CHAN`). | Bảng FR phần quản trị nền tảng và ánh xạ SKU. |
| Ngày 3 | Hoàn thiện tiêu chí nghiệm thu cho nhóm Webhook/Simulator, Đơn hàng tập trung, Tồn kho và Đợt xuất (`FR-SIM`, `FR-ORD`, `FR-INV`, `FR-BAT`). | Bảng FR phần vận hành đơn và xuất kho. |
| Ngày 4 | Hoàn thiện nhóm Báo cáo (`FR-RPT`) và 11 yêu cầu phi chức năng (`NFR-01..11`) phủ đủ bảo mật, ổn định, hiệu năng và Web/Android. | Bộ đầy đủ 43 FR và 11 NFR có độ ưu tiên MoSCoW và tiêu chí kiểm tra. |
| Ngày 5 | Xây dựng ma trận phân quyền Owner/Staff gắn với nền tảng Web ReactJS / Android Kotlin và chốt các giả định `G1..G5`. | Ma trận quyền–nền tảng và bảng giả định cần xác nhận. |
| Ngày 6 | Viết quy tắc nhập/xuất tồn kho, chống trùng, gom đợt, công thức lợi nhuận ước tính; tính tay kiểm chứng ví dụ 10 áo và ví dụ tỷ lệ phí 6,5%. | Phần quy tắc nghiệp vụ và ví dụ tính tay khớp số liệu. |
| Ngày 7 | Đối chiếu hai chiều với H01 và Tuần 1, rà liên kết nội bộ, sửa các điểm không nhất quán và bàn giao tài liệu Tuần 2. | Bộ hồ sơ Tuần 2 hoàn chỉnh sẵn sàng chuyển sang Tuần 3 (Use Case). |

### Tiêu chí hoàn thành tuần 2

- Bao phủ toàn bộ chức năng và phi chức năng của đề cương `H01` (PI 1.2), mỗi yêu cầu có mã định danh và tiêu chí nghiệm thu kiểm tra được.
- Có ma trận phân quyền Owner/Staff và ranh giới thao tác rõ ràng giữa Web ReactJS và Android Kotlin.
- Quy tắc nhập/xuất tồn kho, chống trùng sự kiện và gom đợt xuất được kiểm chứng khớp bằng ví dụ Tuần 1 (10 áo, 2 đơn 2 & 3 áo).
- Quy tắc tính lợi nhuận ước tính thống nhất, có ví dụ tính tay đối chiếu tỷ lệ 6,5% (`200.000` đ / `120.000` đ → phí `13.000` đ, lợi nhuận `67.000` đ) và ví dụ làm tròn lẻ `0,5` đồng.
- Nêu rõ phạm vi loại trừ, từ điển thuật ngữ và các quy ước thiết kế `G1..G5` làm căn cứ cho giai đoạn phân tích Use Case và thiết kế hệ thống.
