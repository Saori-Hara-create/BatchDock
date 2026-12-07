import { getPool } from '../config/db.js';

export async function listSkuMappings({ channelId, variantId, search, includeInactive }, conn = getPool()) {
  const conditions = [];
  const params = [];
  if (!includeInactive) {
    conditions.push('m.is_active = 1');
  }
  if (channelId) {
    conditions.push('m.channel_id = ?');
    params.push(channelId);
  }
  if (variantId) {
    conditions.push('m.variant_id = ?');
    params.push(variantId);
  }
  if (search) {
    conditions.push('(m.channel_sku_code LIKE ? OR pv.sku LIKE ? OR pv.variant_name LIKE ? OR p.name LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like, like);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await conn.query(
    `SELECT m.id, m.variant_id, m.channel_id, m.channel_sku_code, m.is_active, m.created_at, m.updated_at,
            c.code AS channel_code, c.name AS channel_name,
            pv.sku AS internal_sku, pv.variant_name, p.name AS product_name
     FROM sku_channel_mappings m
     JOIN channels c ON c.id = m.channel_id
     JOIN product_variants pv ON pv.id = m.variant_id
     JOIN products p ON p.id = pv.product_id
     ${where}
     ORDER BY m.id DESC`,
    params,
  );
  return rows;
}

export async function findMappingById(id, conn = getPool()) {
  const [rows] = await conn.query(
    `SELECT m.id, m.variant_id, m.channel_id, m.channel_sku_code, m.is_active, m.created_at, m.updated_at,
            c.code AS channel_code, c.name AS channel_name,
            pv.sku AS internal_sku, pv.variant_name, p.name AS product_name
     FROM sku_channel_mappings m
     JOIN channels c ON c.id = m.channel_id
     JOIN product_variants pv ON pv.id = m.variant_id
     JOIN products p ON p.id = pv.product_id
     WHERE m.id = ? LIMIT 1`,
    [id],
  );
  return rows[0] || null;
}

export async function findMappingByChannelAndCode(channelId, channelSkuCode, conn = getPool()) {
  const [rows] = await conn.query(
    `SELECT m.id, m.variant_id, m.channel_id, m.channel_sku_code, m.is_active,
            pv.sku AS internal_sku, pv.cost_price
     FROM sku_channel_mappings m
     JOIN product_variants pv ON pv.id = m.variant_id
     WHERE m.channel_id = ? AND m.channel_sku_code = ?
     LIMIT 1`,
    [channelId, channelSkuCode],
  );
  return rows[0] || null;
}

export async function insertSkuMapping({ variantId, channelId, channelSkuCode }, conn) {
  const [res] = await conn.query(
    'INSERT INTO sku_channel_mappings (variant_id, channel_id, channel_sku_code, is_active) VALUES (?, ?, ?, 1)',
    [variantId, channelId, channelSkuCode],
  );
  return findMappingById(res.insertId, conn);
}

export async function updateSkuMappingRow(id, fields, conn) {
  const sets = [];
  const params = [];
  if (fields.variantId !== undefined) {
    sets.push('variant_id = ?');
    params.push(fields.variantId);
  }
  if (fields.channelId !== undefined) {
    sets.push('channel_id = ?');
    params.push(fields.channelId);
  }
  if (fields.channelSkuCode !== undefined) {
    sets.push('channel_sku_code = ?');
    params.push(fields.channelSkuCode);
  }
  if (fields.isActive !== undefined) {
    sets.push('is_active = ?');
    params.push(fields.isActive ? 1 : 0);
  }
  if (sets.length === 0) return findMappingById(id, conn);
  params.push(id);
  await conn.query(`UPDATE sku_channel_mappings SET ${sets.join(', ')} WHERE id = ?`, params);
  return findMappingById(id, conn);
}

export async function backfillUnmappedOrderItems({ channelId, channelSkuCode, variantId, costPrice }, conn) {
  // Per erd.md & api-contract.md: ONLY update order_items where variant_id IS NULL on on_hold orders
  const [res] = await conn.query(
    `UPDATE order_items oi
     JOIN orders o ON o.id = oi.order_id
     SET oi.variant_id = ?, oi.cost_price = ?
     WHERE o.channel_id = ?
       AND o.status = 'on_hold'
       AND oi.channel_sku_code = ?
       AND oi.variant_id IS NULL`,
    [variantId, costPrice, channelId, channelSkuCode],
  );
  return res.affectedRows;
}

export async function markPendingUnmappedAsMapped({ channelId, channelSkuCode, variantId }, conn) {
  const [res] = await conn.query(
    `UPDATE unmapped_skus
     SET status = 'mapped', mapped_variant_id = ?, resolved_at = UTC_TIMESTAMP()
     WHERE channel_id = ? AND channel_sku_code = ? AND status = 'pending'`,
    [variantId, channelId, channelSkuCode],
  );
  return res.affectedRows;
}

export async function listUnmappedSkus({ channelId, status }, conn = getPool()) {
  const conditions = [];
  const params = [];
  if (channelId) {
    conditions.push('u.channel_id = ?');
    params.push(channelId);
  }
  if (status) {
    conditions.push('u.status = ?');
    params.push(status);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await conn.query(
    `SELECT u.id, u.channel_id, c.code AS channel_code, c.name AS channel_name,
            u.channel_sku_code, u.order_id, o.channel_order_id, u.status,
            u.mapped_variant_id, pv.sku AS mapped_sku, u.created_at, u.resolved_at
     FROM unmapped_skus u
     JOIN channels c ON c.id = u.channel_id
     JOIN orders o ON o.id = u.order_id
     LEFT JOIN product_variants pv ON pv.id = u.mapped_variant_id
     ${where}
     ORDER BY u.id DESC`,
    params,
  );
  return rows;
}

export async function findUnmappedById(id, conn = getPool()) {
  const [rows] = await conn.query(
    'SELECT id, channel_id, channel_sku_code, order_id, status, mapped_variant_id, created_at, resolved_at FROM unmapped_skus WHERE id = ? LIMIT 1',
    [id],
  );
  return rows[0] || null;
}

export async function insertUnmappedSku({ channelId, channelSkuCode, orderId }, conn) {
  await conn.query(
    `INSERT INTO unmapped_skus (channel_id, channel_sku_code, order_id, status)
     VALUES (?, ?, ?, 'pending')`,
    [channelId, channelSkuCode, orderId],
  );
}

export async function ignoreSingleUnmappedSku(id, conn) {
  await conn.query(
    `UPDATE unmapped_skus SET status = 'ignored', resolved_at = UTC_TIMESTAMP() WHERE id = ?`,
    [id],
  );
  return findUnmappedById(id, conn);
}
