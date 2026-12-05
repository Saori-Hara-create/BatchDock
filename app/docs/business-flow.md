# Lưu đồ nghiệp vụ — Hệ thống quản lý đơn hàng đa kênh và gom đơn xuất kho

## 1. Các vai trò (Actors)

| Vai trò | Mô tả | Quyền chính |
|---|---|---|
| **Chủ cửa hàng** (Owner) | Quản lý toàn bộ hệ thống, cấu hình, xem báo cáo | Toàn quyền: CRUD sản phẩm/SKU, kênh, mapping, đơn, tồn kho, đợt xuất, báo cáo, quản lý nhân viên, cấu hình phí sàn |
| **Nhân viên** (Staff) | Vận hành hàng ngày: xử lý đơn, nhặt-đóng gói-bàn giao | Xem sản phẩm/SKU/kênh, ánh xạ SKU, xem/xử lý đơn, nhập kho và xem lịch sử kho, thao tác đợt xuất, xem báo cáo số đơn đã bàn giao |
| **Bộ mô phỏng kênh** (Simulator) | Hệ thống bên ngoài gửi đơn/sự kiện | Gửi đơn/sự kiện qua webhook có API key riêng của simulator |

## 2. Trạng thái đơn và quy tắc giữ tồn

```mermaid
stateDiagram-v2
    [*] --> pending : Tạo đơn từ payload hợp lệ
    pending --> on_hold : Còn SKU chưa ánh xạ hoặc thiếu tồn
    pending --> confirmed : Đủ ánh xạ và giữ đủ hàng
    on_hold --> confirmed : Kiểm tra lại và giữ đủ hàng
    confirmed --> ready_to_ship : Hoàn tất trong cùng giao dịch
    ready_to_ship --> in_batch : Thêm vào đợt xuất
    in_batch --> picking : Bắt đầu nhặt
    picking --> packed : Xác nhận đóng gói xong
    packed --> handed_over : Bàn giao toàn đợt
    handed_over --> [*]
```

- Payload sai được ghi lỗi ở nhật ký webhook và trả lỗi cho simulator. Chỉ payload hợp lệ mới tạo đơn.
- Khi nhận đơn mới, tra ánh xạ của toàn bộ dòng hàng và cộng số lượng theo `variant_id`. Ví dụ hai dòng cùng SKU cần 3 và 4 sản phẩm thì phải kiểm tra đủ 7.
- Trong một giao dịch MySQL, khóa đơn và các dòng tồn liên quan, kiểm tra lượng khả dụng của từng SKU rồi giữ toàn bộ hoặc đưa đơn vào `on_hold` với lý do `unmapped_sku` hoặc `insufficient_stock`. Đơn `on_hold` chưa giữ tồn. Khi giữ đủ, ghi nhận `confirmed` và chuyển ngay sang `ready_to_ship` trong cùng giao dịch.
- Sau khi sửa ánh xạ hoặc nhập hàng, nhân viên yêu cầu kiểm tra lại đơn `on_hold`. Lặp lại thao tác giữ hàng trên đơn đã `ready_to_ship` trả trạng thái hiện tại và giữ nguyên số lượng.
- Khi bàn giao, giảm `on_hand` và `reserved` cùng số lượng đã giữ. Lượng khả dụng luôn bằng `on_hand - reserved`. Hệ thống chỉ trừ hàng một lần cho mỗi đơn.

## 3. Trạng thái đợt xuất

| Chuyển trạng thái đợt | Thao tác và điều kiện | Trạng thái đơn trong đợt |
|---|---|---|
| Tạo → `created` | Chọn các đơn `ready_to_ship` cùng hãng vận chuyển và chưa thuộc đợt nào. Tạo đợt và tổng hợp phiếu nhặt trong một giao dịch. | `in_batch` |
| `created` → `picking` | Nhân viên bắt đầu nhặt và cập nhật số lượng đã nhặt cho từng SKU. | `picking` |
| `picking` → `packing` | Tất cả dòng trên phiếu nhặt đã đủ số lượng. | `picking` |
| `packing` → `packed` | Nhân viên xác nhận cả đợt đã đóng gói xong. | `packed` |
| `packed` → `handed_over` | Nhân viên xác nhận bàn giao. Cập nhật đợt, tất cả đơn, thời điểm bàn giao và tồn kho trong cùng giao dịch. | `handed_over` |

Lưu tài khoản và thời điểm ở mỗi lần chuyển trạng thái. Yêu cầu lặp đến trạng thái hiện tại trả kết quả hiện tại. Yêu cầu nhảy bước bị từ chối.

## 4. Luồng nhận đơn và cập nhật từ simulator

```mermaid
flowchart TD
    A["Shopee, Lazada hoặc TikTok Shop gửi webhook"] --> B{"Xác thực X-Webhook-Key<br/>và chuẩn hóa payload hợp lệ?"}
    B -->|"Sai khóa (401) / Lỗi dữ liệu (400)"| B_ERR["Từ chối (401/400); ghi webhook_logs nếu đã xác thực khóa"]
    B -->|"Hợp lệ"| C{"Sự kiện đã xử lý theo kênh và event_id?"}
    C -->|Có| D["Ghi log duplicate_event (200)"]
    C -->|Chưa| E{"Loại sự kiện"}
    E -->|Cập nhật trạng thái| F{"Tìm đơn & so sánh channel_status_at"}
    F -->|"Chưa có đơn"| F409["Trả 409 ORDER_NOT_FOUND (không lưu event_id)"]
    F -->|"Cũ hơn / bằng"| F_STALE["Bỏ qua (200 ignored_stale), ghi log & event_id"]
    F -->|"Mới hơn"| F_OK["Cập nhật channel_status (200 updated), giữ nguyên status kho & tồn"]
    E -->|Tạo đơn| G{"Đơn đã tồn tại theo kênh và mã đơn?"}
    G -->|Có| H["Giữ đơn hiện có, ghi log duplicate_order & event_id (200)"]
    G -->|Chưa| P["Tạo đơn"]
    P --> I["Kiểm tra toàn bộ ánh xạ SKU và tồn khả dụng"]
    I -->|Thiếu ánh xạ hoặc tồn| J["Đưa đơn vào on_hold"]
    I -->|Đủ cả hai| K["Giữ tồn và chuyển ready_to_ship"]
    J -->|"Nhân viên yêu cầu kiểm tra lại"| I
    K --> L["Gom theo hãng vận chuyển và tạo phiếu nhặt"]
    L --> M["Nhặt đủ, xác nhận đóng gói xong và bàn giao"]
    M --> N["Ghi giảm tồn và đưa đơn vào báo cáo"]
```

Quy tắc phản hồi theo [hợp đồng API](api-contract.md#7-webhook--simulator) và kiến trúc tuần tự chi tiết tại [thiết kế kiến trúc](architecture.md#4-sơ-đồ-tuần-tự-3-tầng-cho-các-luồng-nghiệp-vụ-trọng-tâm). Khi tìm đơn để cập nhật, simulator gửi lại nếu sự kiện đến trước khi đơn được tạo (`409 ORDER_NOT_FOUND`). Trạng thái nguồn nằm ở `channel_status`. Luồng xử lý kho dùng trường `status` riêng.

## 5. Ánh xạ SKU

Mỗi SKU nội bộ có thể gắn nhiều mã kênh. Tra ánh xạ đang hoạt động bằng cặp `(channel_id, channel_sku_code)`. Nếu chưa có, lưu mã nguồn ở dòng đơn và hiển thị trong danh sách cần ánh xạ. Khi ánh xạ được tạo, cập nhật các dòng chưa gắn SKU tương ứng của đơn đang tạm giữ. Nhân viên chọn kiểm tra lại đơn để hệ thống kiểm tra đủ mọi SKU và tồn của toàn đơn trước khi giữ hàng.

## 6. Luồng chi tiết: Gom đơn theo hãng vận chuyển

```mermaid
flowchart TD
    A["Lọc đơn ready_to_ship"] --> B["Nhóm theo\nshipping_carrier"]
    B --> C["Chọn đơn gom\n(thủ công hoặc tất cả)"]
    C --> D["Tạo batch\nGhi: carrier, người tạo, thời gian"]
    D --> E["Tổng hợp phiếu nhặt\nSKU + tổng số lượng từ tất cả đơn"]
    E --> F["In/hiển thị phiếu nhặt"]
    F --> G["Nhặt đủ → đóng gói → xác nhận đã đóng gói → bàn giao"]
```

**Quy tắc gom đơn:**
- Gom cố định theo hãng vận chuyển (carrier).
- Một đơn chỉ thuộc một đợt xuất tại một thời điểm.
- Đơn chỉ được gom khi `status = ready_to_ship`.
- Phiếu nhặt tổng hợp: gộp cùng SKU từ các đơn trong batch, hiển thị SKU + tổng quantity.

## 7. Quy tắc báo cáo lợi nhuận ước tính

- Số đơn, doanh thu, giá vốn và lợi nhuận ước tính chỉ tính đơn `handed_over`. Lọc theo ngày bàn giao trong múi giờ Việt Nam.
- Doanh thu dòng hàng = `unit_price × quantity`. Giá vốn dòng hàng = giá vốn lưu trên dòng hàng × số lượng.
- Phí ước tính dòng hàng = `round(doanh thu dòng × fee_rate_snapshot / 100)`. Tỷ lệ phần trăm lấy từ cấu hình kênh tại thời điểm bàn giao. Làm tròn tới đồng gần nhất, với phần lẻ đúng 0,5 đồng làm tròn lên.
- Lợi nhuận ước tính = tổng doanh thu − tổng giá vốn − tổng phí ước tính. Báo cáo theo sản phẩm cộng từ các dòng tương ứng và đếm mỗi đơn một lần trong từng nhóm sản phẩm.

## 8. Biến động tồn

| Thao tác | Tồn thực tế `on_hand` | Đã giữ `reserved` |
|---|---:|---:|
| Nhập kho | Tăng theo số lượng nhập | Giữ nguyên |
| Điều chỉnh kiểm kê | Đặt theo số đếm, tối thiểu bằng lượng đã giữ | Giữ nguyên |
| Giữ hàng cho đơn đủ điều kiện | Giữ nguyên | Tăng theo số lượng đặt |
| Bàn giao đợt đã đóng gói | Giảm theo số lượng bàn giao | Giảm theo số lượng đã giữ |

Mỗi biến động lưu lý do, số lượng, thời điểm, người hoặc hệ thống thao tác và đơn liên quan khi có. Thay đổi trạng thái và số dư thuộc cùng một giao dịch MySQL.
