# API Contract — Hệ thống quản lý đơn hàng đa kênh và gom đơn xuất kho

Base URL khi chạy local: `http://localhost:3000`. Các đường dẫn bên dưới đã có tiền tố `/api`.

Các API nội bộ dùng JWT Bearer Token. Login và health dùng công khai. Webhook của simulator dùng API key qua header `X-Webhook-Key`.

## Quy ước chung

- Content-Type: `application/json`
- Phân trang: `?page=1&limit=20`
- Lọc: query parameters
- Response wrapper:

```json
{
  "success": true,
  "message": "...",
  "data": [],
  "pagination": { "page": 1, "limit": 20, "total": 100, "totalPages": 5 }
}
```

- Error response:

```json
{
  "success": false,
  "message": "Error description",
  "error_code": "ERROR_CODE"
}
```

### Bảng mã lỗi chuẩn (HTTP Status & `error_code`)

| HTTP Status | `error_code` | Ý nghĩa & tình huống áp dụng |
|---:|---|---|
| `400` | `VALIDATION_ERROR` | Thiếu trường bắt buộc, sai định dạng ngày/số, giá trị âm, `fee_rate` ngoài `[0..100]`, số lượng `<= 0` hoặc payload webhook sai cấu trúc. |
| `401` | `AUTH_INVALID_CREDENTIALS` | Sai tên đăng nhập hoặc mật khẩu tại `POST /api/auth/login`. |
| `401` | `AUTH_ACCOUNT_DISABLED` | Tài khoản đã bị vô hiệu hóa (`is_active = false`). |
| `401` | `AUTH_TOKEN_REQUIRED` | Thiếu header `Authorization: Bearer <token>` trên API nội bộ. |
| `401` | `AUTH_TOKEN_INVALID` | JWT sai chữ ký hoặc đã hết hạn. |
| `401` | `WEBHOOK_KEY_INVALID` | Thiếu hoặc sai header `X-Webhook-Key` của kênh mô phỏng. |
| `403` | `FORBIDDEN_ROLE` | Vai trò `staff` gọi endpoint chỉ dành cho `owner`. |
| `403` | `CHANNEL_INACTIVE` | Kênh bán đang bị tạm tắt (`is_active = 0`), từ chối tiếp nhận webhook mới (và ghi nhật ký `error`). |
| `404` | `NOT_FOUND` | Không tìm thấy bản ghi theo ID hoặc kênh `:channel` không thuộc `shopee` / `lazada` / `tiktok`. |
| `409` | `DUPLICATE_USERNAME` | Trùng `username` khi tạo/sửa tài khoản nhân viên. |
| `409` | `DUPLICATE_EMAIL` | Trùng `email` khi tạo/sửa tài khoản nhân viên. |
| `409` | `DUPLICATE_SKU` | Trùng mã `sku` nội bộ khi tạo/sửa biến thể sản phẩm. |
| `409` | `DUPLICATE_CHANNEL_CODE` | Trùng mã `code` khi tạo kênh bán mới. |
| `409` | `DUPLICATE_SKU_MAPPING` | Trùng cặp `(channel_id, channel_sku_code)` đang hoạt động (`is_active = true`). |
| `409` | `UNMAPPED_ALREADY_RESOLVED` | Bản ghi `unmapped_skus` không còn ở trạng thái `pending`. |
| `409` | `ORDER_NOT_FOUND` | Sự kiện `ORDER_STATUS_CHANGE` đến trước khi đơn tồn tại (bộ mô phỏng gửi lại sau). |
| `409` | `INVALID_ORDER_STATE` | Gọi `PUT /api/orders/:id/status` khi đơn đã ở `in_batch` trở đi. |
| `409` | `INVENTORY_BELOW_RESERVED` | Kiểm kê `new_on_hand < reserved`. |
| `409` | `BATCH_ORDER_INELIGIBLE` | Danh sách gom đợt chứa đơn không ở `ready_to_ship`, khác hãng vận chuyển hoặc đã có `batch_id`. |
| `409` | `BATCH_INVALID_TRANSITION` | Chuyển trạng thái đợt sai thứ tự tuần tự hoặc bàn giao khi chưa `packed` (hoặc cập nhật phiếu nhặt khi đợt không ở `picking`). |
| `409` | `BATCH_PICK_INCOMPLETE` | Yêu cầu chuyển `picking → packing` khi còn dòng có `picked_quantity < total_quantity`. |
| `500` | `INTERNAL_ERROR` | Lỗi máy chủ nội bộ (không tiết lộ stack trace hoặc câu lệnh SQL). |

---

## 1. Xác thực (Auth)

### POST /api/auth/login
Đăng nhập, trả JWT token.

**Request:**
```json
{ "username": "owner1", "password": "password123" }
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOi...",
    "user": { "id": 1, "username": "owner1", "role": "owner", "full_name": "Nguyễn Admin" }
  }
}
```

**Quyền:** Public

### GET /api/auth/me
Lấy thông tin user hiện tại từ token.

**Response:** `{ "success": true, "data": { "id": 1, "username": "owner1", "role": "owner", "full_name": "Nguyễn Admin" } }`

**Quyền:** Owner, Staff

---

## 2. Người dùng (Users)

### GET /api/users
Danh sách tài khoản. **Quyền:** Owner

### POST /api/users
Tạo tài khoản mới. **Quyền:** Owner

**Request:**
```json
{ "username": "staff1", "email": "staff1@example.com", "password": "pass123", "role": "staff", "full_name": "Trần Nhân Viên" }
```

### PUT /api/users/:id
Cập nhật tài khoản. **Quyền:** Owner

### DELETE /api/users/:id
Vô hiệu hóa (soft delete). **Quyền:** Owner

---

## 3. Sản phẩm (Products)

### GET /api/products
Danh sách sản phẩm. Lọc: `?search=&category=&page=&limit=`

**Quyền:** Owner, Staff (xem)

### GET /api/products/:id
Chi tiết sản phẩm kèm biến thể.

**Quyền:** Owner, Staff

### POST /api/products
Tạo sản phẩm mới.

**Request:**
```json
{
  "name": "Áo thun basic",
  "description": "Áo thun cotton 100%",
  "category": "Áo",
  "image_url": "https://example.com/img.jpg"
}
```

**Quyền:** Owner

### PUT /api/products/:id
Cập nhật sản phẩm. **Quyền:** Owner

### DELETE /api/products/:id
Vô hiệu hóa. **Quyền:** Owner

---

## 4. Biến thể (Product Variants)

### GET /api/products/:productId/variants
Danh sách biến thể của sản phẩm. **Quyền:** Owner, Staff

### POST /api/products/:productId/variants
Tạo biến thể.

**Request:**
```json
{
  "sku": "AT-001-RED-M",
  "variant_name": "Đỏ - M",
  "attributes_json": { "color": "Đỏ", "size": "M" },
  "sale_price": 150000,
  "cost_price": 80000
}
```

**Quyền:** Owner

### PUT /api/variants/:id
Cập nhật biến thể. **Quyền:** Owner

### DELETE /api/variants/:id
Vô hiệu hóa. **Quyền:** Owner

---

## 5. Kênh (Channels)

Mỗi bản ghi kênh trả về từ `GET /api/channels`, `POST /api/channels` và `PUT /api/channels/:id` ngoài các cột của bảng `channels` còn kèm 3 trường siêu dữ liệu tích hợp tính toán tại thời điểm phản hồi (chỉ đọc, không lưu trong CSDL và không tiết lộ giá trị khóa bí mật):
- `webhook_endpoint`: đường dẫn nhận webhook chuẩn của kênh (ví dụ `/api/webhook/shopee`).
- `adapter_supported`: `true` nếu backend đã đăng ký adapter chuẩn hóa payload cho mã kênh này (`shopee`, `lazada`, `tiktok`), ngược lại `false`.
- `webhook_key_configured`: `true` nếu biến môi trường `.env` phía máy chủ đã khai báo khóa `X-Webhook-Key` cho kênh, ngược lại `false`.

### GET /api/channels
Danh sách kênh kèm trạng thái tích hợp webhook. **Quyền:** Owner, Staff

### POST /api/channels
Tạo kênh mới (`code` chuẩn hóa chữ thường theo biểu thức `^[a-z0-9][a-z0-9_-]{1,29}$`, `fee_rate` trong `[0..100]`). **Quyền:** Owner

**Request:**
```json
{ "code": "shopee", "name": "Shopee", "fee_rate": 6.5 }
```

### PUT /api/channels/:id
Cập nhật kênh (`name`, `fee_rate`, `is_active`). Khi đặt `is_active = false`, hệ thống tạm chặn tiếp nhận webhook mới của kênh (`403 CHANNEL_INACTIVE`) mà vẫn giữ nguyên dữ liệu đơn hàng cũ. **Quyền:** Owner

---

## 6. Ánh xạ SKU (SKU Channel Mappings)

### GET /api/sku-mappings
Danh sách mapping. Lọc: `?channel_id=&variant_id=&search=`

**Quyền:** Owner, Staff

### POST /api/sku-mappings
Tạo mới (hoặc kích hoạt lại nếu cặp `(channel_id, channel_sku_code)` cũ đang `is_active = false`) ánh xạ SKU. Khi ánh xạ được tạo/kích hoạt, backend tự động cập nhật `variant_id` và lưu snapshot `cost_price` **chỉ cho các dòng đơn chưa gắn biến thể (`variant_id IS NULL`)** thuộc các đơn đang `on_hold` có cùng kênh + mã SKU kênh (không ghi đè `cost_price` của các dòng đã ánh xạ trước đó), đồng thời chuyển các bản ghi `unmapped_skus` đang `pending` tương ứng sang `mapped`.

**Request:**
```json
{ "variant_id": 1, "channel_id": 1, "channel_sku_code": "SP-AT-001-RED-M" }
```

**Quyền:** Owner, Staff

### PUT /api/sku-mappings/:id
Cập nhật mapping. **Quyền:** Owner, Staff

### DELETE /api/sku-mappings/:id
Tắt mapping (is_active = false). **Quyền:** Owner, Staff

### GET /api/unmapped-skus
Danh sách SKU chưa ánh xạ. Lọc: `?channel_id=&status=pending`

**Quyền:** Owner, Staff

### POST /api/unmapped-skus/:id/resolve
Ánh xạ SKU chưa mapped.

**Request:**
```json
{ "variant_id": 5, "action": "map" }
```

Hoặc ẩn mục khỏi danh sách chờ ánh xạ bằng `{ "action": "ignore" }`. Đơn vẫn `on_hold` cho đến khi đủ điều kiện. Khi `action = "map"`, hệ thống tạo/kích hoạt ánh xạ, chuyển toàn bộ bản ghi `pending` cùng `(channel_id, channel_sku_code)` sang `mapped`, đồng thời cập nhật các dòng chưa gắn SKU (`variant_id IS NULL`) thuộc đơn đang `on_hold` và lưu giá vốn. Khi `action = "ignore"`, hệ thống chỉ đổi riêng bản ghi `:id` được chỉ định sang `ignored` (ghi `resolved_at`), không tạo ánh xạ mới và không ảnh hưởng tới các bản ghi của đơn khác. Dùng thao tác kiểm tra lại đơn để đánh giá tồn và giữ hàng.

**Quyền:** Owner, Staff

---

## 7. Webhook / Simulator

### POST /api/webhook/:channel

`:channel` nhận `shopee`, `lazada` hoặc `tiktok`. Header `X-Webhook-Key` phải khớp key cấu hình cho kênh. Thiếu hoặc sai key trả `401`. Các yêu cầu đã xác thực được ghi log theo từng lượt gửi.

Các request có `event_id` và `event_type` ở cấp ngoài cùng. Adapter chuyển mã đơn, trạng thái nguồn và thời điểm sự kiện sang dạng chung theo [payload mẫu](sample-payloads.md).

| Tình huống | Kết quả |
|---|---|
| `ORDER_CREATED` với mã đơn mới | `201`, tạo đơn, trả `result: created` và trạng thái nội bộ `ready_to_ship` hoặc `on_hold`. |
| Lặp `(channel_id, event_id)` đã xử lý | `200`, trả `result: duplicate_event`, ghi log lượt gửi lại. |
| Event tạo mới nhưng `(channel_id, channel_order_id)` đã tồn tại | `200`, trả `result: duplicate_order`, giữ nguyên đơn; ghi `(channel_id, event_id)` vào `webhook_events` cùng `webhook_logs` trong cùng giao dịch để nếu gửi lại chính `event_id` này lần sau sẽ trả `duplicate_event`. |
| `ORDER_STATUS_CHANGE` có đơn và mới hơn `channel_status_at` | `200`, trả `result: updated`, cập nhật `channel_status` và `channel_status_at`. |
| `ORDER_STATUS_CHANGE` có thời điểm cũ hơn hoặc bằng `channel_status_at` | `200`, trả `result: ignored_stale`, giữ trạng thái nguồn hiện tại. |
| `ORDER_STATUS_CHANGE` đến trước khi có đơn | `409 ORDER_NOT_FOUND` (không ghi `webhook_events`). Simulator có thể gửi lại sau khi đơn đã được tạo. |
| Payload sai hoặc loại event không hỗ trợ | `400 VALIDATION_ERROR`, ghi log lỗi (không ghi `webhook_events`). |
| Kênh bán đang bị tạm tắt (`is_active = 0`) | `403 CHANNEL_INACTIVE`, ghi log lỗi `error` (không ghi `webhook_events` và không tạo/cập nhật đơn). |

Các lượt xử lý trả `200`/`201` (gồm `created`, `updated`, `duplicate_order`, `ignored_stale`) đều ghi nhận `(channel_id, event_id)` vào `webhook_events` trong cùng giao dịch (chuỗi thử `tạo đơn A → gửi event B trùng mã đơn → gửi lại chính event B` trả lần lượt `created`, `duplicate_order`, `duplicate_event` và chỉ giữ tồn một lần). Các lượt trả lỗi `400` và `409` không lưu `webhook_events` để bộ mô phỏng có thể gửi lại sau khi khắc phục. Trùng sự kiện, trùng đơn, lỗi và sự kiện cũ đều có log riêng trong `webhook_logs`. Sự kiện cập nhật nguồn giữ nguyên trạng thái nội bộ và tồn kho. Ví dụ response tạo đơn, cập nhật và gửi lặp nằm trong [payload mẫu](sample-payloads.md).

### GET /api/webhook-logs
Nhật ký webhook. Lọc: `?channel_id=&result=&from=&to=&page=&limit=` (`result` nhận các giá trị `created`, `updated`, `duplicate_event`, `duplicate_order`, `ignored_stale`, `order_not_found`, `error`).

**Quyền:** Owner

---

## 8. Đơn hàng (Orders)

### GET /api/orders
Danh sách đơn. Lọc: `?channel_id=&status=&shipping_carrier=&search=&from=&to=&page=&limit=`

`search`: tìm theo channel_order_id, buyer_name.

**Quyền:** Owner, Staff

### GET /api/orders/:id
Chi tiết đơn kèm dòng hàng và lịch sử. Trả riêng `status` và `channel_status`, cùng `hold_reason` khi đơn tạm giữ.

**Response mẫu (`200`):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "channel_id": 1,
    "channel_code": "shopee",
    "channel_order_id": "SH20261122001",
    "status": "ready_to_ship",
    "channel_status": "READY_TO_SHIP",
    "channel_status_at": "2026-11-22T03:00:00.000Z",
    "hold_reason": null,
    "shipping_carrier": "GHN",
    "buyer_name": "Nguyễn Văn A",
    "buyer_phone": "0901234567",
    "buyer_address": "123 Lê Lợi, Q.1, TP.HCM",
    "total_amount": 650000,
    "batch_id": null,
    "handed_over_at": null,
    "fee_rate_snapshot": null,
    "items": [
      { "id": 1, "variant_id": 1, "sku": "AT-001-RED-M", "channel_sku_code": "SP-AT-001-RED-M", "item_name": "Áo thun basic", "quantity": 2, "unit_price": 150000, "cost_price": 80000 }
    ]
  }
}
```

**Quyền:** Owner, Staff | **Mã lỗi chính:** `401`, `404 NOT_FOUND`

### PUT /api/orders/:id/status
Kiểm tra lại đơn `pending` hoặc `on_hold` sau khi ánh xạ hoặc nhập hàng. `status: confirmed` yêu cầu backend chạy lại bước kiểm tra và giữ tồn. Phản hồi trả trạng thái thực tế `ready_to_ship` hoặc `on_hold` kèm lý do. Gọi lại với đơn `ready_to_ship` trả trạng thái hiện tại và giữ nguyên số tồn. Các bước từ vào đợt đến bàn giao do API đợt xuất xử lý.

**Request:**
```json
{ "status": "confirmed", "note": "Đã kiểm tra SKU" }
```

**Quyền:** Owner, Staff

### GET /api/orders/:id/logs
Lịch sử thay đổi trạng thái.

**Quyền:** Owner, Staff

---

## 9. Tồn kho (Inventory)

### GET /api/inventory
Danh sách tồn kho. Lọc: `?search=&low_stock=true&page=&limit=`

**Quyền:** Owner, Staff

### GET /api/inventory/:variantId
Chi tiết tồn 1 SKU.

**Quyền:** Owner, Staff

### POST /api/inventory/stock-in
Nhập kho.

**Request:**
```json
{ "variant_id": 1, "quantity": 100, "reason": "Nhập hàng từ NCC" }
```

**Response mẫu (`200`):**
```json
{
  "success": true,
  "message": "Stock-in recorded",
  "data": { "variant_id": 1, "sku": "AT-001-RED-M", "on_hand": 110, "reserved": 5, "available": 105 }
}
```

**Quyền:** Owner, Staff | **Mã lỗi chính:** `400 VALIDATION_ERROR`, `401`, `404 NOT_FOUND`

### POST /api/inventory/adjustment
Điều chỉnh/kiểm kê. Từ chối số đếm thấp hơn lượng đang giữ cho các đơn (`reserved`).

**Request:**
```json
{ "variant_id": 1, "new_on_hand": 95, "reason": "Kiểm kê định kỳ" }
```

**Quyền:** Owner | **Mã lỗi chính:** `400 VALIDATION_ERROR`, `401`, `403 FORBIDDEN_ROLE`, `404 NOT_FOUND`, `409 INVENTORY_BELOW_RESERVED`

### GET /api/inventory/:variantId/transactions
Lịch sử biến động tồn kho 1 SKU. Lọc: `?type=&from=&to=&page=&limit=`

**Quyền:** Owner, Staff

---

## 10. Đợt xuất (Batches)

### GET /api/batches
Danh sách đợt xuất. Lọc: `?status=&shipping_carrier=&from=&to=&page=&limit=`

**Quyền:** Owner, Staff

### GET /api/batches/:id
Chi tiết đợt xuất kèm đơn hàng và phiếu nhặt.

**Quyền:** Owner, Staff

### POST /api/batches
Tạo đợt xuất (gom đơn).

**Request:**
```json
{ "shipping_carrier": "GHN", "order_ids": [1, 3, 7] }
```

**Response mẫu (`201`):**
```json
{
  "success": true,
  "message": "Batch created",
  "data": {
    "id": 1,
    "batch_code": "BATCH-20261122-001",
    "shipping_carrier": "GHN",
    "status": "created",
    "total_orders": 3,
    "pick_items": [
      { "variant_id": 1, "sku": "AT-001-RED-M", "total_quantity": 5, "picked_quantity": 0 }
    ]
  }
}
```

Trong một giao dịch, backend kiểm tra tất cả đơn `ready_to_ship`, cùng hãng vận chuyển đã chọn và chưa thuộc đợt nào. Khi hợp lệ, tạo đợt, chuyển đơn sang `in_batch` và tổng hợp phiếu nhặt theo `variant_id`. Nếu có đơn không đủ điều kiện, trả `409 BATCH_ORDER_INELIGIBLE` và giữ nguyên cả nhóm.

**Quyền:** Owner, Staff | **Mã lỗi chính:** `400 VALIDATION_ERROR`, `401`, `409 BATCH_ORDER_INELIGIBLE`

### PUT /api/batches/:id/status
Cập nhật đợt theo thứ tự `created → picking → packing → packed → handed_over`. Lặp lại trạng thái hiện tại trả dữ liệu hiện tại. Chuyển sai thứ tự hoặc chưa đủ điều kiện trả `409`.

**Request:**
```json
{ "status": "picking" }
```

Chỉ chuyển sang `packing` khi phiếu nhặt đã đủ. `packed` xác nhận hoàn tất đóng gói và chuyển các đơn sang `packed`. `handed_over` chỉ nhận từ `packed`, đồng thời cập nhật đơn, thời điểm, tỷ lệ phí và trừ phần tồn đã giữ trong cùng giao dịch.

**Quyền:** Owner, Staff

### GET /api/batches/:id/pick-list
Phiếu nhặt tổng hợp.

**Response:**
```json
{
  "success": true,
  "data": {
    "batch_id": 1,
    "batch_code": "BATCH-20261122-001",
    "items": [
      { "variant_id": 1, "sku": "AT-001-RED-M", "variant_name": "Áo thun Đỏ M", "total_quantity": 5, "picked_quantity": 0 },
      { "variant_id": 2, "sku": "QJ-002-BLUE-L", "variant_name": "Quần jean Blue L", "total_quantity": 2, "picked_quantity": 0 }
    ]
  }
}
```

**Quyền:** Owner, Staff

### PUT /api/batches/:id/pick-list
Cập nhật số lượng tuyệt đối đã nhặt theo `variant_id` trong lúc đợt ở `picking`. Giá trị từ 0 đến `total_quantity` của dòng. Các dòng không gửi giữ nguyên.

**Request:**
```json
{
  "items": [
    { "variant_id": 1, "picked_quantity": 5 },
    { "variant_id": 2, "picked_quantity": 2 }
  ]
}
```

**Quyền:** Owner, Staff

---

## 11. Báo cáo (Reports)

Các chỉ số trong nhóm này tính trên đơn đã bàn giao. `from` và `to` có dạng `YYYY-MM-DD`, bao gồm cả hai ngày và lọc theo `handed_over_at` quy đổi sang giờ Việt Nam. Doanh thu và giá vốn tính theo dòng hàng. Phí ước tính từng dòng bằng doanh thu dòng nhân tỷ lệ phí đã lưu tại lúc bàn giao, chia 100, rồi làm tròn đến đồng theo [quy tắc báo cáo](business-flow.md#7-quy-tắc-báo-cáo-lợi-nhuận-ước-tính). Tổng lợi nhuận ước tính bằng tổng doanh thu trừ tổng giá vốn và tổng phí ước tính.

### GET /api/reports/overview
Tổng quan: tổng đơn, doanh thu, lợi nhuận ước tính. Lọc: `?from=&to=`

**Response:**
```json
{
  "success": true,
  "data": {
    "total_orders": 150,
    "total_revenue": 50000000,
    "total_cost": 30000000,
    "total_channel_fee": 2935000,
    "estimated_profit": 17065000
  }
}
```

**Quyền:** Owner

### GET /api/reports/by-channel
Thống kê theo kênh. Lọc: `?from=&to=`

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "channel_id": 1, "channel_name": "Shopee",
      "order_count": 60, "revenue": 20000000,
      "cost": 12000000, "channel_fee": 1300000, "estimated_profit": 6700000
    },
    {
      "channel_id": 2, "channel_name": "Lazada",
      "order_count": 50, "revenue": 16500000,
      "cost": 9900000, "channel_fee": 825000, "estimated_profit": 5775000
    },
    {
      "channel_id": 3, "channel_name": "TikTok Shop",
      "order_count": 40, "revenue": 13500000,
      "cost": 8100000, "channel_fee": 810000, "estimated_profit": 4590000
    }
  ]
}
```

**Quyền:** Owner

### GET /api/reports/by-product
Thống kê theo sản phẩm, gồm số đơn, doanh thu, giá vốn, phí ước tính và lợi nhuận ước tính. Lọc `?from=&to=&channel_id=&product_id=`. Với từng sản phẩm, đếm mỗi đơn chứa sản phẩm đó một lần và tính tiền từ các dòng thuộc sản phẩm.

**Response mẫu (`200`):**
```json
{
  "success": true,
  "data": [
    {
      "product_id": 1, "product_name": "Áo thun basic",
      "order_count": 45, "total_quantity": 90,
      "revenue": 13500000, "cost": 7200000, "channel_fee": 877500, "estimated_profit": 5422500
    }
  ]
}
```

**Quyền:** Owner | **Mã lỗi chính:** `400 VALIDATION_ERROR`, `401`, `403 FORBIDDEN_ROLE`

### GET /api/reports/order-count
Số đơn đã bàn giao theo kênh. Lọc `?from=&to=`.

**Response mẫu (`200`):**
```json
{
  "success": true,
  "data": {
    "total_orders": 150,
    "by_channel": [
      { "channel_id": 1, "channel_name": "Shopee", "order_count": 60 },
      { "channel_id": 2, "channel_name": "Lazada", "order_count": 50 },
      { "channel_id": 3, "channel_name": "TikTok Shop", "order_count": 40 }
    ]
  }
}
```

**Quyền:** Owner, Staff | **Mã lỗi chính:** `400 VALIDATION_ERROR`, `401`

---

## 12. Health Check

### GET /api/health
Kiểm tra hệ thống.

**Response:**
```json
{
  "success": true,
  "message": "OK",
  "data": { "timestamp": "2026-11-22T10:00:00Z" }
}
```

**Quyền:** Public

---

## Tóm tắt endpoint và đối chiếu Use Case

| Nhóm | Method | Endpoint | Quyền | Use Case |
|---|---|---|---|---|
| Auth | POST | /api/auth/login | Public | `UC-01` |
| Auth | GET | /api/auth/me | Owner, Staff | `UC-01` |
| Users | GET/POST/PUT/DELETE | /api/users, /api/users/:id | Owner | `UC-02` |
| Products | GET/POST/PUT/DELETE | /api/products, /api/products/:id | Owner (CUD), All (R) | `UC-03`, `UC-04` |
| Variants | GET/POST/PUT/DELETE | /api/products/:pid/variants, /api/variants/:id | Owner (CUD), All (R) | `UC-03`, `UC-04` |
| Channels | GET/POST/PUT | /api/channels, /api/channels/:id | Owner, Staff (GET), Owner (POST/PUT) | `UC-05`, `UC-06` |
| SKU Mapping | GET/POST/PUT/DELETE | /api/sku-mappings, /api/sku-mappings/:id | Owner, Staff | `UC-06`, `UC-07` |
| Unmapped | GET/POST | /api/unmapped-skus, /api/unmapped-skus/:id/resolve | Owner, Staff | `UC-06`, `UC-08` |
| Webhook | POST | /api/webhook/:channel | Simulator, `X-Webhook-Key` theo kênh | `UC-09`, `UC-10` |
| Webhook Logs | GET | /api/webhook-logs | Owner | `UC-11` |
| Orders | GET | /api/orders, /api/orders/:id | Owner, Staff | `UC-12` |
| Orders | PUT | /api/orders/:id/status | Owner, Staff | `UC-13` |
| Order Logs | GET | /api/orders/:id/logs | Owner, Staff | `UC-12` |
| Inventory | GET | /api/inventory, /api/inventory/:vid | Owner, Staff | `UC-14` |
| Inventory | POST | /api/inventory/stock-in, /api/inventory/adjustment | Owner(adj), All(in) | `UC-15`, `UC-16` |
| Inv. History | GET | /api/inventory/:vid/transactions | Owner, Staff | `UC-14` |
| Batches | GET/POST | /api/batches, /api/batches/:id | Owner, Staff | `UC-17`, `UC-18` |
| Batches | PUT | /api/batches/:id/status | Owner, Staff | `UC-18` |
| Pick List | GET/PUT | /api/batches/:id/pick-list | Owner, Staff | `UC-17`, `UC-18` |
| Reports | GET | /api/reports/* | Owner (full), Staff (count) | `UC-19`, `UC-20` |
| Health | GET | /api/health | Public | *(Kiểm tra triển khai)* |
