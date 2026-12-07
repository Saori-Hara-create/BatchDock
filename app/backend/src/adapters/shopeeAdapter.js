import { AppError } from '../utils/errors.js';

function parseUnixSeconds(raw, fieldName) {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) {
    throw new AppError(400, 'VALIDATION_ERROR', `Trường thời gian Shopee ${fieldName} không hợp lệ`);
  }
  return new Date(n * 1000);
}

export function normalizeShopeePayload(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new AppError(400, 'VALIDATION_ERROR', 'Payload Shopee phải là JSON object');
  }
  const eventId = typeof payload.event_id === 'string' ? payload.event_id.trim() : '';
  const eventType = typeof payload.event_type === 'string' ? payload.event_type.trim() : '';
  if (!eventId) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu event_id trong payload Shopee');
  }
  if (!['ORDER_CREATED', 'ORDER_STATUS_CHANGE'].includes(eventType)) {
    throw new AppError(400, 'VALIDATION_ERROR', `Loại sự kiện '${eventType}' không được hỗ trợ`);
  }

  const orderSn = typeof payload.order_sn === 'string' ? payload.order_sn.trim() : '';
  const orderStatus = typeof payload.order_status === 'string' ? payload.order_status.trim() : '';
  if (!orderSn || !orderStatus) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu order_sn hoặc order_status trong payload Shopee');
  }
  const occurredAt = parseUnixSeconds(payload.update_time ?? payload.create_time, 'update_time');

  if (eventType === 'ORDER_STATUS_CHANGE') {
    return {
      event_id: eventId,
      event_type: eventType,
      channel_order_id: orderSn,
      channel_status: orderStatus,
      occurred_at: occurredAt,
    };
  }

  const channelCreatedAt = parseUnixSeconds(payload.create_time, 'create_time');
  const carrier =
    typeof payload.shipping_carrier === 'string' ? payload.shipping_carrier.trim() : '';
  const addr = payload.recipient_address || {};
  const buyerName = typeof addr.name === 'string' ? addr.name.trim() : '';
  const buyerPhone = typeof addr.phone === 'string' ? addr.phone.trim() : '';
  const buyerAddress = typeof addr.full_address === 'string' ? addr.full_address.trim() : '';
  const totalAmount = Number(payload.total_amount);

  if (
    !carrier ||
    !buyerName ||
    !buyerPhone ||
    !buyerAddress ||
    !Number.isFinite(totalAmount) ||
    totalAmount < 0
  ) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu thông tin giao hàng hoặc tổng tiền đơn Shopee');
  }

  if (!Array.isArray(payload.item_list) || payload.item_list.length === 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Danh sách item_list của đơn Shopee không được rỗng');
  }

  const items = payload.item_list.map((it, idx) => {
    // Per sample-payloads.md: prefer model_sku; fallback to item_sku only when model_sku is empty
    const modelSku = typeof it.model_sku === 'string' ? it.model_sku.trim() : '';
    const itemSku = typeof it.item_sku === 'string' ? it.item_sku.trim() : '';
    const channelSkuCode = modelSku || itemSku;
    const itemName = typeof it.item_name === 'string' ? it.item_name.trim() : '';
    const qty = Number(it.model_quantity_purchased);
    const unitPrice = Number(it.model_discounted_price);

    if (!channelSkuCode) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        `Dòng hàng #${idx + 1} Shopee thiếu cả model_sku và item_sku`,
      );
    }
    if (!itemName || !Number.isInteger(qty) || qty <= 0 || !Number.isFinite(unitPrice) || unitPrice < 0) {
      throw new AppError(400, 'VALIDATION_ERROR', `Dòng hàng #${idx + 1} Shopee có dữ liệu không hợp lệ`);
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
    channel_order_id: orderSn,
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
