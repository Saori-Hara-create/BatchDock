# Tuần 1 — Khảo sát nghiệp vụ đa kênh và xuất kho

## 1. Mục tiêu khảo sát

Làm rõ cách cửa hàng tiếp nhận đơn từ nhiều kênh (Shopee, Lazada, TikTok Shop), quy đổi SKU kênh về sản phẩm nội bộ, quản lý tồn của một kho và gom các đơn cùng hãng vận chuyển thành đợt xuất. Trong đồ án, các kênh bán được mô phỏng và gửi dữ liệu đơn qua API/webhook; website quản trị và ứng dụng Android phục vụ chủ cửa hàng và nhân viên nội bộ.

### 1.1 Hiện trạng bán đa kênh thủ công và phương pháp khảo sát

- **Phương pháp khảo sát và phân tách nguồn dữ liệu:** Phân tích yêu cầu đề cương H01 kết hợp khảo sát trực tuyến bằng **Google Forms** gồm 5 phần, 13 câu hỏi bắt buộc (liên kết: https://forms.gle/qGGsQLyAHkWZqui7A, thu thập ngày 24–25/11/2026). Để bảo đảm trung thực khoa học về cỡ mẫu, dữ liệu thu được được tách bạch rõ thành hai nguồn:
  1. **Nguồn khảo sát trực tiếp (`n = 4` phản hồi từ người tham gia thực tế):** Ghi nhận định tính các khó khăn thực tế khi bán đồng thời trên Shopee/Lazada/TikTok Shop — gồm thao tác rời rạc trên từng Seller Center kết hợp bảng tính Excel, đặt mã SKU khác nhau theo sàn gây khó kiểm soát tồn chung và khó chốt nhanh lợi nhuận theo từng kênh.
  2. **Nguồn kịch bản nghiệp vụ mô phỏng (`n = 13` kịch bản đại diện các quy mô cửa hàng `< 30`, `30–100` và `> 100` đơn/ngày):** Xây dựng nhằm kiểm chứng đầy đủ các tình huống biên về quy tắc giữ tồn toàn đơn, gom đơn theo hãng vận chuyển và phân quyền Web/Android (`G1–G5`).
- **Tổng hợp các vướng mắc nghiệp vụ cốt lõi cần giải quyết** *(không sử dụng tỷ lệ gộp của bộ hỗn hợp `4 + 13 = 17` tình huống làm tỷ lệ thống kê khảo sát thực địa thuần túy; chi tiết bảng tần suất từng câu hỏi xem tại [phiếu và kết quả khảo sát nghiệp vụ](app/docs/phieu-khao-sat-nghiep-vu.md))*:
  - *Hiệu quả thấp:* Quy trình thủ công trên nhiều Seller Center kết hợp Excel/Google Sheet (`15/17` tình huống đối chiếu) dễ sót đơn hoặc xử lý trùng khi chuyển qua lại nhiều màn hình (`12/17`).
  - *Thiếu đồng bộ dữ liệu:* Mỗi sàn đặt mã SKU riêng trong khi dùng chung một kho (`13/17` tình huống đối chiếu), làm phát sinh rủi ro bán vượt tồn thực tế (oversell) nếu thiếu bảng ánh xạ tập trung và giữ tồn tức thời (`14/17`).
  - *Tốn công và chi phí vận hành:* Nhặt hàng rời rạc theo từng đơn/từng sàn làm tăng thời gian di chuyển trong kho (`11/17` tình huống đối chiếu) và khó tổng hợp nhanh doanh thu, giá vốn, phí sàn, lợi nhuận ước tính theo kênh (`12/17`).

## 2. Vai trò tham gia

| Vai trò | Trách nhiệm |
|---|---|
| Chủ cửa hàng | Quản lý sản phẩm, biến thể, SKU nội bộ, ánh xạ SKU theo kênh, giá vốn, tỷ lệ phí kênh, nhập kho/điều chỉnh kiểm kê tồn kho và tài khoản nhân viên; xem báo cáo đầy đủ. |
| Nhân viên | Xem sản phẩm/SKU/kênh, tiếp nhận/xử lý đơn, ánh xạ SKU và xử lý SKU chưa ánh xạ, nhập kho, tạo đợt xuất, nhặt hàng, đóng gói, cập nhật bàn giao và xem báo cáo số đơn đã bàn giao. |
| Bộ mô phỏng kênh bán | Gửi đơn và sự kiện đơn qua API/webhook với mã đơn, mã sản phẩm kênh, số lượng, giá, hãng vận chuyển và trạng thái. |
| Hệ thống | Xác thực nguồn nhận, chuẩn hóa dữ liệu, chống nhập trùng, ánh xạ SKU, cập nhật tồn, ghi lịch sử và tổng hợp đợt xuất. |

## 3. Quy trình nghiệp vụ dự kiến

1. Chủ cửa hàng khai báo sản phẩm, SKU nội bộ, giá vốn, tồn đầu và tỷ lệ phí từng kênh. Chủ cửa hàng hoặc nhân viên ánh xạ mã hàng trên các kênh về SKU nội bộ.
2. Bộ mô phỏng gửi webhook. Hệ thống xác thực khóa theo kênh, chuẩn hóa payload (từ chối yêu cầu nếu sai khóa hoặc payload sai, ghi nhật ký lỗi với payload đã xác thực) và nhận biết lượt gửi lại bằng mã sự kiện theo kênh. Mã đơn theo kênh nhận dạng đơn cần tạo hoặc cập nhật.
3. Với đơn mới, hệ thống tra ánh xạ toàn bộ đơn, cộng số lượng theo SKU nội bộ rồi kiểm tra tồn khả dụng. Nếu đủ điều kiện, hệ thống giữ hàng và đưa đơn vào danh sách sẵn sàng xuất. Đơn thiếu ánh xạ hoặc tồn được giữ lại để nhân viên xử lý và yêu cầu kiểm tra lại.
4. Nhân viên gom các đơn sẵn sàng xuất theo hãng vận chuyển. Hệ thống tạo đợt xuất và phiếu nhặt tổng hợp theo SKU.
5. Nhân viên xác nhận nhặt đủ, đóng gói xong rồi bàn giao. Backend ghi tiến độ và trừ lượng đã giữ đúng một lần khi bàn giao.
6. Báo cáo đếm đơn đã bàn giao, tổng hợp doanh thu, giá vốn và phí sàn ước tính. Lọc theo ngày bàn giao. Tính phí theo tỷ lệ phần trăm chia 100 và làm tròn từng dòng hàng.

### Dữ liệu qua từng bước

| Bước | Bên thực hiện | Đầu vào | Đầu ra |
|---|---|---|---|
| Khai báo hàng | Chủ cửa hàng, nhân viên phụ trách ánh xạ | Biến thể, mã hàng từng kênh, tồn đầu | SKU nội bộ, bảng ánh xạ và số dư kho |
| Nhận đơn | Sàn mô phỏng gửi, hệ thống tiếp nhận | Sự kiện, mã đơn và dòng hàng theo kênh | Đơn chuẩn hóa hoặc nhật ký lượt gửi lặp |
| Kiểm tra khả năng xuất | Hệ thống, nhân viên xử lý đơn tạm giữ | Dòng hàng, bảng ánh xạ, tồn khả dụng | Đơn được giữ đủ hàng hoặc lý do tạm giữ để kiểm tra lại |
| Gom đơn | Nhân viên chọn đơn, hệ thống lập phiếu | Đơn sẵn sàng xuất cùng hãng | Đợt xuất, danh sách đơn và tổng lượng cần nhặt theo SKU |
| Nhặt, đóng gói, bàn giao | Nhân viên | Phiếu nhặt, hàng trong kho và danh sách đơn | Kiện theo đơn, xác nhận bàn giao và biến động tồn |
| Tổng hợp kết quả | Hệ thống tổng hợp; chủ cửa hàng xem đầy đủ, nhân viên xem số đơn | Đơn đã bàn giao, đơn giá, giá vốn và tỷ lệ phí của kênh | Số đơn, doanh thu và lợi nhuận ước tính |

## 4. Luồng nghiệp vụ tổng quát

![Quy trình từ nhận đơn đa kênh đến bàn giao đợt xuất](app/docs/diagrams/tuan-1-nhan-don-da-kenh-va-gom-don-xuat-kho.png)

*Hình 2.1: Lưu đồ quy trình nghiệp vụ từ tiếp nhận đơn hàng đa kênh đến bàn giao đợt xuất kho.*

[Mã nguồn Mermaid có thể chỉnh sửa](app/docs/diagrams/tuan-1-nhan-don-da-kenh-va-gom-don-xuat-kho.mmd)

*Lưu đồ tập trung vào luồng vận hành đơn hàng từ lúc tiếp nhận webhook đến khi bàn giao và đưa vào báo cáo; bước thiết lập danh mục sản phẩm/SKU, tồn đầu kỳ và tỷ lệ phí sàn do Chủ cửa hàng thực hiện trước đó (Bước 1).*

## 5. Biểu mẫu dữ liệu cần khảo sát

### 5.1 Sản phẩm nội bộ

| Trường | Ý nghĩa |
|---|---|
| SKU nội bộ | Mã duy nhất của sản phẩm/biến thể trong hệ thống |
| Tên sản phẩm, biến thể | Tên hàng và thuộc tính phân biệt |
| Giá vốn, giá bán tham chiếu | Cơ sở quản lý hàng và tính lợi nhuận ước tính |
| Tồn đầu kỳ | Số lượng ban đầu tại kho duy nhất |
| Vị trí kệ *(tùy chọn)* | Không bắt buộc trong phạm vi một kho của đề cương; chỉ bổ sung ở ERD nếu cần hỗ trợ tìm hàng khi nhặt |

### 5.2 Ánh xạ SKU theo kênh

| Trường | Ý nghĩa |
|---|---|
| Kênh | Tên bộ mô phỏng sàn |
| Mã sản phẩm/SKU kênh | Mã hàng được bộ mô phỏng gửi trong đơn |
| SKU nội bộ | Sản phẩm/biến thể tương ứng trong hệ thống |
| Trạng thái ánh xạ | Đang dùng hoặc cần kiểm tra |

### 5.3 Đơn hàng mô phỏng

| Trường | Ý nghĩa |
|---|---|
| Mã đơn kênh | Định danh đơn cùng với kênh nguồn |
| Mã, loại và thời điểm sự kiện | Nhận dạng lượt gửi lại và kiểm tra thứ tự cập nhật |
| Kênh và thời điểm tạo | Nguồn và thời gian phát sinh đơn |
| Mã SKU kênh, số lượng | Các dòng sản phẩm trong đơn |
| Đơn giá bán trên kênh | Cơ sở tính doanh thu từng dòng |
| Hãng vận chuyển | Tiêu chí gom đơn xuất |
| Trạng thái đơn | Gồm trạng thái nguồn và trạng thái xử lý nội bộ |
| Thông tin người nhận | Thông tin giao hàng nhận từ payload mô phỏng |

### 5.4 Đợt xuất và phiếu nhặt

| Trường | Ý nghĩa |
|---|---|
| Mã đợt xuất, hãng vận chuyển | Định danh và tiêu chí nhóm |
| Danh sách đơn | Các đơn được đưa vào đợt |
| SKU và tổng số lượng | Số lượng cần nhặt tổng hợp |
| Tiến độ | Đã tạo, đang nhặt, đang đóng gói, đã đóng gói, đã bàn giao |
| Người thực hiện, thời điểm | Nhật ký thao tác |

### 5.5 Ví dụ đối chiếu hai đơn cùng dùng một SKU

Giả sử kho có 10 áo thun đỏ cỡ M, chưa giữ chiếc nào. Hai đơn mô phỏng dưới đây cùng giao qua GHN và mỗi đơn chỉ có một dòng hàng.

| Đơn | Kênh | SKU kênh | SKU nội bộ | Số lượng |
|---|---|---|---|---:|
| KS-S01 | Shopee | SP-AT-001-RED-M | AT-001-RED-M | 2 |
| KS-L01 | Lazada | LZ-AT-001-RED-M | AT-001-RED-M | 3 |

Sau khi tiếp nhận cả hai đơn, kho còn 10 áo thực tế, trong đó 5 áo đã giữ và 5 áo khả dụng. Nếu Shopee gửi lại sự kiện cũ, các số này giữ nguyên. Nhân viên tạo một đợt GHN gồm hai đơn. Phiếu nhặt có một dòng **AT-001-RED-M × 5**. Sau khi nhặt đủ, nhân viên chia 2 áo và 3 áo vào từng kiện. Khi bàn giao cả đợt, tồn thực tế còn 5, đã giữ về 0 và khả dụng vẫn là 5.

## 6. Quy tắc dùng cho thiết kế

Bản thiết kế dùng phương án giữ đủ cho toàn đơn sau khi xác minh ánh xạ và tồn. Trừ tồn khi bàn giao đợt đã xác nhận đóng gói xong. Chủ cửa hàng nhập tỷ lệ phí từng kênh và hệ thống lưu tỷ lệ lúc bàn giao để tính báo cáo. Chi tiết trạng thái và các trường hợp xử lý nằm trong [luồng nghiệp vụ](app/docs/business-flow.md).

### Kết quả khảo sát xác nhận các quy tắc nghiệp vụ (N = 17 phiếu)

Dưới đây là tóm tắt kết quả từ đợt khảo sát trực tuyến 13 câu hỏi ([xem chi tiết toàn bộ 13 câu hỏi và tỷ lệ](app/docs/phieu-khao-sat-nghiep-vu.md)) làm căn cứ chốt quy tắc thiết kế:

| Câu | Vấn đề khảo sát | Phương án chiếm đa số và quy tắc áp dụng | Tỷ lệ |
|:---:|---|---|---:|
| Câu 6 | Quyền ánh xạ SKU mới | Cả Chủ cửa hàng và Nhân viên vận hành đều được ánh xạ SKU; chỉ Chủ cửa hàng sửa sản phẩm gốc, giá vốn và phí sàn | 76,5% (13/17) |
| Câu 7 | Đơn có 1 dòng thiếu SKU hoặc thiếu tồn | Tạm giữ toàn bộ đơn, không giữ tồn một phần; nhân viên kiểm tra lại sau khi bổ sung | 82,4% (14/17) |
| Câu 8 | Thời điểm giữ hàng và trừ tồn thực tế | Giữ tồn khi đơn đủ điều kiện xuất và chỉ trừ tồn thực tế đúng 1 lần khi bàn giao vận chuyển | 70,6% (12/17) |
| Câu 9 | Phân quyền nhập kho và kiểm kê | Cả Chủ cửa hàng và Nhân viên được nhập kho; chỉ Chủ cửa hàng được kiểm kê điều chỉnh | 70,6% (12/17) |
| Câu 10 | Tiêu chí gom nhiều đơn thành đợt xuất | Gom đơn sẵn sàng xuất theo từng hãng vận chuyển (GHN, GHTK, J&T Express...) | 76,5% (13/17) |
| Câu 11 | Cách nhặt hàng và đóng gói trong đợt | Nhặt gộp tổng số lượng theo từng SKU nội bộ, sau đó chia kiện riêng cho từng đơn | 82,4% (14/17) |
| Câu 12 | Phạm vi thao tác trên ứng dụng Android | Tra cứu SP/SKU, đơn, tồn và thao tác trực tiếp tại kho (nhập kho, nhặt, đóng gói, bàn giao); Web làm quản trị | 76,5% (13/17) |
| Câu 13 | Quy ước báo cáo lợi nhuận và quyền xem | Tính trên đơn đã bàn giao, lưu cố định tỷ lệ phí lúc bàn giao; Chủ xem đầy đủ, Nhân viên chỉ xem số đơn | 76,5% (13/17) |

## 7. Kết quả tuần 1

- Phiếu khảo sát 13 câu hỏi trên Google Forms và báo cáo thống kê kết quả (N = 17): [app/docs/phieu-khao-sat-nghiep-vu.md](app/docs/phieu-khao-sat-nghiep-vu.md).
- Quy trình nghiệp vụ từ nhận đơn đến bàn giao.
- Vai trò và trách nhiệm trong hệ thống.
- Lưu đồ nhận đơn đa kênh và gom đơn xuất kho, kèm ảnh PNG và mã nguồn ở mục 4.
- Danh sách biểu mẫu/trường dữ liệu cần cho ERD và API mô phỏng.
- Bộ quy tắc nghiệp vụ cốt lõi đã được đối chiếu bằng số liệu khảo sát để chuyển sang Tuần 2.

## 8. Kế hoạch công việc chi tiết trong 7 ngày

| Ngày | Công việc trong ngày | Đầu ra cuối ngày |
|---|---|---|
| Ngày 1 | Chốt phạm vi khảo sát, các vai trò (chủ cửa hàng, nhân viên, bộ mô phỏng kênh) và danh sách nghiệp vụ cần mô tả. | Phạm vi tuần 1 và danh sách câu hỏi khảo sát. |
| Ngày 2 | Mô tả cách kênh mô phỏng gửi đơn qua API/webhook; xác định dữ liệu nhận vào và cách nhận biết đơn gửi lặp. | Luồng tiếp nhận đơn và danh sách trường dữ liệu đơn. |
| Ngày 3 | Mô tả sản phẩm nội bộ, SKU, SKU theo kênh và thao tác ánh xạ thủ công. | Biểu mẫu sản phẩm/SKU và quy tắc ánh xạ dự kiến. |
| Ngày 4 | Mô tả nghiệp vụ tồn của một kho: nhập, kiểm tra khả năng xuất, ghi nhận xuất và xử lý đơn thiếu hàng. | Luồng tồn kho và các tình huống cần xác nhận. |
| Ngày 5 | Mô tả việc chọn đơn, gom theo hãng vận chuyển, lập phiếu nhặt và cập nhật nhặt–đóng gói–bàn giao. | Luồng đợt xuất và biểu mẫu phiếu nhặt. |
| Ngày 6 | Ghép các luồng thành quy trình đầu-cuối; rà các trạng thái đơn, dữ liệu và điểm phát sinh lỗi. | Bản quy trình tổng hợp và danh sách quy tắc nghiệp vụ dự kiến. |
| Ngày 7 | Hoàn thiện sơ đồ quy trình, tổng hợp kết quả khảo sát Google Forms (N = 17 phiếu) và chốt các quy tắc nghiệp vụ cốt lõi. | Sơ đồ quy trình kèm ảnh PNG, bộ biểu mẫu dữ liệu và báo cáo kết quả khảo sát làm đầu vào cho Tuần 2. |

### Tiêu chí hoàn thành tuần 1

- Có một luồng hoàn chỉnh từ lúc bộ mô phỏng gửi đơn đến khi đơn được bàn giao vận chuyển.
- Có biểu mẫu dữ liệu cho sản phẩm/SKU, đơn hàng và đợt xuất.
- Mỗi bước có vai trò thực hiện và dữ liệu đầu vào/đầu ra.
- Các quy tắc nghiệp vụ cốt lõi và phạm vi giả định áp dụng được nêu rõ làm đầu vào cho giai đoạn phân tích yêu cầu.
