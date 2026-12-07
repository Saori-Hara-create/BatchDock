import { getPool } from '../config/db.js';

export async function listChannels(conn = getPool()) {
  const [rows] = await conn.query(
    'SELECT id, code, name, fee_rate, is_active, created_at, updated_at FROM channels ORDER BY id ASC',
  );
  return rows;
}

export async function findChannelById(id, conn = getPool()) {
  const [rows] = await conn.query(
    'SELECT id, code, name, fee_rate, is_active, created_at, updated_at FROM channels WHERE id = ? LIMIT 1',
    [id],
  );
  return rows[0] || null;
}

export async function findChannelByCode(code, conn = getPool()) {
  const [rows] = await conn.query(
    'SELECT id, code, name, fee_rate, is_active, created_at, updated_at FROM channels WHERE code = ? LIMIT 1',
    [code],
  );
  return rows[0] || null;
}

export async function createChannel({ code, name, feeRate }, conn = getPool()) {
  const [res] = await conn.query(
    'INSERT INTO channels (code, name, fee_rate, is_active) VALUES (?, ?, ?, 1)',
    [code, name, feeRate],
  );
  return findChannelById(res.insertId, conn);
}

export async function updateChannel(id, fields, conn = getPool()) {
  const sets = [];
  const params = [];
  if (fields.name !== undefined) {
    sets.push('name = ?');
    params.push(fields.name);
  }
  if (fields.feeRate !== undefined) {
    sets.push('fee_rate = ?');
    params.push(fields.feeRate);
  }
  if (fields.isActive !== undefined) {
    sets.push('is_active = ?');
    params.push(fields.isActive ? 1 : 0);
  }
  if (sets.length === 0) return findChannelById(id, conn);
  params.push(id);
  await conn.query(`UPDATE channels SET ${sets.join(', ')} WHERE id = ?`, params);
  return findChannelById(id, conn);
}
