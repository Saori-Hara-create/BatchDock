import { AppError } from '../utils/errors.js';

function parseIsoDate(raw, fieldName) {
  if (typeof raw !== 'string' || !raw.trim()) {
    throw new AppError(400, 'VALIDATION_ERROR', `Thiếu trường thời gian Lazada ${fieldName}`);
  }
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) {
    throw new AppError(400, 'VALIDATION_ERROR', `Trường thời gian Lazada ${fieldName} không hợp lệ`);
  }
  return d;
}

export function normalizeLazadaPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new AppError(400, 'VALIDATION_ERROR', 'Payload Lazada phải là JSON object');
  }
  const eventId = typeof payload.event_id === 'string' ? payload.event_id.trim() : '';
  const eventType = typeof payload.event_type === 'string' ? payload.event_type.trim() : '';
  if (!eventId) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu event_id trong payload Lazada');
  }
  if (!['ORDER_CREATED', 'ORDER_STATUS_CHANGE'].includes(eventType)) {
    throw new AppError(400, 'VALIDATION_ERROR', `Loại sự kiện '${eventType}' không được hỗ trợ`);
  }

  const orderId = typeof payload.order_id === 'string' ? payload.order_id.trim() : '';
  const status = typeof payload.status === 'string' ? payload.status.trim() : '';
  if (!orderId || !status) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu order_id hoặc status trong payload Lazada');
  }
  const occurredAt = parseIsoDate(payload.updated_at ?? payload.created_at, 'updated_at');

  if (eventType === 'ORDER_STATUS_CHANGE') {
    return {
      event_id: eventId,
      event_type: eventType,
      channel_order_id: orderId,
      channel_status: status,
      occurred_at: occurredAt,
    };
  }

  const channelCreatedAt = parseIsoDate(payload.created_at, 'created_at');
  const carrier =
    typeof payload.shipping_provider === 'string' ? payload.shipping_provider.trim() : '';
  const buyerName = typeof payload.customer_name === 'string' ? payload.customer_name.trim() : '';
  const buyerPhone =
    typeof payload.customer_phone === 'string' ? payload.customer_phone.trim() : '';
  const buyerAddress =
    typeof payload.shipping_address === 'string' ? payload.shipping_address.trim() : '';
  const totalAmount = Number(payload.payment_total);

  if (
    !carrier ||
    !buyerName ||
    !buyerPhone ||
    !buyerAddress ||
    !Number.isFinite(totalAmount) ||
    totalAmount < 0
  ) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu thông tin giao hàng hoặc tổng tiền đơn Lazada');
  }

  if (!Array.isArray(payload.order_items) || payload.order_items.length === 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Danh sách order_items của đơn Lazada không được rỗng');
  }

  const items = payload.order_items.map((it, idx) => {
    const channelSkuCode = typeof it.sku === 'string' ? it.sku.trim() : '';
    const itemName = typeof it.name === 'string' ? it.name.trim() : '';
    const qty = Number(it.quantity);
    const unitPrice = Number(it.paid_price);

    if (
      !channelSkuCode ||
      !itemName ||
      !Number.isInteger(qty) ||
      qty <= 0 ||
      !Number.isFinite(unitPrice) ||
      unitPrice < 0
    ) {
      throw new AppError(400, 'VALIDATION_ERROR', `Dòng hàng #${idx + 1} Lazada có dữ liệu không hợp lệ`);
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
    channel_status: status,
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
