# Đặc tả Yêu cầu Phần mềm (Tuần 2) — Hệ thống quản lý đơn hàng đa kênh và gom đơn xuất kho (BatchDock)

Tài liệu này là đầu ra chính thức của **Tuần 2 — Phân tích yêu cầu** (tương ứng **PI 1.2** và **Mục 9 — Tuần 2** trong đề cương `H01_DTC235180026_TRINH_VAN_CHINH_KTPMK22B.docx`), làm căn cứ cho thiết kế Use Case (Tuần 3–4), kiến trúc/API (Tuần 5), ERD/Mockup (Tuần 6) và thi công phần mềm (Tuần 7–10).

---

## 1. Yêu cầu chức năng (Functional Requirements)

Mỗi yêu cầu chức năng được gán mã định danh duy nhất, độ ưu tiên theo chuẩn **MoSCoW** (`Must`: bắt buộc theo phạm vi cốt lõi `H01`; `Should`: quan trọng giúp vận hành trọn vẹn; `Could`: hỗ trợ mở rộng nhẹ), vai trò sử dụng và tiêu chí nghiệm thu quan sát được.

### 1.1 Xác thực, phân quyền và quản lý tài khoản

| ID | Ưu tiên | Mô tả yêu cầu | Vai trò | Tiêu chí nghiệm thu quan sát được |
|---|---|---|---|---|
| FR-AUTH-01 | Must | Đăng nhập bằng tên đăng nhập (`username`) và mật khẩu (`password`) để mở phiên làm việc và nhận thông tin người dùng (`id`, `username`, `role`, `full_name`). | Owner, Staff | Gửi đúng thông tin tới `POST /api/auth/login` trả HTTP `200` kèm JWT; gửi sai mật khẩu hoặc tài khoản bị vô hiệu hóa (`is_active = false`) trả HTTP `401`. |
| FR-AUTH-02 | Must | Phân quyền theo hai vai trò nội bộ: Chủ cửa hàng (`owner` — toàn quyền quản trị và báo cáo) và Nhân viên (`staff` — tác nghiệp đơn hàng, ánh xạ SKU, nhập kho, đợt xuất và xem báo cáo số đơn). | Owner, Staff | Gọi `GET /api/auth/me` trả đúng `role`; giao diện Web/Android ẩn hoặc khóa các thao tác không thuộc quyền của `staff` theo Mục 3. |
| FR-AUTH-03 | Must | Bảo vệ mọi chức năng nội bộ bằng cơ chế xác thực phiên và kiểm tra quyền vai trò trước khi xử lý nghiệp vụ. | Hệ thống | Gọi bất kỳ API nội bộ nào không có header `Authorization: Bearer <token>` hoặc token hết hạn trả `401`; gọi bằng token `staff` vào API chỉ dành cho `owner` trả `403`. |
| FR-AUTH-04 | Must | Khởi tạo sẵn tối thiểu 1 tài khoản Chủ cửa hàng và 1 tài khoản Nhân viên đang hoạt động trong bộ dữ liệu mẫu. | Hệ thống | Sau khi chạy seed DB mới, đăng nhập thành công được bằng cả tài khoản `owner` và `staff` mẫu mà không cần tạo thủ công trong DB. |
| FR-AUTH-05 | Should | Quản lý tài khoản nhân viên: xem danh sách, tạo mới, cập nhật thông tin và vô hiệu hóa tài khoản mà vẫn giữ lịch sử thao tác cũ. | Owner | `Owner` tạo được tài khoản `staff` mới (`POST /api/users`), sửa thông tin (`PUT /api/users/:id`) và vô hiệu hóa (`DELETE /api/users/:id`, `is_active = false`); tài khoản bị vô hiệu hóa không đăng nhập được nhưng lịch sử thao tác cũ vẫn giữ nguyên. |

### 1.2 Quản lý sản phẩm, biến thể và SKU nội bộ

| ID | Ưu tiên | Mô tả yêu cầu | Vai trò | Tiêu chí nghiệm thu quan sát được |
|---|---|---|---|---|
| FR-PROD-01 | Must | Tạo, xem, cập nhật và vô hiệu hóa sản phẩm gồm tên, mô tả, danh mục và ảnh minh họa. | Owner | `Owner` thực hiện `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id` thành công; sản phẩm bị vô hiệu hóa không còn trong danh sách chọn tạo biến thể mới; `Staff` gọi các method ghi nhận HTTP `403`. |
| FR-PROD-02 | Must | Tạo, xem, cập nhật và vô hiệu hóa biến thể sản phẩm gồm tên biến thể, thuộc tính phân biệt (`size`, `color`…), mã SKU nội bộ, giá bán tham chiếu và giá vốn; khi tạo biến thể mới thì tự động khởi tạo số dư tồn kho ban đầu bằng `0`. | Owner | `Owner` tạo biến thể mới (`POST /api/products/:productId/variants`) với `sale_price >= 0`, `cost_price >= 0`; kiểm tra `GET /api/inventory/:variantId` thấy ngay số dư `0 / 0 / 0`. |
| FR-PROD-03 | Must | Mã SKU nội bộ là duy nhất trên toàn hệ thống, do Chủ cửa hàng nhập khi tạo hoặc cập nhật biến thể sản phẩm. | Owner | Tạo hoặc sửa biến thể trùng mã `sku` đã tồn tại bị từ chối với HTTP `400/409` và giữ nguyên dữ liệu cũ. |
| FR-PROD-04 | Must | Xem danh sách và chi tiết sản phẩm kèm biến thể; tìm kiếm theo tên sản phẩm, mã SKU nội bộ và lọc theo danh mục, phân trang. | Owner, Staff | Cả `Owner` và `Staff` gọi `GET /api/products?search=&category=` và `GET /api/products/:id` nhận đúng danh sách biến thể, SKU, giá bán và số dư tồn tương ứng. |

### 1.3 Kênh bán mô phỏng và ánh xạ SKU đa kênh

| ID | Ưu tiên | Mô tả yêu cầu | Vai trò | Tiêu chí nghiệm thu quan sát được |
|---|---|---|---|---|
| FR-CHAN-01 | Must | Khai báo và cập nhật thông tin 3 kênh bán mô phỏng (`Shopee`, `Lazada`, `TikTok Shop`) gồm mã kênh, tên kênh và tỷ lệ phí sàn cấu hình (đơn vị `%`, ví dụ `6,5%`). | Owner | `Owner` cập nhật `fee_rate` qua `PUT /api/channels/:id` thành công; giá trị âm hoặc `> 100` bị từ chối `400`; `Staff` gọi `POST /api/channels` hoặc `PUT /api/channels/:id` nhận `403`. |
| FR-CHAN-02 | Must | Tạo, sửa và bật/tắt ánh xạ từ mã SKU của từng kênh về biến thể nội bộ; khi ánh xạ được tạo mới hoặc kích hoạt lại thì tự động cập nhật biến thể và lưu giá vốn chỉ cho các dòng hàng chưa gắn biến thể (`variant_id IS NULL`) thuộc các đơn đang tạm giữ cùng kênh và mã SKU đó. | Owner, Staff | Sau khi tạo mapping cho `(shopee, SP-AT-001-RED-M) -> AT-001-RED-M`, các dòng hàng chưa gắn SKU (`variant_id IS NULL`) của đơn Shopee đang `on_hold` có mã `SP-AT-001-RED-M` được điền `variant_id` và `cost_price` của biến thể; các dòng đã ánh xạ trước đó không bị ghi đè giá vốn. |
| FR-CHAN-03 | Must | Một SKU nội bộ gắn được với nhiều mã SKU từ nhiều kênh khác nhau (`1:N`), nhưng mỗi cặp `(kênh, mã SKU kênh)` chỉ ánh xạ tới duy nhất một biến thể nội bộ. | Hệ thống | Một biến thể `AT-001-RED-M` gắn được cả 3 mã của Shopee, Lazada, TikTok Shop; tạo trùng cặp `(channel_id, channel_sku_code)` đang hoạt động trả lỗi `409` (nếu bản ghi cũ đang `is_active = false` thì cập nhật kích hoạt lại). |
| FR-CHAN-04 | Must | Ghi nhận các mã SKU kênh chưa có ánh xạ khi tiếp nhận đơn vào danh sách chờ xử lý; cho phép nhân viên ánh xạ vào biến thể nội bộ hoặc ẩn khỏi danh sách chờ. | Owner, Staff | Gọi `GET /api/unmapped-skus?status=pending` hiển thị đúng các mã chưa ánh xạ; gọi `POST /api/unmapped-skus/:id/resolve` với `action: "map"` tạo bản ghi mapping, cập nhật mọi dòng `unmapped_skus` cùng `(channel_id, channel_sku_code)` sang `mapped` và cập nhật các dòng đơn `on_hold` liên quan. |
| FR-CHAN-05 | Must | Xem danh sách kênh bán mô phỏng và tỷ lệ phí sàn hiện hành để phục vụ bộ lọc đơn hàng, ánh xạ SKU và đối chiếu báo cáo. | Owner, Staff | Cả `Owner` và `Staff` gọi `GET /api/channels` trả HTTP `200` gồm đủ 3 kênh Shopee, Lazada, TikTok Shop. |

### 1.4 Bộ mô phỏng kênh bán và tiếp nhận đơn qua API/Webhook

| ID | Ưu tiên | Mô tả yêu cầu | Vai trò | Tiêu chí nghiệm thu quan sát được |
|---|---|---|---|---|
| FR-SIM-01 | Must | Bộ mô phỏng 3 sàn (`Shopee`, `Lazada`, `TikTok Shop`) tạo và gửi sự kiện tạo đơn mới và sự kiện cập nhật trạng thái đơn theo cấu trúc dữ liệu đặc thù của từng sàn. | Simulator | Mỗi simulator gửi payload có tên trường riêng (`order_sn`/`item_list` cho Shopee, `order_id`/`order_items` cho Lazada, `data.order_id`/`data.line_items` cho TikTok Shop) kèm `event_id` và `event_type`. |
| FR-SIM-02 | Must | Cung cấp cổng tiếp nhận đơn hàng và sự kiện đơn theo từng kênh mô phỏng (`Shopee`, `Lazada`, `TikTok Shop`) và phản hồi kết quả xử lý rõ ràng. | Hệ thống | Gửi đúng kênh tới `POST /api/webhook/:channel` với payload hợp lệ trả `201` (đơn mới) hoặc `200` (cập nhật/sự kiện lặp); gửi kênh không thuộc 3 kênh trên trả `400/404`. |
| FR-SIM-03 | Must | Bộ chuyển đổi (adapter) từng kênh chuẩn hóa dữ liệu đơn và thời điểm sự kiện về cấu trúc đơn thống nhất (múi giờ UTC), đồng thời lưu nguyên bản dữ liệu gốc nhận vào. | Hệ thống | Kiểm tra đơn sau khi tạo từ cả 3 kênh đều có đủ `channel_order_id`, `channel_status`, `channel_created_at` (UTC), `shipping_carrier`, thông tin người nhận, danh sách `order_items` và `raw_payload` khớp bản gốc. |
| FR-SIM-04 | Must | Chống xử lý lặp cùng một sự kiện theo `(kênh, mã sự kiện)` và chống nhập trùng đơn hàng theo `(kênh, mã đơn kênh)`. | Hệ thống | Gửi lại cùng `(channel_id, event_id)` trả `200` với `result: "duplicate_event"`; gửi `event_id` mới nhưng loại `ORDER_CREATED` có `(channel_id, channel_order_id)` đã tồn tại trả `200` với `result: "duplicate_order"`; cả hai trường hợp không tạo thêm đơn và không thay đổi số dư tồn kho. |
| FR-SIM-05 | Must | Xác thực nguồn gửi mô phỏng bằng khóa riêng theo từng kênh và ghi nhật ký cho mọi lượt gửi đã xác thực (tạo mới, cập nhật, trùng sự kiện, trùng đơn, sự kiện cũ và dữ liệu lỗi). | Hệ thống | Thiếu hoặc sai `X-Webhook-Key` trả `401` ngay; đúng key nhưng thiếu trường bắt buộc trả `400 VALIDATION_ERROR` và xuất hiện 1 dòng log lỗi tương ứng trong `webhook_logs`. |
| FR-SIM-06 | Must | Xử lý sự kiện cập nhật trạng thái nguồn: chỉ cập nhật trạng thái nguồn và thời điểm khi mới hơn dữ liệu hiện có, bỏ qua sự kiện cũ hơn hoặc bằng, từ chối tạm thời nếu đơn chưa tồn tại và giữ nguyên trạng thái kho nội bộ cùng tồn kho. | Hệ thống | Gửi `ORDER_STATUS_CHANGE` mới hơn trả `200` (`result: "updated"`), `channel_status` đổi sang giá trị mới nhưng `orders.status` và `inventory` không đổi; gửi timestamp cũ trả `200` (`result: "ignored_stale"`); đơn chưa có trả `409 ORDER_NOT_FOUND`. |
| FR-SIM-07 | Should | Xem và lọc nhật ký tiếp nhận webhook theo kênh, kết quả xử lý và khoảng thời gian. | Owner | `Owner` gọi `GET /api/webhook-logs?channel_id=&result=` nhận đúng danh sách các lượt gửi cùng payload và thông báo lỗi (nếu có); `Staff` gọi nhận `403`. |

### 1.5 Danh sách và xử lý đơn hàng tập trung

| ID | Ưu tiên | Mô tả yêu cầu | Vai trò | Tiêu chí nghiệm thu quan sát được |
|---|---|---|---|---|
| FR-ORD-01 | Must | Hiển thị danh sách đơn hàng tập trung từ cả 3 kênh trên cùng một màn hình; hỗ trợ tìm kiếm theo mã đơn kênh, tên người mua và lọc theo kênh, trạng thái nội bộ, hãng vận chuyển, khoảng thời gian, phân trang. | Owner, Staff | Gọi `GET /api/orders` với từng bộ lọc (`channel_id`, `status`, `shipping_carrier`, `search`, `from`, `to`) trả đúng tập đơn khớp điều kiện. |
| FR-ORD-02 | Must | Xem chi tiết đơn hàng gồm thông tin người nhận, kênh nguồn, hãng vận chuyển, trạng thái xử lý kho nội bộ tách biệt với trạng thái nguồn, lý do tạm giữ (nếu có), danh sách dòng hàng và lịch sử trạng thái. | Owner, Staff | Gọi `GET /api/orders/:id` trả đủ các trường trên; dòng hàng đã ánh xạ hiển thị SKU nội bộ, dòng chưa ánh xạ hiển thị `channel_sku_code` và trạng thái chờ ánh xạ. |
| FR-ORD-03 | Must | Cho phép nhân viên yêu cầu kiểm tra lại đơn đang tạm giữ sau khi bổ sung ánh xạ SKU hoặc nhập kho để đánh giá giữ tồn và chuyển sẵn sàng xuất; các bước từ khi gom đợt đến bàn giao do luồng đợt xuất điều khiển. | Owner, Staff | Gọi `PUT /api/orders/:id/status` (`status: "confirmed"`) trên đơn `on_hold` đã đủ SKU và đủ tồn sẽ giữ hàng và chuyển đơn sang `ready_to_ship` (xóa `hold_reason`); nếu vẫn thiếu trả `on_hold` kèm lý do; gọi lặp trên đơn đã `ready_to_ship` trả nguyên trạng thái hiện tại và không giữ tồn lần hai. |
| FR-ORD-04 | Must | Ghi nhật ký lịch sử mọi lần chuyển trạng thái nội bộ của đơn gồm trạng thái cũ, trạng thái mới, người/hệ thống thực hiện, ghi chú và thời điểm. | Hệ thống | Gọi `GET /api/orders/:id/logs` thấy đầy đủ chuỗi chuyển trạng thái từ lúc đơn được tạo đến trạng thái hiện tại theo đúng thứ tự thời gian. |
| FR-ORD-05 | Must | Đánh dấu và lọc riêng các đơn đang tạm giữ kèm lý do cụ thể (thiếu ánh xạ SKU hoặc thiếu tồn kho) để nhân viên nhận diện và xử lý. | Owner, Staff | Lọc `GET /api/orders?status=on_hold` hiển thị rõ từng đơn bị giữ với `hold_reason` là `unmapped_sku` hoặc `insufficient_stock`. |

### 1.6 Quản lý tồn kho một kho

| ID | Ưu tiên | Mô tả yêu cầu | Vai trò | Tiêu chí nghiệm thu quan sát được |
|---|---|---|---|---|
| FR-INV-01 | Must | Quản lý số dư tồn của một kho duy nhất cho từng biến thể với 3 chỉ số (`tồn thực tế`, `đã giữ`, `khả dụng = tồn thực tế − đã giữ`); hỗ trợ tìm kiếm theo tên/SKU và lọc mã sắp hết hàng. | Owner, Staff | Gọi `GET /api/inventory` và `GET /api/inventory/:variantId` luôn thấy `available == on_hand - reserved` và không có chỉ số nào âm. |
| FR-INV-02 | Must | Nhập kho bổ sung: tăng tồn thực tế và tồn khả dụng theo số lượng nhập dương, giữ nguyên lượng đã giữ, bắt buộc kèm lý do nhập. | Owner, Staff | Gọi `POST /api/inventory/stock-in` với `quantity = 10` làm `on_hand` tăng 10, `available` tăng 10, `reserved` giữ nguyên và sinh 1 bản ghi `inventory_transactions` loại `stock_in`. |
| FR-INV-03 | Must | Điều chỉnh / kiểm kê kho: cập nhật lại tồn thực tế theo số đếm thực tế và tính lại tồn khả dụng; từ chối nếu số đếm mới nhỏ hơn lượng hàng đang giữ cho các đơn. | Owner | `Owner` gọi `POST /api/inventory/adjustment` với `new_on_hand >= reserved` thành công và ghi log `adjustment`; gửi `new_on_hand < reserved` bị từ chối với HTTP `400/409`; `Staff` gọi nhận `403`. |
| FR-INV-04 | Must | Tự động giữ tồn khi đơn đủ điều kiện xuất và trừ tồn thực tế cùng lượng đã giữ khi đợt xuất được bàn giao. | Hệ thống | Khi đơn chuyển sang `ready_to_ship`, `reserved` tăng và `available` giảm đúng bằng tổng số lượng đơn; khi đợt chuyển sang `handed_over`, `on_hand` và `reserved` cùng giảm đúng số lượng đó, `available` không đổi. |
| FR-INV-05 | Must | Lưu sổ cái lịch sử biến động tồn kho cho mọi thao tác nhập, giữ hàng, trừ hàng bàn giao và điều chỉnh gồm số lượng thay đổi, số dư sau biến động, lý do, chứng từ tham chiếu, người thực hiện và thời điểm. | Owner, Staff | Gọi `GET /api/inventory/:variantId/transactions` hiển thị đầy đủ chuỗi biến động khớp chính xác với số dư hiện tại của SKU. |
| FR-INV-06 | Must | Đảm bảo không giữ tồn hoặc trừ tồn hai lần cho cùng một đơn hàng khi gặp lượt gửi lặp hoặc thao tác lặp. | Hệ thống | Gửi lặp webhook tạo đơn, gọi lặp `PUT /api/orders/:id/status` hoặc gọi lặp `PUT /api/batches/:id/status` (`handed_over`) đều không sinh thêm giao dịch `reserve`/`commit` thứ hai cho cùng một đơn. |
| FR-INV-07 | Must | Giữ tồn toàn đơn (all-or-nothing): cộng dồn số lượng theo từng biến thể trong đơn trước khi kiểm tra tồn khả dụng; chỉ giữ tồn khi mọi dòng đã ánh xạ và mọi biến thể đều đủ hàng, ngược lại đưa cả đơn vào tạm giữ với lượng giữ bằng `0`. | Hệ thống | Đơn có 2 dòng cùng ánh xạ về 1 SKU (cần 3 và 4, tổng 7) nhưng kho chỉ còn `available = 5` hoặc có 1 dòng khác chưa ánh xạ thì cả đơn chuyển sang `on_hold` và `reserved` của kho không tăng thêm đơn vị nào. |

### 1.7 Gom đơn theo hãng vận chuyển và quản lý đợt xuất

| ID | Ưu tiên | Mô tả yêu cầu | Vai trò | Tiêu chí nghiệm thu quan sát được |
|---|---|---|---|---|
| FR-BAT-01 | Must | Chọn các đơn sẵn sàng xuất, chưa thuộc đợt nào và có cùng hãng vận chuyển để gom thành một đợt xuất mới, đồng thời chuyển tất cả đơn trong nhóm sang trạng thái đã vào đợt. | Owner, Staff | Gọi `POST /api/batches` với danh sách đơn cùng hãng `GHN` và đều `ready_to_ship` tạo được đợt xuất mới; nếu trong danh sách có 1 đơn khác hãng hoặc đang `on_hold`, API trả `409` và không đơn nào bị đổi trạng thái. |
| FR-BAT-02 | Must | Tự động tổng hợp phiếu nhặt cho đợt xuất bằng cách cộng gộp số lượng theo từng biến thể từ toàn bộ các đơn trong đợt. | Hệ thống | Hai đơn cùng đợt mua 2 áo và 3 áo của cùng SKU `AT-001-RED-M` sinh ra đúng 1 dòng phiếu nhặt `AT-001-RED-M` với `total_quantity = 5, picked_quantity = 0`. |
| FR-BAT-03 | Must | Cập nhật tiến độ đợt xuất tuần tự qua 5 bước (`đã tạo → đang nhặt → đang đóng gói → đã đóng gói → đã bàn giao`), chặn nhảy bước, chỉ cho chuyển sang đóng gói khi đã nhặt đủ và chỉ cho bàn giao khi đã xác nhận đóng gói xong. | Owner, Staff | Gọi `PUT /api/batches/:id/status` nhảy từ `picking` sang `packed` hoặc sang `packing` khi `picked_quantity < total_quantity` hoặc sang `handed_over` khi chưa `packed` đều bị chặn với HTTP `409`. |
| FR-BAT-04 | Must | Đảm bảo mỗi đơn hàng chỉ thuộc tối đa một đợt xuất tại một thời điểm. | Hệ thống | Thử tạo đợt xuất mới có chứa `order_id` đã thuộc một đợt khác bị từ chối với HTTP `409`. |
| FR-BAT-05 | Must | Ghi nhận người thực hiện và thời điểm ở từng mốc tiến độ đợt xuất, đồng thời cập nhật đồng bộ trạng thái và lịch sử cho toàn bộ đơn trong đợt. | Hệ thống | Xem chi tiết đợt xuất (`GET /api/batches/:id`) sau khi bàn giao thấy đủ ID người thao tác và timestamp của các mốc; các đơn trong đợt đều có `status = handed_over` và `handed_over_at` hợp lệ. |
| FR-BAT-06 | Must | Xem phiếu nhặt tổng hợp và cập nhật số lượng tuyệt đối đã nhặt cho từng biến thể trong lúc đợt đang ở trạng thái nhặt hàng. | Owner, Staff | Gọi `PUT /api/batches/:id/pick-list` với `picked_quantity = 5` khi đợt ở `picking` cập nhật thành công (gọi lặp vẫn là 5); gửi số âm, lớn hơn `total_quantity` hoặc khi đợt không ở `picking` trả lỗi `400/409`. |

### 1.8 Báo cáo doanh thu và lợi nhuận ước tính

| ID | Ưu tiên | Mô tả yêu cầu | Vai trò | Tiêu chí nghiệm thu quan sát được |
|---|---|---|---|---|
| FR-RPT-01 | Should | Thống kê số lượng đơn hàng đã bàn giao theo từng kênh bán và khoảng ngày bàn giao. | Owner, Staff | Cả `Owner` và `Staff` gọi `GET /api/reports/order-count?from=&to=` nhận đúng số đơn đã `handed_over` của từng kênh; các đơn chưa `handed_over` không được tính. |
| FR-RPT-02 | Must | Báo cáo tổng quan, theo kênh bán và theo sản phẩm gồm 5 chỉ số: số đơn, doanh thu, giá vốn, phí sàn ước tính và lợi nhuận ước tính. | Owner | `Owner` xem được đủ 5 chỉ số trên `overview`, `by-channel`, `by-product`; `Staff` gọi 3 endpoint này bị từ chối với HTTP `403`. |
| FR-RPT-03 | Must | Tính phí sàn ước tính và lợi nhuận ước tính thống nhất theo từng dòng hàng của đơn đã bàn giao dựa trên giá vốn lưu trên dòng hàng và tỷ lệ phí sàn lưu tại thời điểm bàn giao, làm tròn phí từng dòng đến đồng (lẻ `0,5` làm tròn lên). | Owner | Với dòng hàng đã bàn giao có doanh thu `200.000` đ, giá vốn `120.000` đ, `fee_rate_snapshot = 6.5` (%), hệ thống trả phí `13.000` đ và lợi nhuận `67.000` đ; khi `Owner` đổi `fee_rate` của kênh sau thời điểm bàn giao, số liệu báo cáo của đơn đã bàn giao không thay đổi. |
| FR-RPT-04 | Must | Lọc báo cáo theo khoảng ngày bàn giao (giờ Việt Nam `UTC+7`), theo kênh và theo sản phẩm; đếm mỗi đơn chứa sản phẩm tối đa 1 lần trong cột số đơn theo sản phẩm. | Owner | Đơn có 2 dòng biến thể thuộc cùng 1 sản phẩm khi lọc `GET /api/reports/by-product` được đếm `order_count = 1` cho sản phẩm đó và cộng đủ doanh thu/giá vốn/phí của cả 2 dòng. |

---

## 2. Yêu cầu phi chức năng (Non-Functional Requirements — Phân loại theo FURPS+ / PI 1.2)

| ID | Nhóm (FURPS+) | Ưu tiên | Mô tả yêu cầu | Tiêu chí nghiệm thu quan sát được |
|---|---|---|---|---|
| NFR-01 | Security (Bảo mật) | Must | Mật khẩu lưu dạng băm `bcrypt`; API nội bộ bảo vệ bằng JWT có thời hạn; webhook dùng `X-Webhook-Key` riêng theo kênh; mọi truy vấn SQL dùng tham số hóa (parameterized query) chống SQL Injection. | Kiểm tra bảng `users` trong MySQL không có mật khẩu rõ; request sai JWT/key trả `401`, sai quyền trả `403`; nhập chuỗi độc hại như `' OR '1'='1` vào ô tìm kiếm/đăng nhập không vượt qua xác thực và không gây lỗi SQL. |
| NFR-02 | Constraints (Kiến trúc & Stack) | Must | Tuân thủ đúng công nghệ của đề cương: Website quản trị ReactJS, ứng dụng di động Kotlin/Android Studio, Backend Node.js/Express và cơ sở dữ liệu MySQL dùng chung. | Mã nguồn trong `app/` gồm đúng 4 thành phần ReactJS, Android Kotlin, Node.js/Express và schema MySQL; Web và Android kết nối cùng một backend/DB. |
| NFR-03 | Interface (Chuẩn API) | Must | Chuẩn hóa giao thức RESTful JSON, dùng đúng HTTP status code (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`) và cấu trúc wrapper `{ success, message, data, error_code }`. | Kiểm thử API cho các luồng thành công, thiếu quyền, dữ liệu sai và xung đột trạng thái đều trả đúng mã HTTP và cấu trúc JSON quy định. |
| NFR-04 | Reliability (Ổn định & Toàn vẹn) | Must | Ràng buộc chống trùng ở tầng CSDL bằng `UNIQUE(channel_id, channel_order_id)` trên `orders` và `UNIQUE(channel_id, event_id)` trên `webhook_events`. | Gửi đồng thời hoặc gửi lặp các request trùng sự kiện/trùng mã đơn không tạo ra 2 bản ghi trùng trong bảng `orders` hoặc `webhook_events`. |
| NFR-05 | Reliability (Ổn định & ACID) | Must | Các thao tác giữ tồn, gom đơn tạo đợt, bàn giao trừ tồn và kiểm kê kho phải chạy trong giao dịch MySQL (ACID) có khóa dòng liên quan. | Khi xảy ra lỗi giữa chừng (ví dụ 1 đơn trong nhóm gom đợt không hợp lệ), toàn bộ giao dịch được rollback, không để lệch dữ liệu giữa `orders`, `batches` và `inventory`. |
| NFR-06 | Usability (Giao diện Web) | Must | Giao diện Website quản trị ReactJS hiển thị rõ ràng, không tràn ngang hoặc chồng lấp cột bảng trên màn hình máy tính từ độ phân giải `1280×720` trở lên. | Mở các màn hình Đơn hàng, Ánh xạ SKU, Tồn kho, Đợt xuất và Báo cáo trên trình duyệt Chrome/Edge phiên bản hiện hành ở kích thước `1280×720` và `1920×1080`: toàn bộ bảng, bộ lọc và nút thao tác hiển thị đầy đủ, không vỡ bố cục. |
| NFR-07 | Supportability / Portability (Android) | Must | Ứng dụng Android Kotlin hoạt động theo mô hình thin-client: mọi trạng thái đơn, tồn kho và đợt xuất đọc/ghi trực tiếp qua REST API, không lưu trạng thái nghiệp vụ cục bộ lệch với server. | Sau khi nhân viên cập nhật số lượng nhặt hoặc chuyển trạng thái đợt xuất trên Android, tải lại màn hình tương ứng trên Website thấy ngay trạng thái và số liệu mới. |
| NFR-08 | Reliability & Usability (Xử lý lỗi) | Must | Hiển thị thông báo lỗi tiếng Việt rõ nguyên nhân trên cả Web và Android khi mất mạng, lỗi xác thực hoặc lỗi quy tắc nghiệp vụ (`400`, `401`, `403`, `409`). | Khi gọi API bị lỗi (ví dụ bấm bàn giao đợt chưa đóng gói xong hoặc tắt server backend), Web và Android hiện thông báo rõ ràng, không treo hoặc văng ứng dụng (crash). |
| NFR-09 | Supportability (Dữ liệu mẫu) | Must | Bộ dữ liệu mẫu (seed & simulator) bao phủ đủ 3 kênh (`Shopee`, `Lazada`, `TikTok Shop`), nhiều sản phẩm/biến thể, ánh xạ SKU, đơn đủ điều kiện, đơn thiếu ánh xạ/thiếu tồn, đợt xuất và đơn đã bàn giao. | Chạy script khởi tạo dữ liệu mẫu có sẵn đủ dữ liệu để trình diễn toàn bộ các ca kiểm tra từ nhận đơn, ánh xạ, giữ/trừ tồn, gom đợt đến báo cáo lợi nhuận. |
| NFR-10 | Portability / Deployment (Triển khai) | Must | Triển khai thử nghiệm được backend/MySQL/website ngoài môi trường dev cục bộ và đóng gói file `.apk` Android cấu hình kết nối tới backend triển khai đó. | Truy cập được website qua URL triển khai thử nghiệm; cài file `.apk` lên máy ảo hoặc thiết bị Android thật, đăng nhập và thao tác được với cùng backend. |
| NFR-11 | Performance (Hiệu năng) | Should | Thời gian phản hồi các API danh sách/báo cáo (có phân trang) đạt `≤ 3 giây` trên bộ dữ liệu mẫu tiêu chuẩn (tối thiểu 50 biến thể, 100 đơn hàng, 10 yêu cầu đồng thời); thao tác giữ tồn khi nhận đơn và trừ tồn khi bàn giao hoàn tất đồng bộ tức thời trong giao dịch khóa dòng để tránh bán vượt tồn khả dụng. | Đo thời gian phản hồi bằng công cụ kiểm thử API trên bộ dữ liệu mẫu nêu trên đều `≤ 3 giây` (ghi rõ kích thước seed, bộ lọc và mức đồng thời); gửi **đồng thời (concurrent)** 2 đơn khác mã cùng mua đơn vị cuối cùng của 1 SKU thì đúng 1 đơn giữ được hàng (`ready_to_ship`), 1 đơn chuyển `on_hold (insufficient_stock)` và `available = 0`. |

---

## 2.5 Ngoài phạm vi (Out-of-scope)

Các nội dung sau **nằm ngoài phạm vi** của đồ án BatchDock:
1. Không quản lý đa kho, chuyển kho nội bộ hay quản lý bắt buộc sơ đồ vị trí kệ (`Vị trí kệ` ở Tuần 1 chỉ là thông tin khảo sát tùy chọn).
2. Không kết nối Open API/OAuth trực tiếp với sàn Shopee, Lazada, TikTok Shop thật (chỉ dùng 3 bộ mô phỏng gửi API/webhook).
3. Không tích hợp API hãng vận chuyển thật (tạo/in mã vận đơn thật, đồng bộ hành trình giao hàng ngoài hệ thống).
4. Không xử lý quy trình hoàn hàng/đổi trả, hủy đơn sau bàn giao, công nợ nhà cung cấp, thuế hay kế toán sổ quỹ.
5. Không nhân đôi chức năng quản trị danh mục sản phẩm, cấu hình phí sàn, tạo đợt xuất hay báo cáo tài chính lên ứng dụng Android Kotlin.

---

## 3. Ma trận phân quyền Chủ cửa hàng / Nhân viên và phân công nền tảng (Web ReactJS / Android Kotlin)

### 3.1 Bảng phân quyền và nền tảng theo từng thao tác

Ký hiệu quyền:
- **✅ Toàn quyền (Xem & Thao tác/Cập nhật)** | **👁️ Chỉ xem (`GET`)** | **❌ Không có quyền**
- Cột nền tảng ghi rõ phạm vi hỗ trợ trên **Web ReactJS** và **Android Kotlin** để làm căn cứ thống nhất cho Use Case (Tuần 3–4), Mockup (Tuần 6) và lập trình (Tuần 7–9).

| Nhóm | Thao tác nghiệp vụ cụ thể | Mã yêu cầu | Chủ cửa hàng (`Owner`) | Nhân viên (`Staff`) | Web ReactJS | Android Kotlin |
|---|---|---|---|---|---|---|
| **Xác thực & Tài khoản** | Đăng nhập, xem thông tin phiên hiện tại (`/api/auth/*`) | FR-AUTH-01..03 | ✅ | ✅ | Đăng nhập, giữ phiên | Đăng nhập, giữ phiên |
| | Quản lý tài khoản nhân viên (`CRUD /api/users`) *(Giả định G1)* | FR-AUTH-05 | ✅ | ❌ | Xem, thêm, sửa, khóa | Không hỗ trợ |
| **Sản phẩm & SKU** | Xem, tìm kiếm sản phẩm và biến thể/SKU nội bộ | FR-PROD-04 | 👁️ | 👁️ | Xem danh sách, chi tiết, lọc | Xem, tìm kiếm theo tên/SKU |
| | Thêm, sửa, vô hiệu hóa sản phẩm & biến thể (giá bán, giá vốn) | FR-PROD-01..03 | ✅ | ❌ | Thêm, sửa, vô hiệu hóa | Không hỗ trợ |
| **Kênh & Ánh xạ SKU** | Xem danh sách kênh bán mô phỏng (`GET /api/channels`) | FR-CHAN-05 | 👁️ | 👁️ | Xem & dùng cho bộ lọc | Dùng cho bộ lọc đơn/SKU |
| | Thêm kênh, cấu hình tỷ lệ phí sàn (`fee_rate`) | FR-CHAN-01 | ✅ | ❌ | Thêm, sửa cấu hình phí sàn | Không hỗ trợ |
| | Xem ánh xạ SKU kênh và danh sách SKU chưa ánh xạ | FR-CHAN-02, 04 | 👁️ | 👁️ | Xem, lọc theo kênh/trạng thái | Xem, tra cứu ánh xạ & SKU chưa ánh xạ |
| | Tạo, sửa, tắt ánh xạ SKU; xử lý (`map`/`ignore`) SKU chưa ánh xạ *(Giả định G2)* | FR-CHAN-02, 04 | ✅ | ✅ | Tạo, sửa, tắt, resolve SKU lạ | Không hỗ trợ (thực hiện trên Web) |
| **Webhook & Log** | Gửi đơn/sự kiện mô phỏng (`POST /api/webhook/:channel`) | FR-SIM-01..06 | *(Simulator)* | *(Simulator)* | Bộ gửi/kịch bản simulator | Không áp dụng |
| | Xem nhật ký tiếp nhận webhook (`GET /api/webhook-logs`) | FR-SIM-07 | 👁️ | ❌ | Xem, lọc log thành công/lỗi | Không hỗ trợ |
| **Đơn hàng** | Xem danh sách đơn tập trung, lọc đơn, xem chi tiết & lịch sử đơn | FR-ORD-01, 02, 04, 05 | 👁️ | 👁️ | Xem danh sách, bộ lọc, chi tiết, log | Xem danh sách, bộ lọc, chi tiết đơn |
| | Yêu cầu kiểm tra lại đơn `on_hold` (`PUT /api/orders/:id/status`) | FR-ORD-03 | ✅ | ✅ | Nút kiểm tra lại & giữ tồn | Nút kiểm tra lại đơn sau khi nhập kho |
| **Tồn kho một kho** | Xem số dư tồn kho (`on_hand`, `reserved`, `available`) & lịch sử biến động | FR-INV-01, 05 | 👁️ | 👁️ | Xem bảng tồn, lọc sắp hết, xem sổ cái | Xem tồn kho theo SKU & lịch sử biến động |
| | Nhập kho bổ sung (`POST /api/inventory/stock-in`) | FR-INV-02 | ✅ | ✅ | Tạo phiếu nhập kho | Nhập kho nhanh tại kho |
| | Điều chỉnh / kiểm kê kho (`POST /api/inventory/adjustment`) | FR-INV-03 | ✅ | ❌ | Điều chỉnh số đếm kiểm kê | Không hỗ trợ (chỉ Owner trên Web) |
| **Đợt xuất & Phiếu nhặt** | Xem danh sách đợt xuất, chi tiết đợt và phiếu nhặt tổng hợp | FR-BAT-01, 02, 06 | 👁️ | 👁️ | Xem danh sách, chi tiết đợt, phiếu nhặt | Xem danh sách, chi tiết đợt, phiếu nhặt |
| | Chọn đơn `ready_to_ship` cùng hãng để tạo đợt xuất (`POST /api/batches`) | FR-BAT-01, 04 | ✅ | ✅ | Chọn đơn cùng hãng, tạo đợt xuất | Không hỗ trợ (tạo đợt trên Web) |
| | Cập nhật số lượng nhặt trên phiếu nhặt (`PUT /api/batches/:id/pick-list`) | FR-BAT-06 | ✅ | ✅ | Cập nhật số lượng đã nhặt | **Trọng tâm:** cập nhật số lượng đã nhặt tại kho |
| | Chuyển tiến độ đợt (`picking → packing → packed → handed_over`) | FR-BAT-03, 05 | ✅ | ✅ | Cập nhật trạng thái đợt | **Trọng tâm:** bắt đầu nhặt, đóng gói xong, bàn giao |
| **Báo cáo** | Xem báo cáo số lượng đơn đã bàn giao theo kênh (`order-count`) *(Giả định G3)* | FR-RPT-01 | 👁️ | 👁️ | Xem thống kê số đơn | Không hỗ trợ (xem trên Web) |
| | Xem báo cáo doanh thu, giá vốn, phí sàn và lợi nhuận ước tính (`overview`, `by-channel`, `by-product`) | FR-RPT-02..04 | 👁️ | ❌ | Dashboard & bảng báo cáo lợi nhuận, bộ lọc | Không hỗ trợ (báo cáo tài chính trên Web) |

### 3.2 Các quy ước và giả định thiết kế đã thống nhất

| Mã | Nội dung cần làm rõ từ đề cương H01 | Phương án thiết kế đã thống nhất |
|---|---|---|
| **G1** | H01 nêu hai vai trò Chủ cửa hàng và Nhân viên cùng bảo mật JWT/phân quyền (PI 1.1, 3.4) nhưng không nêu rõ có màn hình quản lý tài khoản nhân viên hay chỉ dùng tài khoản seed. | Bổ sung chức năng `FR-AUTH-05` cho phép `Owner` quản lý tài khoản nhân viên trên Web để chủ động cấp/khóa tài khoản khi vận hành. |
| **G2** | H01 cho phép người dùng ánh xạ SKU kênh nhưng chưa tách riêng `Staff` chỉ được xử lý SKU chưa ánh xạ hay được phép tạo/sửa bảng ánh xạ SKU nói chung. | Cho phép cả `Owner` và `Staff` tạo/sửa/tắt ánh xạ SKU và resolve SKU chưa ánh xạ trên Web (`FR-CHAN-02`, `FR-CHAN-04`), nhưng chỉ `Owner` được tạo/sửa sản phẩm gốc, giá vốn và tỷ lệ phí kênh. |
| **G3** | H01 giao báo cáo doanh thu/lợi nhuận ước tính cho quản trị, chưa nêu `Staff` có được xem thống kê số đơn hay không. | `Staff` chỉ được xem số lượng đơn đã bàn giao theo kênh trên Web (`FR-RPT-01`), không được xem doanh thu, giá vốn, phí sàn và lợi nhuận ước tính (`FR-RPT-02..04` chỉ dành cho `Owner`). |
| **G4** | H01 yêu cầu mockup Web & Android cho *đơn, SKU, tồn kho và đợt xuất* (PI 2.3) và Tuần 8 ghi *giao diện Android thao tác kho*, nhưng chưa chia chi tiết màn hình nào chỉ xem, màn hình nào cập nhật trên Android. | **Web ReactJS** đảm nhận toàn bộ quản trị danh mục, ánh xạ SKU, cấu hình kênh/phí, tạo đợt xuất, báo cáo và vận hành; **Android Kotlin** phủ đủ 4 mảng của PI 2.3 với ranh giới cố định: **xem/tra cứu** đối với Sản phẩm/SKU, Ánh xạ SKU và Đơn hàng; **xem + thao tác kho** gồm Nhập kho (`stock-in`), Kiểm tra lại đơn `on_hold` sau nhập kho, và thao tác trọn luồng tiến độ Đợt xuất (xem đợt, cập nhật phiếu nhặt, đóng gói xong, bàn giao). Báo cáo chỉ đặt trên Web. |
| **G5** | Ba câu hỏi khảo sát nghiệp vụ từ Tuần 1 ([Tuan_1_Khao_sat_nghiep_vu.md](../../Tuan_1_Khao_sat_nghiep_vu.md), Mục 6): xử lý phần còn lại khi 1 dòng thiếu ánh xạ/tồn; bước ghi giảm tồn thực tế; cách nhặt và chia kiện cho đơn khác kênh cùng hãng. | Áp dụng thống nhất tại Mục 4.2–4.3 (`FR-INV-07`, `FR-INV-04`, `FR-BAT-02`): tạm giữ cả đơn không giữ tồn một phần; chỉ trừ `on_hand` lúc bàn giao đợt đã đóng gói xong; nhặt gộp theo SKU nội bộ rồi chia kiện riêng cho từng đơn. |

---

## 4. Quy tắc nghiệp vụ cốt lõi và ví dụ kiểm chứng

### 4.1 Quy tắc tiếp nhận sự kiện, chống trùng và ánh xạ SKU

1. **Xác thực và ghi nhật ký webhook:**
   - Mọi request tới `POST /api/webhook/:channel` phải có header `X-Webhook-Key` khớp với khóa cấu hình của kênh đó. Nếu thiếu hoặc sai khóa, trả `401` ngay.
   - Mọi request đã qua bước xác thực khóa đều phải được ghi vào `webhook_logs` (gồm cả lượt tạo mới, cập nhật trạng thái nguồn, trùng sự kiện, trùng mã đơn, sự kiện cũ và lỗi dữ liệu `400`).
2. **Hai khóa chống trùng tách biệt:**
   - **Khóa sự kiện `(channel_id, event_id)`** (bảng `webhook_events`): Nếu cặp này đã tồn tại trong `webhook_events`, hệ thống trả `200` (`result: "duplicate_event"`), ghi log lượt lặp và không thực hiện lại bất kỳ thay đổi nào trên đơn hay tồn kho.
   - **Khóa đơn hàng `(channel_id, channel_order_id)`** (bảng `orders`): Nếu nhận sự kiện `ORDER_CREATED` có `event_id` mới nhưng cặp `(channel_id, channel_order_id)` đã tồn tại trong `orders`, hệ thống trả `200` (`result: "duplicate_order"`), giữ nguyên đơn hiện có và không giữ tồn lần hai.
3. **Sự kiện cập nhật trạng thái nguồn (`ORDER_STATUS_CHANGE`):**
   - Tìm đơn theo `(channel_id, channel_order_id)`. Nếu chưa có đơn, trả `409 ORDER_NOT_FOUND` (để bộ mô phỏng gửi lại sau khi tạo đơn).
   - So sánh thời điểm sự kiện (`occurred_at`) với `orders.channel_status_at`:
     - Nếu `occurred_at > channel_status_at`: cập nhật `channel_status` và `channel_status_at`, lưu `webhook_events`, trả `200` (`result: "updated"`).
     - Nếu `occurred_at <= channel_status_at`: bỏ qua cập nhật, lưu log `result: "ignored_stale"`, trả `200`.
   - **Nguyên tắc cô lập trạng thái:** Cập nhật `channel_status` hoàn toàn không làm thay đổi trạng thái xử lý kho nội bộ (`orders.status`) và không tác động tới tồn kho.
4. **Ánh xạ SKU kênh về biến thể nội bộ:**
   - Tra cứu bản ghi đang hoạt động (`is_active = true`) trong `sku_channel_mappings` theo cặp `(channel_id, channel_sku_code)`.
   - Khi dòng hàng ánh xạ được về `variant_id`, hệ thống sao chép ngay `cost_price` hiện tại của biến thể đó vào `order_items.cost_price`.
   - Nếu dòng hàng chưa có ánh xạ, `order_items.variant_id` và `order_items.cost_price` để `NULL`, đồng thời ghi nhận vào `unmapped_skus` (`status = pending`). Khi nhân viên tạo/kích hoạt ánh xạ hoặc resolve (`action = "map"`), hệ thống chỉ điền `variant_id` và chụp `cost_price` cho các dòng hàng chưa gắn biến thể (`variant_id IS NULL`) của đơn đang `on_hold` có cùng kênh và mã SKU kênh (không ghi đè giá vốn của các dòng đã ánh xạ trước đó).

### 4.2 Quy tắc tồn một kho, giữ hàng toàn đơn và xử lý đơn tạm giữ

1. **Ba chỉ số tồn của một kho duy nhất:**
   - Mỗi biến thể (`variant_id`) có đúng 1 dòng trong bảng `inventory` gồm:
     - `on_hand`: số lượng hàng thực tế đang nằm trong kho.
     - `reserved`: số lượng hàng đã giữ cho các đơn ở trạng thái `ready_to_ship`, `in_batch`, `picking`, `packed` (chưa bàn giao).
     - `available`: số lượng khả dụng cho đơn mới, luôn thỏa: `available = on_hand - reserved`.
2. **Nhập kho (`stock_in`) và Kiểm kê/điều chỉnh (`adjustment`):**
   - **Nhập kho (`quantity > 0`):** `on_hand_new = on_hand + quantity`, `reserved_new = reserved`, `available_new = available + quantity`.
   - **Điều chỉnh kiểm kê (`new_on_hand`):** Bắt buộc `new_on_hand >= reserved` (nếu `new_on_hand < reserved` thì từ chối `400/409`). Khi hợp lệ: `on_hand_new = new_on_hand`, `reserved_new = reserved`, `available_new = new_on_hand - reserved`.
3. **Giữ tồn cho toàn đơn (All-or-Nothing Reservation):**
   - Trước khi kiểm tra tồn, hệ thống **cộng dồn số lượng (`quantity`) của tất cả các dòng hàng trong đơn có cùng `variant_id`**.
   - Thứ tự kiểm tra trong cùng một giao dịch MySQL (có khóa dòng đơn và các dòng `inventory` liên quan):
     1. Nếu đơn còn bất kỳ dòng hàng nào có `variant_id IS NULL` → chuyển đơn sang `on_hold` với `hold_reason = "unmapped_sku"`, **không giữ tồn cho bất kỳ dòng nào (`reserved` tăng `0`)**.
     2. Nếu mọi dòng đều đã có `variant_id`, nhưng có ít nhất một `variant_id` có tổng số lượng cần trong đơn `> available` → chuyển đơn sang `on_hold` với `hold_reason = "insufficient_stock"`, **không giữ tồn cho bất kỳ dòng nào (`reserved` tăng `0`)**.
     3. Nếu mọi dòng đều đã ánh xạ **và** mọi `variant_id` đều có tổng số lượng cần `<= available` → tăng `reserved` và giảm `available` theo đúng số lượng của từng `variant_id`, ghi giao dịch `reserve`, chuyển đơn qua `confirmed` rồi sang ngay `ready_to_ship` (xóa `hold_reason = NULL`) trong cùng giao dịch.
4. **Kiểm tra lại đơn tạm giữ (`on_hold`):**
   - Sau khi nhân viên đã ánh xạ bù SKU hoặc nhập thêm hàng vào kho, nhân viên gọi `PUT /api/orders/:id/status` (`{ "status": "confirmed" }`) để chạy lại quy tắc giữ tồn toàn đơn ở mục 3.
   - Nếu gọi lại thao tác này trên đơn đã ở `ready_to_ship`, hệ thống trả nguyên trạng thái `ready_to_ship` và **không tăng `reserved` lần hai**.

### 4.3 Quy tắc gom đơn theo hãng vận chuyển, nhặt hàng, đóng gói và bàn giao

1. **Gom đơn tạo đợt xuất (`POST /api/batches`):**
   - Điều kiện để tập đơn `order_ids` được gom vào một đợt xuất của hãng `shipping_carrier`:
     - Tất cả các đơn đều đang ở trạng thái `ready_to_ship`.
     - Tất cả các đơn đều chưa thuộc đợt xuất nào (`batch_id IS NULL`).
     - Tất cả các đơn đều có cùng `shipping_carrier` khớp với hãng vận chuyển của đợt.
   - Nếu có bất kỳ đơn nào vi phạm 1 trong 3 điều kiện trên, giao dịch rollback và trả HTTP `409`.
   - Khi hợp lệ: tạo bản ghi `batches` (`status = created`), gán `batch_id` và đổi trạng thái tất cả đơn trong đợt sang `in_batch`, đồng thời cộng gộp số lượng theo từng `variant_id` để tạo các dòng phiếu nhặt `batch_pick_items` (`picked_quantity = 0`).
2. **Chuỗi tiến độ đợt xuất và đồng bộ trạng thái đơn:**
   - Đợt xuất bắt buộc đi theo thứ tự một chiều: **`created → picking → packing → packed → handed_over`**.
   - Khi đợt chuyển `created → picking`: các đơn trong đợt chuyển sang `picking`; nhân viên cập nhật số lượng tuyệt đối đã nhặt (`0 <= picked_quantity <= total_quantity`) cho từng SKU trên phiếu nhặt.
   - Khi đợt chuyển `picking → packing`: hệ thống kiểm tra mọi dòng trong `batch_pick_items` phải đạt `picked_quantity == total_quantity` (nếu còn dòng chưa nhặt đủ thì trả `409`); các đơn trong đợt vẫn ở `picking` trong lúc nhân viên chia hàng vào từng kiện đơn.
   - Khi đợt chuyển `packing → packed`: xác nhận toàn bộ các kiện đơn trong đợt đã đóng gói xong; tất cả đơn trong đợt chuyển sang `packed`.
   - Khi đợt chuyển `packed → handed_over` (bàn giao cho đơn vị vận chuyển):
     - Chỉ cho phép khi đợt đang ở `packed` (nếu chưa `packed` trả `409`).
     - Trong cùng một giao dịch MySQL:
       1. Chuyển trạng thái đợt và toàn bộ đơn trong đợt sang `handed_over`, ghi nhận `handed_over_by` và `handed_over_at`.
       2. Lưu snapshot tỷ lệ phí sàn hiện tại của kênh nguồn vào `orders.fee_rate_snapshot` cho từng đơn.
       3. Ghi giảm tồn kho chính thức (`commit`) **đúng một lần**: giảm cả `on_hand` và `reserved` theo đúng số lượng đã giữ của các đơn trong đợt (`available = on_hand - reserved` giữ nguyên không đổi).
     - Nếu gọi lặp `PUT /api/batches/:id/status` với `status = "handed_over"` trên đợt đã `handed_over`, hệ thống trả kết quả hiện tại và **không trừ tồn lần thứ hai**.

### 4.4 Kiểm chứng bằng ví dụ Tuần 1 (Kho có 10 áo, hai đơn mua 2 và 3 áo)

**Thiết lập ban đầu:**
- Biến thể nội bộ: `AT-001-RED-M` (Áo thun đỏ cỡ M).
- Ánh xạ SKU kênh đang hoạt động:
  - Kênh Shopee: `SP-AT-001-RED-M` → `AT-001-RED-M`
  - Kênh Lazada: `LZ-AT-001-RED-M` → `AT-001-RED-M`
- Tồn kho đầu kỳ của `AT-001-RED-M`: `on_hand = 10`, `reserved = 0`, `available = 10`.
- Hai đơn mô phỏng cùng dùng hãng vận chuyển **`GHN`**:
  - Đơn `KS-S01` (Shopee, `event_id = evt-s01`): mua `2` áo `SP-AT-001-RED-M`.
  - Đơn `KS-L01` (Lazada, `event_id = evt-l01`): mua `3` áo `LZ-AT-001-RED-M`.

**Bảng theo dõi trạng thái và số dư tồn kho qua từng bước:**

| Bước | Sự kiện / Thao tác | Kết quả xử lý đơn / đợt | `on_hand` (Thực tế) | `reserved` (Đã giữ) | `available` (Khả dụng) | Kiểm tra ràng buộc `on_hand - reserved` |
|---:|---|---|---:|---:|---:|---|
| 0 | Tồn đầu kỳ | Chưa có đơn | **10** | **0** | **10** | `10 - 0 = 10` ✅ |
| 1 | Nhận webhook đơn `KS-S01` (Shopee, mua 2 áo, `evt-s01`) | Đủ ánh xạ & `available (10) >= 2` → giữ 2 áo, `KS-S01` sang `ready_to_ship` | **10** | **2** | **8** | `10 - 2 = 8` ✅ |
| 2 | Nhận webhook đơn `KS-L01` (Lazada, mua 3 áo, `evt-l01`) | Đủ ánh xạ & `available (8) >= 3` → giữ 3 áo, `KS-L01` sang `ready_to_ship` | **10** | **5** | **5** | `10 - 5 = 5` ✅ |
| 3 | **Gửi lặp sự kiện:** Shopee gửi lại `evt-s01` (hoặc gửi event tạo mới trùng mã đơn `KS-S01`) | Trả `200` (`duplicate_event` / `duplicate_order`), ghi `webhook_logs`, **bỏ qua giữ tồn** | **10** | **5** | **5** | Giữ nguyên `10 / 5 / 5` ✅ |
| 4 | Gom 2 đơn `KS-S01` và `KS-L01` (cùng hãng `GHN`) tạo đợt xuất `BATCH-GHN-01` | Đợt ở `created`, 2 đơn sang `in_batch`, phiếu nhặt có 1 dòng **`AT-001-RED-M × 5`** (`picked = 0`) | **10** | **5** | **5** | Giữ nguyên `10 / 5 / 5` ✅ |
| 5 | Bắt đầu nhặt (`picking`), cập nhật `picked_quantity = 5`, chuyển `packing` → chia 2 áo và 3 áo vào 2 kiện → xác nhận `packed` | Đợt và 2 đơn chuyển sang `packed`, sẵn sàng bàn giao | **10** | **5** | **5** | Giữ nguyên `10 / 5 / 5` ✅ |
| 6 | Xác nhận bàn giao đợt (`packed → handed_over`) | Đợt và 2 đơn sang `handed_over`, lưu `handed_over_at` & `fee_rate_snapshot`, **trừ tồn 5 áo** | **5** | **0** | **5** | `5 - 0 = 5` ✅ |
| 7 | **Gọi lặp thao tác bàn giao:** gọi lại `PUT /api/batches/:id/status` (`handed_over`) cho `BATCH-GHN-01` | Trả `200` với trạng thái `handed_over` hiện tại (idempotent), **không trừ tồn lần hai** | **5** | **0** | **5** | Giữ nguyên `5 / 0 / 5` ✅ |

---

## 5. Quy tắc tính doanh thu, giá vốn, phí sàn và lợi nhuận ước tính

### 5.1 Thời điểm ghi nhận và bộ lọc thời gian

1. **Tập đơn đưa vào báo cáo:** Chỉ tính các đơn hàng đã hoàn tất bàn giao vận chuyển (**`orders.status = 'handed_over'`**). Các đơn ở trạng thái `on_hold`, `ready_to_ship`, `in_batch`, `picking`, `packed` chưa được ghi nhận vào báo cáo doanh thu và lợi nhuận.
2. **Ngày dùng để lọc báo cáo (`from`, `to`):**
   - Tham số lọc `from` và `to` có định dạng `YYYY-MM-DD` (bao gồm cả ngày bắt đầu và ngày kết thúc).
   - Hệ thống lọc theo trường **`orders.handed_over_at` sau khi quy đổi sang múi giờ Việt Nam (`UTC+7`, `Asia/Ho_Chi_Minh`)**, tức từ `00:00:00+07:00` của ngày `from` đến `23:59:59.999+07:00` của ngày `to`.
3. **Thời điểm chốt giá vốn và tỷ lệ phí sàn (bảo toàn số liệu lịch sử):**
   - **Giá vốn đơn vị (`order_items.cost_price`):** Được sao chép (snapshot) từ `product_variants.cost_price` tại thời điểm dòng hàng được ánh xạ thành công lần đầu.
   - **Tỷ lệ phí sàn (`orders.fee_rate_snapshot`):** Được sao chép (snapshot) từ `channels.fee_rate` (đơn vị `%`) tại đúng giao dịch chuyển đợt xuất sang `handed_over`. Việc Chủ cửa hàng thay đổi `channels.fee_rate` hoặc `product_variants.cost_price` về sau không làm thay đổi số liệu lịch sử của các đơn đã bàn giao trước đó.

### 5.2 Công thức tính toán và quy tắc làm tròn từng dòng

Với mỗi dòng hàng `i` (`order_items`) thuộc một đơn hàng đã `handed_over`:

```text
Doanh thu dòng (R_i)        = unit_price_i × quantity_i
Giá vốn dòng (C_i)          = cost_price_i × quantity_i
Phí sàn ước tính dòng (F_i) = round(R_i × fee_rate_snapshot / 100)
Lợi nhuận ước tính dòng     = R_i − C_i − F_i

Tổng hợp báo cáo:
  Tổng doanh thu (R)        = tổng các R_i
  Tổng giá vốn (C)          = tổng các C_i
  Tổng phí sàn ước tính (F) = tổng các F_i (cộng sau khi đã làm tròn từng dòng)
  Lợi nhuận ước tính (P)    = R − C − F
```

- **Quy tắc làm tròn phí từng dòng:** Làm tròn đến **đồng gần nhất** (số nguyên đồng) ngay trên từng dòng hàng trước khi cộng tổng; nếu phần thập phân đúng bằng **`0,5` đồng thì làm tròn lên** (`ROUND_HALF_UP`).
- **Quy tắc đếm số đơn (`order_count`):**
  - Trong báo cáo tổng quan và theo kênh: đếm số đơn `handed_over` thỏa bộ lọc.
  - Trong báo cáo theo sản phẩm (`by-product`): tiền (`R`, `C`, `F`, `P`) chỉ cộng từ các dòng hàng thuộc sản phẩm đó; số đơn (`order_count`) đếm số mã đơn phân biệt (`COUNT(DISTINCT order_id)`) có chứa ít nhất một dòng hàng của sản phẩm đó.

### 5.3 Ví dụ tính tay và đối chiếu công thức với tỷ lệ phí 6,5%

#### Ví dụ A — Kiểm chứng chuẩn với tỷ lệ phí 6,5% (theo yêu cầu nghiệm thu Tuần 2)
Xét một dòng hàng đã bàn giao trên kênh Shopee có:
- Doanh thu dòng hàng (`R_1`): `200.000` đồng (ví dụ `quantity = 1`, `unit_price = 200.000` đồng).
- Giá vốn cả dòng (`C_1`): `120.000` đồng.
- Tỷ lệ phí sàn lưu lúc bàn giao (`fee_rate_snapshot`): `6,5%` (`6.5`).

Tính theo công thức Mục 5.2:
1. **Phí sàn ước tính của dòng:** `round(200.000 × 6,5 / 100) = round(13.000) = 13.000` đồng.
2. **Lợi nhuận ước tính của dòng:** `200.000 − 120.000 − 13.000 = 67.000` đồng.

⇒ **Kết quả khớp chính xác:** Phí sàn ước tính = **`13.000` đồng**, Lợi nhuận ước tính = **`67.000` đồng** (cùng tỷ lệ với số liệu mẫu của kênh Shopee trong `api-contract.md`: doanh thu `20.000.000` đ, giá vốn `12.000.000` đ, phí 6,5% = `1.300.000` đ, lợi nhuận = `6.700.000` đ).

#### Ví dụ B — Kiểm chứng quy tắc làm tròn lẻ 0,5 đồng từng dòng trước khi cộng
Giả sử một đơn đã bàn giao gồm 2 dòng hàng, trong đó mỗi dòng có doanh thu `100.010` đồng, giá vốn `60.000` đồng và tỷ lệ phí kênh lúc bàn giao là `5%`:
- Phí từng dòng trước làm tròn: `100.010 × 5 / 100 = 5.000,5` đồng → làm tròn lên thành **`5.001` đồng**.
- Tổng phí của 2 dòng theo quy tắc cộng từng dòng đã làm tròn: `5.001 + 5.001 = 10.002` đồng (lợi nhuận mỗi dòng = `100.010 − 60.000 − 5.001 = 35.009` đồng; tổng lợi nhuận = **`70.018` đồng**).

---

## 6. Đối chiếu yêu cầu với Đề cương H01

| Mục / PI trong Đề cương H01 | Nội dung yêu cầu trong H01 | Mã yêu cầu trong `requirements.md` | Phân loại (Quy định H01 vs Quyết định thiết kế) |
|---|---|---|---|
| **Mục 5, 7a, PI 1.1, PI 3.4** | Vai trò Chủ cửa hàng và Nhân viên; bảo vệ tài khoản bằng JWT và phân quyền | `FR-AUTH-01..04`, `NFR-01` | **H01 quy định** trực tiếp 2 vai trò và JWT. |
| *(Mở rộng hỗ trợ vận hành)* | Quản lý tài khoản nhân viên (`CRUD /api/users` cho Chủ cửa hàng) | `FR-AUTH-05` | **Quyết định thiết kế** (xem Giả định G1) giúp Chủ cửa hàng quản lý nhân sự mà không phải sửa trực tiếp trong DB. |
| **Mục 5, 7a, PI 1.2, PI 2.1, PI 3.3** | Quản lý sản phẩm/biến thể, SKU nội bộ, giá bán, giá vốn | `FR-PROD-01..04` | **H01 quy định**; việc tự tạo dòng `inventory (0,0,0)` khi tạo biến thể là quyết định kỹ thuật để tránh lỗi khóa dòng tồn kho. |
| **Mục 5, 7a, PI 1.2, PI 2.1, PI 3.3** | Khai báo kênh mô phỏng, cấu hình tỷ lệ phí sàn, ánh xạ SKU trực tiếp từ các kênh về SKU nội bộ | `FR-CHAN-01..05` | **H01 quy định**; việc lưu bảng `unmapped_skus` và thao tác `resolve (map/ignore)` là thiết kế chi tiết để nhân viên xử lý mã lạ. |
| **Mục 5, 7a, PI 1.2, PI 2.2, PI 3.2, PI 3.4** | Bộ mô phỏng Shopee, Lazada, TikTok Shop gửi đơn/sự kiện qua API/webhook; chuẩn hóa, ghi nhật ký và ngăn nhập trùng | `FR-SIM-01..07`, `NFR-04` | **H01 quy định**; việc dùng header `X-Webhook-Key` và tách 2 khóa chống trùng `(channel_id, event_id)` + `(channel_id, channel_order_id)` là quyết định thiết kế để phân biệt gửi lặp sự kiện với sự kiện cập nhật trạng thái. |
| **Mục 5, 7a, PI 1.2, PI 3.3** | Tiếp nhận và xử lý đơn hàng tập trung, đưa đơn vào danh sách chung | `FR-ORD-01..05` | **H01 quy định**; việc tách `status` nội bộ với `channel_status` nguồn và dùng `PUT /api/orders/:id/status` làm nút kiểm tra lại đơn `on_hold` là quyết định thiết kế. |
| **Mục 5, 7a, PI 1.2, PI 2.1, PI 3.3, PI 3.4** | Quản lý tồn của một kho, cập nhật nhập/xuất, bảo đảm cập nhật tồn nhất quán | `FR-INV-01..07`, `NFR-05` | **H01 quy định**; việc chia 3 chỉ số `on_hand / reserved / available`, giữ tồn toàn đơn (all-or-nothing) và chỉ trừ `on_hand` khi bàn giao đợt xuất là quyết định thiết kế. |
| **Mục 5, 7a, PI 1.2, PI 3.3** | Gom đơn theo quy tắc cố định (hãng vận chuyển) thành đợt xuất, lập phiếu nhặt, theo dõi nhặt, đóng gói, bàn giao | `FR-BAT-01..06` | **H01 quy định**; việc tách 5 bước tiến độ `created → picking → packing → packed → handed_over` (thêm `packed` trước `handed_over`) là quyết định thiết kế để chặn bàn giao khi chưa đóng gói xong. |
| **Mục 5, 7a, PI 1.2, PI 2.1, PI 3.3, PI 3.4** | Báo cáo số đơn, doanh thu và lợi nhuận ước tính theo kênh/sản phẩm từ doanh thu trừ giá vốn và phí sàn theo tỷ lệ cấu hình | `FR-RPT-01..04` | **H01 quy định** công thức chung; việc chỉ tính đơn `handed_over`, lọc theo ngày bàn giao `UTC+7`, lưu `fee_rate_snapshot` và làm tròn phí từng dòng `HALF_UP` đến đồng là quyết định thiết kế để số liệu nhất quán. |
| **PI 1.2 (phi chức năng)** | Bảo mật, ổn định và dùng được trên Web/Android | Bảo mật: `NFR-01`; Ổn định: `NFR-04`, `NFR-05`, `NFR-08`; Dùng trên Web/Android: `NFR-02`, `NFR-06`, `NFR-07`, `NFR-10` | **H01 quy định** trực tiếp các tiêu chí phi chức năng của PI 1.2. |
| *(Bổ sung chuẩn chất lượng)* | Ngưỡng thời gian phản hồi danh sách/báo cáo `≤ 3 giây` và toàn vẹn khóa dòng khi gửi đơn đồng thời | `NFR-11` | **Quyết định thiết kế bổ sung** theo chuẩn chất lượng hiệu năng (`PTTKHT` Bài 8, Bảng 8.4; `KTTKPM` Bài 2) để định lượng kiểm thử ở Tuần 9. |
| **Mục 5, 7a, PI 2.2, PI 2.3, PI 3.2, PI 4.1, PI 4.2** | Website ReactJS, ứng dụng Android Kotlin, Node.js/Express, MySQL; API chuẩn; dữ liệu mẫu; triển khai thử nghiệm Web/API và cài đặt APK Android | `NFR-02`, `NFR-03`, `NFR-06..11` | **H01 quy định** toàn bộ stack, dữ liệu thử nghiệm và yêu cầu triển khai. |

---

## 7. Từ điển thuật ngữ (Glossary)

Các thuật ngữ dưới đây được định nghĩa duy nhất và sử dụng thống nhất xuyên suốt toàn bộ tài liệu và mã nguồn của dự án BatchDock:

| Mã | Thuật ngữ / Ký hiệu | Định nghĩa thống nhất trong BatchDock |
|---|---|---|
| `TERM-01` | **SKU nội bộ (`sku`)** | Mã định danh duy nhất của một biến thể sản phẩm (`product_variants`) dùng để quản lý tồn kho, nhặt hàng và báo cáo trong BatchDock. |
| `TERM-02` | **SKU kênh (`channel_sku_code`)** | Mã sản phẩm/biến thể riêng trên từng kênh bán mô phỏng (`Shopee`, `Lazada`, `TikTok Shop`), được ánh xạ về một SKU nội bộ qua bảng `sku_channel_mappings`. |
| `TERM-03` | **SKU chưa ánh xạ (`unmapped_sku`)** | Mã SKU kênh nhận từ webhook nhưng chưa có ánh xạ hoạt động về SKU nội bộ, làm đơn hàng bị chuyển sang trạng thái tạm giữ (`on_hold`). |
| `TERM-04` | **Tồn thực tế (`on_hand`)** | Tổng số lượng hàng hóa thực tế đang có trong kho duy nhất của cửa hàng, chỉ giảm khi bàn giao đợt xuất (`commit`) hoặc điều chỉnh kiểm kê. |
| `TERM-05` | **Tồn đã giữ (`reserved`)** | Số lượng hàng đã được giữ chỗ cho các đơn đủ điều kiện (`ready_to_ship`, `in_batch`, `picking`, `packed`) nhưng chưa bàn giao cho hãng vận chuyển. |
| `TERM-06` | **Tồn khả dụng (`available`)** | Số lượng hàng còn có thể giữ cho đơn hàng mới, luôn được tính bằng `on_hand - reserved`. |
| `TERM-07` | **Trạng thái nguồn (`channel_status`)** | Trạng thái gốc của đơn hàng do bộ mô phỏng sàn gửi sang (ví dụ `READY_TO_SHIP`, `SHIPPED`), tách biệt hoàn toàn với trạng thái xử lý kho nội bộ. |
| `TERM-08` | **Trạng thái nội bộ (`status`)** | Trạng thái vận hành của đơn hàng trong kho BatchDock (`pending`, `on_hold`, `confirmed`, `ready_to_ship`, `in_batch`, `picking`, `packed`, `handed_over`). |
| `TERM-09` | **Tạm giữ (`on_hold`)** | Trạng thái đơn hàng chưa đủ điều kiện giữ tồn do thiếu ánh xạ SKU (`unmapped_sku`) hoặc thiếu tồn khả dụng (`insufficient_stock`); đơn `on_hold` có lượng giữ tồn bằng `0`. |
| `TERM-10` | **Đợt xuất (`batch`)** | Tập hợp các đơn `ready_to_ship` có cùng hãng vận chuyển (`shipping_carrier`) được gom chung để nhặt hàng, đóng gói và bàn giao qua 5 bước `created → picking → packing → packed → handed_over`. |
| `TERM-11` | **Phiếu nhặt (`pick list`)** | Danh sách tổng hợp số lượng cần nhặt theo từng biến thể nội bộ (`batch_pick_items`) cộng dồn từ tất cả đơn hàng trong một đợt xuất. |
| `TERM-12` | **Bàn giao (`handed_over`)** | Mốc hoàn tất giao toàn bộ kiện hàng của đợt xuất cho đơn vị vận chuyển; tại đây hệ thống trừ `on_hand`/`reserved` đúng 1 lần, ghi `handed_over_at` và lưu `fee_rate_snapshot`. |
| `TERM-13` | **Tỷ lệ phí lưu vết (`fee_rate_snapshot`)** | Phần trăm phí sàn (`%`, ví dụ `6.5`) sao chép từ cấu hình kênh vào đơn tại thời điểm bàn giao để bảo toàn số liệu lợi nhuận lịch sử. |
| `TERM-14` | **Giá vốn dòng (`cost_price`)** | Giá vốn đơn vị sao chép từ `product_variants.cost_price` vào `order_items` lúc dòng hàng được ánh xạ lần đầu. |
| `TERM-15` | **Khóa sự kiện (`event_id`)** | Mã định danh duy nhất của từng thông điệp webhook do bộ mô phỏng gửi sang, dùng kèm `channel_id` để chặn xử lý lặp sự kiện mà vẫn cho phép cập nhật trạng thái đơn đã có. |
