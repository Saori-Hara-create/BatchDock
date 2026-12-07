import { getPool } from '../config/db.js';

export async function findWebhookEvent(channelId, eventId, conn) {
  const [rows] = await conn.query(
    'SELECT id, channel_id, event_id, event_type, channel_order_id, occurred_at, processed_at FROM webhook_events WHERE channel_id = ? AND event_id = ? LIMIT 1',
    [channelId, eventId],
  );
  return rows[0] || null;
}

export async function insertWebhookEvent(
  { channelId, eventId, eventType, channelOrderId, occurredAt },
  conn,
) {
  await conn.query(
    `INSERT INTO webhook_events (channel_id, event_id, event_type, channel_order_id, occurred_at)
     VALUES (?, ?, ?, ?, ?)`,
    [channelId, eventId, eventType, channelOrderId, occurredAt],
  );
}

export async function insertWebhookLog(
  { channelId, eventId, eventType, channelOrderId, requestPayload, result, errorMessage },
  conn = getPool(),
) {
  const [res] = await conn.query(
    `INSERT INTO webhook_logs
       (channel_id, event_id, event_type, channel_order_id, request_payload, result, error_message)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      channelId,
      eventId ?? null,
      eventType ?? null,
      channelOrderId ?? null,
      requestPayload,
      result,
      errorMessage ?? null,
    ],
  );
  return res.insertId;
}

export async function listWebhookLogs(
  { channelId, result, fromUtc, toUtc, limit, offset },
  conn = getPool(),
) {
  const conditions = [];
  const params = [];
  if (channelId) {
    conditions.push('wl.channel_id = ?');
    params.push(channelId);
  }
  if (result) {
    conditions.push('wl.result = ?');
    params.push(result);
  }
  if (fromUtc) {
    conditions.push('wl.created_at >= ?');
    params.push(fromUtc);
  }
  if (toUtc) {
    conditions.push('wl.created_at <= ?');
    params.push(toUtc);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [[{ total }]] = await conn.query(
    `SELECT COUNT(*) AS total FROM webhook_logs wl ${where}`,
    params,
  );
  const [rows] = await conn.query(
    `SELECT wl.id, wl.channel_id, c.code AS channel_code, c.name AS channel_name,
            wl.event_id, wl.event_type, wl.channel_order_id, wl.request_payload,
            wl.result, wl.error_message, wl.created_at
     FROM webhook_logs wl
     JOIN channels c ON c.id = wl.channel_id
     ${where}
     ORDER BY wl.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  return { rows, total };
}
