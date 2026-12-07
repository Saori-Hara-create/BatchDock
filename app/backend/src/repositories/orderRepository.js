import { getPool } from '../config/db.js';

export async function findOrderByChannelAndExternalId(channelId, channelOrderId, conn = getPool(), forUpdate = false) {
  const lock = forUpdate ? 'FOR UPDATE' : '';
  const [rows] = await conn.query(
    `SELECT * FROM orders WHERE channel_id = ? AND channel_order_id = ? LIMIT 1 ${lock}`,
    [channelId, channelOrderId],
  );
  return rows[0] || null;
}

export async function insertOrder(orderData, conn) {
  const [res] = await conn.query(
    `INSERT INTO orders (
       channel_order_id, channel_id, status, channel_status, channel_status_at,
       hold_reason, shipping_carrier, buyer_name, buyer_phone, buyer_address,
       total_amount, raw_payload, channel_created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      orderData.channelOrderId,
      orderData.channelId,
      orderData.status,
      orderData.channelStatus,
      orderData.channelStatusAt,
      orderData.holdReason ?? null,
      orderData.shippingCarrier,
      orderData.buyerName,
      orderData.buyerPhone,
      orderData.buyerAddress,
      orderData.totalAmount,
      orderData.rawPayload,
      orderData.channelCreatedAt,
    ],
  );
  return res.insertId;
}

export async function insertOrderItem(item, conn) {
  await conn.query(
    `INSERT INTO order_items
       (order_id, variant_id, channel_sku_code, item_name, quantity, unit_price, cost_price)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      item.orderId,
      item.variantId ?? null,
      item.channelSkuCode,
      item.itemName,
      item.quantity,
      item.unitPrice,
      item.costPrice ?? null,
    ],
  );
}

export async function insertOrderStatusLog({ orderId, fromStatus, toStatus, changedBy, note }, conn) {
  await conn.query(
    `INSERT INTO order_status_logs (order_id, from_status, to_status, changed_by, note)
     VALUES (?, ?, ?, ?, ?)`,
    [orderId, fromStatus ?? null, toStatus, changedBy ?? null, note ?? null],
  );
}

export async function updateOrderChannelStatus({ orderId, channelStatus, channelStatusAt }, conn) {
  await conn.query(
    'UPDATE orders SET channel_status = ?, channel_status_at = ? WHERE id = ?',
    [channelStatus, channelStatusAt, orderId],
  );
}

export async function listOrders(
  { channelId, status, shippingCarrier, search, fromUtc, toUtc, limit, offset },
  conn = getPool(),
) {
  const conditions = [];
  const params = [];
  if (channelId) {
    conditions.push('o.channel_id = ?');
    params.push(channelId);
  }
  if (status) {
    conditions.push('o.status = ?');
    params.push(status);
  }
  if (shippingCarrier) {
    conditions.push('o.shipping_carrier = ?');
    params.push(shippingCarrier);
  }
  if (search) {
    conditions.push('(o.channel_order_id LIKE ? OR o.buyer_name LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like);
  }
  if (fromUtc) {
    conditions.push('o.created_at >= ?');
    params.push(fromUtc);
  }
  if (toUtc) {
    conditions.push('o.created_at <= ?');
    params.push(toUtc);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [[{ total }]] = await conn.query(`SELECT COUNT(*) AS total FROM orders o ${where}`, params);
  const [rows] = await conn.query(
    `SELECT o.id, o.channel_order_id, o.channel_id, c.code AS channel_code, c.name AS channel_name,
            o.status, o.channel_status, o.channel_status_at, o.hold_reason, o.shipping_carrier,
            o.buyer_name, o.buyer_phone, o.total_amount, o.batch_id, o.handed_over_at,
            o.channel_created_at, o.created_at, o.updated_at,
            (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count
     FROM orders o
     JOIN channels c ON c.id = o.channel_id
     ${where}
     ORDER BY o.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  return { rows, total };
}

export async function findOrderDetailById(id, conn = getPool()) {
  const [rows] = await conn.query(
    `SELECT o.id, o.channel_order_id, o.channel_id, c.code AS channel_code, c.name AS channel_name,
            o.status, o.channel_status, o.channel_status_at, o.hold_reason, o.handed_over_at,
            o.fee_rate_snapshot, o.shipping_carrier, o.buyer_name, o.buyer_phone, o.buyer_address,
            o.total_amount, o.batch_id, o.channel_created_at, o.created_at, o.updated_at
     FROM orders o
     JOIN channels c ON c.id = o.channel_id
     WHERE o.id = ? LIMIT 1`,
    [id],
  );
  if (!rows[0]) return null;

  const [items] = await conn.query(
    `SELECT oi.id, oi.variant_id, pv.sku, pv.variant_name, oi.channel_sku_code,
            oi.item_name, oi.quantity, oi.unit_price, oi.cost_price
     FROM order_items oi
     LEFT JOIN product_variants pv ON pv.id = oi.variant_id
     WHERE oi.order_id = ?
     ORDER BY oi.id ASC`,
    [id],
  );

  const logs = await listOrderLogsByOrderId(id, conn);
  return { ...rows[0], items, logs };
}

export async function listOrderLogsByOrderId(orderId, conn = getPool()) {
  const [rows] = await conn.query(
    `SELECT l.id, l.order_id, l.from_status, l.to_status, l.changed_by,
            u.username AS changed_by_username, u.full_name AS changed_by_name,
            l.note, l.created_at
     FROM order_status_logs l
     LEFT JOIN users u ON u.id = l.changed_by
     WHERE l.order_id = ?
     ORDER BY l.id ASC`,
    [orderId],
  );
  return rows;
}
