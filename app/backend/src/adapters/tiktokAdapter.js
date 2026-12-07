import { AppError } from '../utils/errors.js';

function parseUnixSeconds(raw, fieldName) {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) {
    throw new AppError(400, 'VALIDATION_ERROR', `Trường thời gian TikTok ${fieldName} không hợp lệ`);
  }
  return new Date(n * 1000);
}

export function normalizeTiktokPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new AppError(400, 'VALIDATION_ERROR', 'Payload TikTok Shop phải là JSON object');
  }
  const eventId = typeof payload.event_id === 'string' ? payload.event_id.trim() : '';
  const eventType = typeof payload.event_type === 'string' ? payload.event_type.trim() : '';
  if (!eventId) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu event_id trong payload TikTok Shop');
  }
  if (!['ORDER_CREATED', 'ORDER_STATUS_CHANGE'].includes(eventType)) {
    throw new AppError(400, 'VALIDATION_ERROR', `Loại sự kiện '${eventType}' không được hỗ trợ`);
  }

  const data = payload.data;
  if (!data || typeof data !== 'object') {
    throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu đối tượng data trong payload TikTok Shop');
  }

  const orderId = typeof data.order_id === 'string' ? data.order_id.trim() : '';
  const orderStatus = typeof data.order_status === 'string' ? data.order_status.trim() : '';
  if (!orderId || !orderStatus) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu data.order_id hoặc data.order_status');
  }
  const occurredAt = parseUnixSeconds(payload.timestamp ?? data.create_time, 'timestamp');

  if (eventType === 'ORDER_STATUS_CHANGE') {
    return {
      event_id: eventId,
      event_type: eventType,
      channel_order_id: orderId,
      channel_status: orderStatus,
      occurred_at: occurredAt,
    };
  }

  const channelCreatedAt = parseUnixSeconds(data.create_time, 'data.create_time');
  const carrier =
    typeof data.shipping_provider === 'string' ? data.shipping_provider.trim() : '';
  const addr = data.recipient_address || {};
  const buyerName = typeof addr.full_name === 'string' ? addr.full_name.trim() : '';
  const buyerPhone = typeof addr.phone_number === 'string' ? addr.phone_number.trim() : '';
  const buyerAddress = typeof addr.address_detail === 'string' ? addr.address_detail.trim() : '';
  const totalAmount = Number(data.total_amount);

  if (
    !carrier ||
    !buyerName ||
    !buyerPhone ||
    !buyerAddress ||
    !Number.isFinite(totalAmount) ||
    totalAmount < 0
  ) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Thiếu thông tin giao hàng hoặc tổng tiền đơn TikTok Shop',
    );
  }

  if (!Array.isArray(data.line_items) || data.line_items.length === 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Danh sách data.line_items không được rỗng');
  }

  const items = data.line_items.map((it, idx) => {
    const channelSkuCode = typeof it.seller_sku === 'string' ? it.seller_sku.trim() : '';
    const itemName = typeof it.product_name === 'string' ? it.product_name.trim() : '';
    const qty = Number(it.quantity);
    const unitPrice = Number(it.sale_price);

    if (
      !channelSkuCode ||
      !itemName ||
      !Number.isInteger(qty) ||
      qty <= 0 ||
      !Number.isFinite(unitPrice) ||
      unitPrice < 0
    ) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        `Dòng hàng #${idx + 1} TikTok Shop có dữ liệu không hợp lệ`,
      );
    }
    return {
      channel_sku_code: channelSkuCode,
      item_name: itemName,
      quantity: qty,
      unit_price: Math.round(unitPrice),
    };
  });

  return {
    event_id: eventId,
    event_type: eventType,
    channel_order_id: orderId,
    channel_status: orderStatus,
    occurred_at: occurredAt,
    channel_created_at: channelCreatedAt,
    shipping_carrier: carrier,
    buyer_name: buyerName,
    buyer_phone: buyerPhone,
    buyer_address: buyerAddress,
    total_amount: Math.round(totalAmount),
    items,
  };
}
