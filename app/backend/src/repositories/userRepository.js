import { getPool } from '../config/db.js';

export async function findUserByUsername(username, conn = getPool()) {
  const [rows] = await conn.query(
    'SELECT id, username, email, password_hash, role, full_name, is_active, created_at, updated_at FROM users WHERE username = ? LIMIT 1',
    [username],
  );
  return rows[0] || null;
}

export async function findUserById(id, conn = getPool()) {
  const [rows] = await conn.query(
    'SELECT id, username, email, role, full_name, is_active, created_at, updated_at FROM users WHERE id = ? LIMIT 1',
    [id],
  );
  return rows[0] || null;
}

export async function listUsers({ search, role, isActive, limit, offset }, conn = getPool()) {
  const conditions = [];
  const params = [];

  if (search) {
    conditions.push('(username LIKE ? OR full_name LIKE ? OR email LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  if (role) {
    conditions.push('role = ?');
    params.push(role);
  }
  if (isActive !== undefined && isActive !== null && isActive !== '') {
    conditions.push('is_active = ?');
    params.push(Number(isActive) ? 1 : 0);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [[{ total }]] = await conn.query(`SELECT COUNT(*) AS total FROM users ${where}`, params);
  const [rows] = await conn.query(
    `SELECT id, username, email, role, full_name, is_active, created_at, updated_at
     FROM users ${where}
     ORDER BY id ASC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  return { rows, total };
}

export async function createUser({ username, email, passwordHash, role, fullName }, conn = getPool()) {
  const [res] = await conn.query(
    `INSERT INTO users (username, email, password_hash, role, full_name, is_active)
     VALUES (?, ?, ?, ?, ?, 1)`,
    [username, email, passwordHash, role, fullName],
  );
  return findUserById(res.insertId, conn);
}

export async function updateUser(id, fields, conn = getPool()) {
  const sets = [];
  const params = [];
  const map = {
    username: 'username',
    email: 'email',
    passwordHash: 'password_hash',
    role: 'role',
    fullName: 'full_name',
    isActive: 'is_active',
  };
  for (const [k, col] of Object.entries(map)) {
    if (fields[k] !== undefined) {
      sets.push(`${col} = ?`);
      params.push(fields[k]);
    }
  }
  if (sets.length === 0) return findUserById(id, conn);
  params.push(id);
  await conn.query(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, params);
  return findUserById(id, conn);
}

export async function softDeleteUser(id, conn = getPool()) {
  await conn.query('UPDATE users SET is_active = 0 WHERE id = ?', [id]);
  return findUserById(id, conn);
}
