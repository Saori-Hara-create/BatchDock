# Payload đơn mẫu — Bộ mô phỏng Shopee, Lazada, TikTok Shop

## 1. Endpoint nhận đơn

```
POST /api/webhook/:channel
```

`:channel` = `shopee` | `lazada` | `tiktok`

Xác thực bằng API key qua header `X-Webhook-Key`. Mỗi kênh simulator được cấp một key cố định (lưu trong `.env`). Endpoint từ chối request thiếu hoặc sai key. Cả ba kênh gửi `event_id` và `event_type` ở cấp ngoài cùng. Các trường đơn hàng bên trong có định dạng riêng theo kênh.

---

## 2. Payload Shopee

```json
{
  "event_id": "shopee-event-20261122-001",
  "event_type": "ORDER_CREATED",
  "order_sn": "SH20261122001",
  "order_status": "READY_TO_SHIP",
  "create_time": 1795316400,
  "update_time": 1795316400,
  "shipping_carrier": "GHN",
  "buyer_username": "buyer_shopee_01",
  "recipient_address": {
    "name": "Nguyễn Văn A",
    "phone": "0901234567",
    "full_address": "123 Lê Lợi, Q.1, TP.HCM"
  },
  "item_list": [
    {
      "item_id": 100001,
      "item_name": "Áo thun basic",
      "item_sku": "SP-AT-001-RED-M",
      "model_sku": "SP-AT-001-RED-M",
      "model_quantity_purchased": 2,
      "model_discounted_price": 150000
    },
    {
      "item_id": 100002,
      "item_name": "Quần jean slim",
      "item_sku": "SP-QJ-002-BLUE-L",
      "model_sku": "SP-QJ-002-BLUE-L",
      "model_quantity_purchased": 1,
      "model_discounted_price": 350000
    }
  ],
  "total_amount": 650000
}
```

**Mapping Shopee → Schema chung:**

| Trường Shopee | Trường chung |
|---|---|
| `order_sn` | `channel_order_id` |
| `order_status` | `channel_status` |
| `update_time` | `occurred_at` của sự kiện (lưu UTC) |
| `create_time` (unix timestamp) | `channel_created_at` |
| `shipping_carrier` | `shipping_carrier` |
| `recipient_address.name` | `buyer_name` |
| `recipient_address.phone` | `buyer_phone` |
| `recipient_address.full_address` | `buyer_address` |
| `item_list[].model_sku` | `items[].channel_sku_code` *(ưu tiên `model_sku`; chỉ dùng `item_sku` khi `model_sku` rỗng; rỗng cả hai trả `400 VALIDATION_ERROR`)* |
| `item_list[].item_name` | `items[].item_name` |
| `item_list[].model_quantity_purchased` | `items[].quantity` |
| `item_list[].model_discounted_price` | `items[].unit_price` |
| `total_amount` | `total_amount` |

---

## 3. Payload Lazada

```json
{
  "event_id": "lazada-event-20261122-001",
  "event_type": "ORDER_CREATED",
  "order_id": "LZ-20261122-0001",
  "status": "pending",
  "created_at": "2026-11-22T10:00:00+07:00",
  "updated_at": "2026-11-22T10:00:00+07:00",
  "shipping_provider": "GHTK",
  "customer_name": "Trần Thị B",
  "customer_phone": "0912345678",
  "shipping_address": "456 Nguyễn Huệ, Q.3, TP.HCM",
  "order_items": [
    {
      "sku": "LZ-AT-001-RED-M",
      "name": "Áo thun basic Đỏ M",
      "quantity": 3,
      "paid_price": 145000
    }
  ],
  "payment_total": 435000
}
```

**Mapping Lazada → Schema chung:**

| Trường Lazada | Trường chung |
|---|---|
| `order_id` | `channel_order_id` |
| `status` | `channel_status` |
| `updated_at` | `occurred_at` của sự kiện (lưu UTC) |
| `created_at` (ISO string) | `channel_created_at` |
| `shipping_provider` | `shipping_carrier` |
| `customer_name` | `buyer_name` |
| `customer_phone` | `buyer_phone` |
| `shipping_address` | `buyer_address` |
| `order_items[].sku` | `items[].channel_sku_code` |
| `order_items[].name` | `items[].item_name` |
| `order_items[].quantity` | `items[].quantity` |
| `order_items[].paid_price` | `items[].unit_price` |
| `payment_total` | `total_amount` |

---

## 4. Payload TikTok Shop

```json
{
  "event_id": "tiktok-event-20261122-001",
  "data": {
    "order_id": "TT-577820261122",
    "order_status": "AWAITING_SHIPMENT",
    "create_time": 1795316400,
    "shipping_provider": "J&T Express",
    "buyer_message": "",
    "recipient_address": {
      "full_name": "Lê Văn C",
      "phone_number": "0923456789",
      "address_detail": "789 Hai Bà Trưng, Q.Bình Thạnh, TP.HCM"
    },
    "line_items": [
      {
        "seller_sku": "TT-QJ-002-BLUE-L",
        "product_name": "Quần jean slim Blue L",
        "quantity": 1,
        "sale_price": 360000
      },
      {
        "seller_sku": "TT-AT-003-WHITE-S",
        "product_name": "Áo polo trắng S",
        "quantity": 2,
        "sale_price": 200000
      }
    ],
    "total_amount": 760000
  },
  "event_type": "ORDER_CREATED",
  "timestamp": 1795316400
}
```

**Mapping TikTok Shop → Schema chung:**

| Trường TikTok | Trường chung |
|---|---|
| `data.order_id` | `channel_order_id` |
| `data.order_status` | `channel_status` |
| `timestamp` | `occurred_at` của sự kiện (lưu UTC) |
| `data.create_time` (unix timestamp) | `channel_created_at` |
| `data.shipping_provider` | `shipping_carrier` |
| `data.recipient_address.full_name` | `buyer_name` |
| `data.recipient_address.phone_number` | `buyer_phone` |
| `data.recipient_address.address_detail` | `buyer_address` |
| `data.line_items[].seller_sku` | `items[].channel_sku_code` |
| `data.line_items[].product_name` | `items[].item_name` |
| `data.line_items[].quantity` | `items[].quantity` |
| `data.line_items[].sale_price` | `items[].unit_price` |
| `data.total_amount` | `total_amount` |

---

## 5. Schema đơn chung (Normalized Order)

Ví dụ đơn Shopee sau khi adapter chuẩn hóa. `event_id`, `event_type` và `occurred_at` đi kèm đơn khi xử lý sự kiện.

```json
{
  "channel_order_id": "SH20261122001",
  "channel_source": "shopee",
  "channel_status": "READY_TO_SHIP",
  "channel_created_at": "2026-11-22T03:00:00.000Z",
  "shipping_carrier": "GHN",
  "buyer_name": "Nguyễn Văn A",
  "buyer_phone": "0901234567",
  "buyer_address": "123 Lê Lợi, Q.1, TP.HCM",
  "total_amount": 650000,
  "items": [
    {
      "channel_sku_code": "SP-AT-001-RED-M",
      "item_name": "Áo thun basic",
      "quantity": 2,
      "unit_price": 150000
    },
    {
      "channel_sku_code": "SP-QJ-002-BLUE-L",
      "item_name": "Quần jean slim",
      "quantity": 1,
      "unit_price": 350000
    }
  ],
  "raw_payload": "{...original payload...}"
}
```

## 6. Ví dụ sự kiện cập nhật trạng thái (`ORDER_STATUS_CHANGE`) cho cả 3 kênh

Các ví dụ dưới đây đều mô phỏng sự kiện cập nhật trạng thái nguồn diễn ra lúc **11:00 ngày 22/11/2026 theo giờ Việt Nam (`2026-11-22T04:00:00Z` / Unix `1795320000`)**, gửi sau khi đơn tương ứng đã được tạo ở Mục 2–4. Hệ thống chỉ cập nhật `channel_status` và `channel_status_at`, giữ nguyên trạng thái kho nội bộ và tồn kho.

### 6.1 Shopee — `POST /api/webhook/shopee`

```json
{
  "event_id": "shopee-event-20261122-002",
  "event_type": "ORDER_STATUS_CHANGE",
  "order_sn": "SH20261122001",
  "order_status": "SHIPPED",
  "update_time": 1795320000
}
```

### 6.2 Lazada — `POST /api/webhook/lazada`

```json
{
  "event_id": "lazada-event-20261122-002",
  "event_type": "ORDER_STATUS_CHANGE",
  "order_id": "LZ-20261122-0001",
  "status": "ready_to_ship",
  "updated_at": "2026-11-22T11:00:00+07:00"
}
```

### 6.3 TikTok Shop — `POST /api/webhook/tiktok`

```json
{
  "event_id": "tiktok-event-20261122-002",
  "event_type": "ORDER_STATUS_CHANGE",
  "timestamp": 1795320000,
  "data": {
    "order_id": "TT-577820261122",
    "order_status": "IN_TRANSIT"
  }
}
```

Nếu chưa có đơn trong hệ thống, bộ mô phỏng nhận `409 ORDER_NOT_FOUND` và có thể gửi lại sau khi tạo đơn. Sự kiện có thời điểm cũ hơn hoặc bằng `channel_status_at` đã lưu trả `200` với `result: "ignored_stale"`.

## 7. Response mẫu

### Tạo đơn thành công khi SKU và tồn đều đủ — 201

```json
{
  "success": true,
  "message": "Order created",
  "data": {
    "event_id": "shopee-event-20261122-001",
    "result": "created",
    "order_id": 1,
    "channel_order_id": "SH20261122001",
    "status": "ready_to_ship",
    "channel_status": "READY_TO_SHIP"
  }
}
```

### Cập nhật trạng thái nguồn — 200

```json
{
  "success": true,
  "message": "Channel status updated",
  "data": {
    "event_id": "shopee-event-20261122-002",
    "result": "updated",
    "order_id": 1,
    "channel_order_id": "SH20261122001",
    "status": "ready_to_ship",
    "channel_status": "SHIPPED"
  }
}
```

### Gửi lại sự kiện đã xử lý — 200

```json
{
  "success": true,
  "message": "Event already processed",
  "data": {
    "event_id": "shopee-event-20261122-001",
    "result": "duplicate_event",
    "channel_order_id": "SH20261122001"
  }
}
```

### Gửi sự kiện tạo mới trùng mã đơn đã tồn tại — 200

```json
{
  "success": true,
  "message": "Order already exists for channel",
  "data": {
    "event_id": "shopee-event-20261122-009",
    "result": "duplicate_order",
    "order_id": 1,
    "channel_order_id": "SH20261122001"
  }
}
```

### Bỏ qua sự kiện cập nhật trạng thái cũ hơn — 200

```json
{
  "success": true,
  "message": "Stale status event ignored",
  "data": {
    "event_id": "shopee-event-20261122-003",
    "result": "ignored_stale",
    "order_id": 1,
    "channel_order_id": "SH20261122001"
  }
}
```

### Sự kiện cập nhật đến trước khi có đơn — 409

```json
{
  "success": false,
  "message": "Order not found for status update; retry after ORDER_CREATED",
  "error_code": "ORDER_NOT_FOUND"
}
```

### Thiếu hoặc sai khóa xác thực kênh — 401

```json
{
  "success": false,
  "message": "Invalid or missing X-Webhook-Key",
  "error_code": "WEBHOOK_KEY_INVALID"
}
```

### Payload không hợp lệ — 400

```json
{
  "success": false,
  "message": "Validation error: missing required field order_sn",
  "error_code": "VALIDATION_ERROR"
}
```
