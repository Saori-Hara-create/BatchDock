# Tuần 4 — Đặc tả chi tiết Use Case

## 1. Mục tiêu tuần 4

Hoàn thành phần 2 của chuẩn đầu ra **PI 1.3** và **Mục 9 — Tuần 4** trong đề cương `H01` dựa trên bộ yêu cầu đã chốt tại [requirements.md](app/docs/requirements.md) và danh mục 20 Use Case cùng 3 sơ đồ Use Case của [Tuần 3](Tuan_3_Phan_tich_tac_nhan_va_Use_Case.md):

- Viết đặc tả chi tiết cho toàn bộ các ca sử dụng trọng tâm gồm: xác thực nền tảng, quản lý sản phẩm/SKU và ánh xạ SKU, tiếp nhận và xử lý đơn từ 3 bộ mô phỏng, quản lý tồn một kho, gom đơn và thực hiện đợt xuất, và xem báo cáo lợi nhuận ước tính.
- Chuẩn hóa từng đặc tả theo **biểu mẫu 10 mục** (Tên, Mã ID, Tác nhân chính, Tổng quan, Độ ưu tiên MoSCoW, Mối quan hệ, Tiền điều kiện, Dòng sự kiện chính đối thoại hai chiều giữa tác nhân và hệ thống bằng ngôn ngữ nghiệp vụ, Dòng sự kiện thay thế/ngoại lệ và Hậu điều kiện).
- Rút trích sẵn ma trận kịch bản kiểm thử (`SC-01..SC-26`) làm đầu vào trực tiếp cho thiết kế kiến trúc/API ở Tuần 5 và bộ Test Cases 6 thành phần ở Tuần 9.

Toàn bộ nội dung đặc tả chi tiết nằm tại **Mục 6** của [app/docs/use-cases.md](app/docs/use-cases.md#6-đặc-tả-chi-tiết-các-use-case-chính).

---

## 2. Phạm vi và cấu trúc bộ đặc tả Use Case

Bộ đặc tả tại [app/docs/use-cases.md](app/docs/use-cases.md#6-đặc-tả-chi-tiết-các-use-case-chính) gồm **15 Use Case trọng tâm được đặc tả đầy đủ theo biểu mẫu 10 mục** và **5 Use Case tra cứu/quản trị bổ trợ được tóm tắt đủ tiền điều kiện – luồng – hậu điều kiện** (đạt độ phủ `20/20` Use Case):

| Phân hệ nghiệp vụ | Use Case đặc tả đầy đủ 10 mục | Use Case bổ trợ tóm tắt | Liên kết trực tiếp trong `use-cases.md` |
|---|---|---|---|
| 1. Xác thực & Tài khoản | `UC-01` (Đăng nhập & xác thực phiên) | `UC-02` (Quản lý nhân viên) | [Mục 6.1](app/docs/use-cases.md#61-nhóm-xác-thực-nền-tảng) & [Mục 6.8](app/docs/use-cases.md#68-tóm-tắt-đặc-tả-5-use-case-tra-cứu-và-quản-trị-bổ-trợ) |
| 2. Sản phẩm, Kênh & Ánh xạ SKU | `UC-03`, `UC-05`, `UC-07`, `UC-08` | `UC-04`, `UC-06` | [Mục 6.2](app/docs/use-cases.md#62-nhóm-sản-phẩm-kênh-bán-và-ánh-xạ-sku) |
| 3. Tiếp nhận đơn mô phỏng | `UC-09` (`ORDER_CREATED`), `UC-10` (`ORDER_STATUS_CHANGE`) | `UC-11` (Nhật ký webhook) | [Mục 6.3](app/docs/use-cases.md#63-nhóm-tiếp-nhận-đơn-và-sự-kiện-từ-bộ-mô-phỏng) |
| 4. Quản lý & Xử lý đơn hàng | `UC-12` (Xem/lọc/chi tiết), `UC-13` (Kiểm tra lại đơn `on_hold`) | — | [Mục 6.4](app/docs/use-cases.md#64-nhóm-quản-lý-và-xử-lý-đơn-hàng-tập-trung) |
| 5. Quản lý tồn kho một kho | `UC-15` (Nhập kho), `UC-16` (Kiểm kê điều chỉnh) | `UC-14` (Xem tồn & sổ cái) | [Mục 6.5](app/docs/use-cases.md#65-nhóm-quản-lý-tồn-kho-một-kho) |
| 6. Gom đơn & Đợt xuất kho | `UC-17` (Gom đơn tạo đợt & phiếu nhặt), `UC-18` (Nhặt, đóng gói & bàn giao) | — | [Mục 6.6](app/docs/use-cases.md#66-nhóm-gom-đơn-và-quản-lý-đợt-xuất-kho) |
| 7. Báo cáo & Lợi nhuận | `UC-19` (Số đơn bàn giao), `UC-20` (Doanh thu & lợi nhuận ước tính) | — | [Mục 6.7](app/docs/use-cases.md#67-nhóm-báo-cáo-và-lợi-nhuận-ước-tính) |

### Quy ước trình bày áp dụng
- **Ngôn ngữ nghiệp vụ nhất quán:** Luồng sự kiện chính dài 5–8 bước, viết ở thể chủ động thể hiện rõ đối thoại giữa tác nhân và hệ thống, không trộn câu lệnh SQL hay đường dẫn API vào các bước nghiệp vụ; phần đối chiếu endpoint và mã `FR-*` được tách thành dòng ghi chú riêng bên dưới mỗi bảng.
- **Tiền điều kiện xác thực thống nhất:** Toàn bộ các ca sử dụng nội bộ đều ghi rõ tiền điều kiện đã đăng nhập thành công qua `UC-01` đúng với vai trò (`Owner` hoặc `Staff`) và nền tảng (Web ReactJS hoặc Android Kotlin).

---

## 3. Tổng hợp các nhánh ngoại lệ trọng yếu đã đặc tả

| Nhóm rủi ro nghiệp vụ | Use Case liên quan | Tình huống ngoại lệ / điều kiện biên | Hành vi hệ thống đã đặc tả |
|---|---|---|---|
| **Ánh xạ SKU & đơn thiếu mã** | `UC-07`, `UC-08`, `UC-09` | Đơn mới có dòng chưa ánh xạ; kích hoạt lại ánh xạ bị tắt; trùng cặp ánh xạ đang hoạt động; chọn bỏ qua (`ignore`) | Đưa đơn vào `on_hold` (giữ tồn = `0`), ghi nhận mã lạ chờ xử lý; khi tạo/kích hoạt ánh xạ chỉ cập nhật ngược biến thể và giá vốn cho các dòng chưa gắn biến thể (`variant_id IS NULL`) của đơn `on_hold`; chặn trùng cặp đang hoạt động; chọn `ignore` giữ nguyên đơn `on_hold`. |
| **Chống trùng & thứ tự webhook** | `UC-09`, `UC-10` | Sai khóa xác thực; dữ liệu thiếu trường; lặp mã sự kiện; lặp mã đơn kênh; sự kiện cập nhật cũ hơn; sự kiện đến trước khi tạo đơn | Từ chối sai khóa; ghi nhật ký lỗi cho dữ liệu sai đã xác thực; trả kết quả lặp/cũ mà không đổi đơn hay tồn; trả xung đột tạm thời khi chưa có đơn để bộ mô phỏng gửi lại; cô lập hoàn toàn trạng thái nguồn với trạng thái kho nội bộ. |
| **Giữ tồn toàn đơn & kiểm kê** | `UC-09`, `UC-13`, `UC-16` | Một đơn có nhiều dòng cùng SKU vượt tồn khả dụng; gọi lặp kiểm tra lại đơn đã sẵn sàng xuất; kiểm kê thấp hơn lượng đang giữ | Cộng dồn theo biến thể nội bộ trước khi kiểm tra tồn; giữ toàn đơn hoặc tạm giữ cả đơn (không giữ một phần); gọi lặp trên đơn `ready_to_ship` không giữ tồn lần hai; chặn kiểm kê khi số đếm mới nhỏ hơn lượng đã giữ. |
| **Gom đơn & bàn giao trừ tồn** | `UC-17`, `UC-18` | Gom nhóm có 1 đơn `on_hold` / khác hãng / đã thuộc đợt khác; chưa nhặt đủ đòi đóng gói; nhảy bước hoặc chưa `packed` đòi bàn giao; bấm lặp bàn giao | Hoàn tác cả nhóm gom đơn khi có 1 đơn sai điều kiện; chặn chuyển bước khi chưa nhặt đủ hoặc sai thứ tự; chỉ trừ tồn thực tế và lưu tỷ lệ phí đúng 1 lần khi chuyển `packed → handed_over`; gọi lặp bàn giao trả trạng thái hiện tại, không trừ tồn lần hai. |
| **Lợi nhuận & phân quyền báo cáo** | `UC-05`, `UC-19`, `UC-20` | Đổi tỷ lệ phí kênh sau bàn giao; đơn nhiều biến thể cùng sản phẩm; phần lẻ phí `0,5` đồng; Nhân viên truy cập báo cáo tài chính | Bảo toàn nguyên số liệu lịch sử nhờ `fee_rate_snapshot` và giá vốn dòng; đếm mỗi đơn tối đa 1 lần theo sản phẩm; làm tròn phí từng dòng đến đồng (`0,5` làm tròn lên); chặn Nhân viên truy cập doanh thu/giá vốn/lợi nhuận. |

---

## 4. Ma trận kịch bản kiểm thử suy ra từ đặc tả Use Case

Bảng dưới đây trích xuất **26 kịch bản kiểm thử trọng tâm (`SC-01..SC-26`)** trực tiếp từ luồng chính và các nhánh ngoại lệ ở Mục 6 của [use-cases.md](app/docs/use-cases.md) làm cơ sở xây dựng bộ Test Cases chi tiết:

| Mã KB | Use Case | Kịch bản kiểm thử chính / ngoại lệ | Kết quả kỳ vọng tóm tắt | Mã yêu cầu |
|---|---|---|---|---|
| `SC-01` | `UC-01` | Đăng nhập đúng tài khoản `Owner` / `Staff` trên Web và Android | Mở phiên làm việc hợp lệ, hiển thị đúng quyền và giao diện | `FR-AUTH-01..04` |
| `SC-02` | `UC-01` | Sai mật khẩu, tài khoản bị khóa mềm hoặc thiếu phiên xác thực | Từ chối truy cập, không cấp phiên làm việc | `FR-AUTH-01`, `03`, `NFR-01` |
| `SC-03` | `UC-03` | Tạo mới sản phẩm và biến thể hợp lệ trên Web (`Owner`) | Lưu biến thể, tự khởi tạo tồn kho `0 / 0 / 0` | `FR-PROD-01`, `02` |
| `SC-04` | `UC-03` | Tạo biến thể trùng SKU nội bộ, giá âm, hoặc `Staff` gọi thao tác ghi | Từ chối lưu (lỗi trùng/dữ liệu hoặc không đủ quyền) | `FR-PROD-02`, `03`, `FR-AUTH-03` |
| `SC-05` | `UC-05` | Cập nhật tỷ lệ phí sàn hợp lệ (`6,5%`) và thử nhập `< 0%` / `> 100%` / `Staff` sửa | Chấp nhận `6,5%`; từ chối giá trị ngoài `0..100%` và chặn `Staff` | `FR-CHAN-01` |
| `SC-06` | `UC-07` | Tạo ánh xạ `1:N` cho 1 SKU nội bộ từ 3 kênh; thử tạo trùng cặp đang hoạt động | Lưu đủ 3 kênh cho cùng SKU nội bộ; chặn trùng cặp đang hoạt động | `FR-CHAN-02`, `03` |
| `SC-07` | `UC-07`, `UC-08` | Ánh xạ (`map`) SKU lạ hoặc kích hoạt lại ánh xạ bị tắt cho đơn đang `on_hold` | Cập nhật ngược biến thể và giá vốn vào dòng đơn `on_hold`, đổi mục chờ sang `mapped` | `FR-CHAN-02`, `04` |
| `SC-08` | `UC-08` | Chọn bỏ qua (`ignore`) một mã SKU chưa ánh xạ | Ẩn mục khỏi danh sách chờ; đơn liên quan vẫn giữ trạng thái `on_hold` | `FR-CHAN-04` |
| `SC-09` | `UC-09` | 3 bộ mô phỏng Shopee, Lazada, TikTok Shop gửi `ORDER_CREATED` đủ SKU & đủ tồn | Chuẩn hóa về UTC, giữ tồn toàn đơn, đơn sang `ready_to_ship`, ghi nhật ký | `FR-SIM-01..05`, `FR-INV-04` |
| `SC-10` | `UC-09` | Gửi webhook sai/thiếu khóa xác thực kênh hoặc thiếu trường bắt buộc | Sai khóa từ chối ngay; sai dữ liệu đã xác thực từ chối và ghi nhật ký lỗi | `FR-SIM-05`, `NFR-01` |
| `SC-11` | `UC-09` | Gửi lặp cùng `(kênh, event_id)` hoặc `event_id` mới nhưng trùng `(kênh, mã đơn)` | Trả kết quả lặp/trùng, ghi nhật ký, không tạo đơn mới và không giữ tồn lần hai | `FR-SIM-04`, `FR-INV-06`, `NFR-04` |
| `SC-12` | `UC-09` | Nhận đơn mới có ít nhất 1 dòng chưa ánh xạ SKU | Đơn chuyển `on_hold` (`unmapped_sku`), sinh mục chờ ánh xạ, lượng giữ tồn = `0` | `FR-CHAN-04`, `FR-INV-07` |
| `SC-13` | `UC-09`, `UC-13` | Đơn có 2 dòng cùng ánh xạ 1 SKU (3 + 4 = 7) nhưng tồn khả dụng chỉ còn 5 | Cộng dồn trước khi xét, chuyển cả đơn sang `on_hold` (`insufficient_stock`), giữ tồn = `0` | `FR-INV-07` |
| `SC-14` | `UC-09`, `UC-13` | Hai đơn từ Shopee (2 áo) và Lazada (3 áo) cùng dùng 1 SKU nội bộ (tồn 10) | Sau 2 đơn: thực tế `10`, đã giữ `5`, khả dụng `5` | `FR-INV-04`, `07` |
| `SC-15` | `UC-10` | Nhận `ORDER_STATUS_CHANGE` mới hơn và gửi tiếp sự kiện cũ hơn/bằng | Sự kiện mới cập nhật riêng trạng thái nguồn (giữ nguyên trạng thái kho & tồn); sự kiện cũ bỏ qua | `FR-SIM-06` |
| `SC-16` | `UC-10` | Nhận `ORDER_STATUS_CHANGE` khi đơn chưa được tạo trên hệ thống | Từ chối tạm thời, không khóa `event_id` để bộ mô phỏng gửi lại thành công sau khi có đơn | `FR-SIM-06` |
| `SC-17` | `UC-12` | Lọc danh sách đơn tập trung đa kênh theo kênh, `on_hold`, hãng vận chuyển, từ khóa và xem lịch sử | Trả đúng tập đơn khớp bộ lọc, hiển thị tách biệt trạng thái nội bộ & nguồn kèm lý do `on_hold` | `FR-ORD-01`, `02`, `04`, `05` |
| `SC-18` | `UC-13` | Kiểm tra lại đơn `on_hold` sau khi ánh xạ đủ & nhập kho; thử gọi lặp trên đơn đã `ready_to_ship` | Lần đầu giữ tồn và sang `ready_to_ship` (xóa lý do); gọi lặp giữ nguyên, không giữ tồn lần hai | `FR-ORD-03`, `FR-INV-06` |
| `SC-19` | `UC-15` | Nhập kho bổ sung (+10) trên Web/Android và thử nhập số lượng `<= 0` hoặc thiếu lý do | Nhập hợp lệ tăng thực tế và khả dụng (+10), giữ nguyên đã giữ, ghi sổ cái; chặn dữ liệu sai | `FR-INV-02`, `05` |
| `SC-20` | `UC-16` | Kiểm kê hợp lệ (`new_on_hand >= reserved`), thử nhập `new_on_hand < reserved` và thử bằng `Staff` | Cập nhật khi hợp lệ và ghi sổ cái; chặn số đếm nhỏ hơn đã giữ và chặn `Staff` | `FR-INV-03`, `05` |
| `SC-21` | `UC-17` | Gom 2 đơn `ready_to_ship` từ Shopee (2 áo) và Lazada (3 áo) cùng hãng `GHN` | Tạo 1 đợt `created`, 2 đơn sang `in_batch`, phiếu nhặt có 1 dòng `AT-001-RED-M × 5` | `FR-BAT-01`, `02`, `04`, `05` |
| `SC-22` | `UC-17` | Thử gom nhóm có lẫn 1 đơn `on_hold`, khác hãng vận chuyển hoặc đã thuộc đợt khác | Từ chối và hoàn tác toàn bộ nhóm, không đơn nào bị đổi trạng thái | `FR-BAT-01`, `04`, `NFR-05` |
| `SC-23` | `UC-18` | Cập nhật nhặt quá số lượng, chuyển `packing` khi chưa nhặt đủ, hoặc bàn giao khi chưa `packed` | Chặn mọi thao tác sai điều kiện/nhảy bước; dữ liệu đợt và tồn kho giữ nguyên | `FR-BAT-03`, `06` |
| `SC-24` | `UC-18` | Hoàn tất tuần tự đến `handed_over` trên Android, đối chiếu Web và bấm lặp bàn giao | Web thấy ngay trạng thái mới; trừ tồn thực tế & đã giữ đúng 1 lần (`10/5/5 → 5/0/5`), gọi lặp không trừ lần hai | `FR-BAT-03`, `05`, `FR-INV-04`, `06`, `NFR-07` |
| `SC-25` | `UC-19`, `UC-20` | Xem báo cáo số đơn (`Staff`) và báo cáo đầy đủ (`Owner`) theo ngày bàn giao `UTC+7` | Chỉ tính đơn `handed_over`; `Staff` chỉ xem được số đơn và bị chặn báo cáo tài chính | `FR-RPT-01`, `02`, `04` |
| `SC-26` | `UC-20` | Kiểm tra công thức phí `6,5%`, làm tròn lẻ `0,5` đ, đếm đơn phân biệt theo SP và đổi phí kênh sau bàn giao | Khớp tay (`200.000/120.000/6,5% → 13.000 & 67.000`; `5.000,5 → 5.001`); đổi phí kênh không đổi số liệu cũ | `FR-RPT-03`, `04` |

---

## 5. Kết quả tuần 4 và đối chiếu hoàn thành PI 1.3

### Đầu ra đã hoàn thành ở Tuần 4
- Bộ đặc tả chi tiết 15 Use Case trọng tâm (biểu mẫu 10 mục) và tóm tắt 5 Use Case bổ trợ trong [app/docs/use-cases.md](app/docs/use-cases.md#6-đặc-tả-chi-tiết-các-use-case-chính).
- Tài liệu tổng hợp Tuần 4 kèm tổng hợp ngoại lệ trọng yếu và ma trận 26 kịch bản kiểm thử suy ra: [Tuan_4_Dac_ta_Use_Case.md](Tuan_4_Dac_ta_Use_Case.md).

### Đối chiếu trọn vẹn PI 1.3 (Tuần 3 + Tuần 4 — 10%)
- **Phần 1 — Sơ đồ Use Case (Tuần 3):** 5 tác nhân, 1 sơ đồ tổng quát dạng `«package»`, 2 sơ đồ chi tiết bao phủ `20/20` Use Case và `43/43` mã `FR-*`.
- **Phần 2 — Đặc tả Use Case (Tuần 4):** Đầy đủ đặc tả chi tiết cho toàn bộ các nhóm chức năng quy định tại `PI 1.3` (quản lý SKU & ánh xạ, nhận/xử lý đơn, cập nhật tồn kho, gom & xử lý đợt xuất, xem lợi nhuận ước tính), kèm luồng ngoại lệ và ma trận kịch bản kiểm thử sẵn sàng chuyển sang **Tuần 5 (Thiết kế kiến trúc, API và Payload)**.

---

## 6. Kế hoạch công việc chi tiết trong 7 ngày

| Ngày | Công việc trong ngày | Đầu ra cuối ngày |
|---|---|---|
| Ngày 1 | Rà lại danh mục 20 Use Case từ Tuần 3, chốt biểu mẫu đặc tả 10 mục và quy ước tách luồng nghiệp vụ khỏi chi tiết kỹ thuật. | Khung biểu mẫu đặc tả và danh sách 15 UC trọng tâm + 5 UC bổ trợ. |
| Ngày 2 | Viết đặc tả chi tiết nhóm Xác thực và Quản lý sản phẩm/kênh/ánh xạ SKU (`UC-01`, `UC-03`, `UC-05`, `UC-07`, `UC-08`). | Hoàn tất Mục 6.1–6.2 của `use-cases.md`. |
| Ngày 3 | Viết đặc tả chi tiết nhóm Tiếp nhận đơn mô phỏng và Xử lý đơn tập trung (`UC-09`, `UC-10`, `UC-12`, `UC-13`). | Hoàn tất Mục 6.3–6.4 với đủ nhánh chống trùng, thiếu ánh xạ/tồn. |
| Ngày 4 | Viết đặc tả chi tiết nhóm Tồn kho một kho (`UC-15`, `UC-16`) và Gom đơn – Đợt xuất (`UC-17`, `UC-18`). | Hoàn tất Mục 6.5–6.6 với đủ nhánh kiểm kê, gom đợt và bàn giao. |
| Ngày 5 | Viết đặc tả nhóm Báo cáo lợi nhuận ước tính (`UC-19`, `UC-20`) và tóm tắt 5 UC bổ trợ (`UC-02`, `04`, `06`, `11`, `14`). | Hoàn chỉnh toàn bộ Mục 6 của `app/docs/use-cases.md`. |
| Ngày 6 | Rút trích ma trận 26 kịch bản kiểm thử (`SC-01..SC-26`) từ luồng chính và các nhánh ngoại lệ, đối chiếu ngược với `requirements.md` và `api-contract.md`. | Bảng tổng hợp ngoại lệ và ma trận kịch bản kiểm thử. |
| Ngày 7 | Rà soát tính nhất quán hai chiều với `H01` (`PI 1.3`), kiểm tra toàn bộ bảng biểu, liên kết và bàn giao hồ sơ Tuần 4. | Hồ sơ Tuần 4 hoàn chỉnh sẵn sàng chuyển sang Tuần 5. |

### Tiêu chí hoàn thành tuần 4

- Đặc tả đủ các ca sử dụng trọng tâm về ánh xạ SKU, tiếp nhận và xử lý đơn, quản lý tồn một kho, gom và xử lý đợt xuất, và xem báo cáo lợi nhuận ước tính theo biểu mẫu 10 mục.
- Bao phủ đầy đủ các nhánh ngoại lệ quan trọng: đơn thiếu ánh xạ, thiếu tồn, sự kiện lặp/cũ/đến trước, kiểm kê nhỏ hơn lượng giữ, gom đơn sai điều kiện, nhảy bước/chưa nhặt đủ và gọi lặp bàn giao.
- Luồng nghiệp vụ viết rõ ràng theo đối thoại tác nhân – hệ thống bằng ngôn ngữ tự nhiên; đối chiếu API và kịch bản kiểm thử tách riêng, đủ căn cứ chuyển sang thiết kế kiến trúc và hoàn thiện hợp đồng API ở Tuần 5.
