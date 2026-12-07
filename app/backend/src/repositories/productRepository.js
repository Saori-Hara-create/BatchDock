import { getPool } from '../config/db.js';

export async function listProducts({ search, category, includeInactive, limit, offset }, conn = getPool()) {
  const conditions = [];
  const params = [];

  if (!includeInactive) {
    conditions.push('p.is_active = 1');
  }
  if (category) {
    conditions.push('p.category = ?');
    params.push(category);
  }
  if (search) {
    conditions.push(
      '(p.name LIKE ? OR EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND (pv.sku LIKE ? OR pv.variant_name LIKE ?)))',
    );
    const like = `%${search}%`;
    params.push(like, like, like);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [[{ total }]] = await conn.query(`SELECT COUNT(*) AS total FROM products p ${where}`, params);
  const [rows] = await conn.query(
    `SELECT p.id, p.name, p.description, p.category, p.image_url, p.is_active, p.created_at, p.updated_at,
            (SELECT COUNT(*) FROM product_variants pv WHERE pv.product_id = p.id AND pv.is_active = 1) AS variant_count
     FROM products p
     ${where}
     ORDER BY p.id ASC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  return { rows, total };
}

export async function findProductById(id, conn = getPool()) {
  const [rows] = await conn.query(
    'SELECT id, name, description, category, image_url, is_active, created_at, updated_at FROM products WHERE id = ? LIMIT 1',
    [id],
  );
  return rows[0] || null;
}

export async function createProduct({ name, description, category, imageUrl }, conn = getPool()) {
  const [res] = await conn.query(
    'INSERT INTO products (name, description, category, image_url, is_active) VALUES (?, ?, ?, ?, 1)',
    [name, description ?? null, category ?? null, imageUrl ?? null],
  );
  return findProductById(res.insertId, conn);
}

export async function updateProduct(id, fields, conn = getPool()) {
  const sets = [];
  const params = [];
  const map = {
    name: 'name',
    description: 'description',
    category: 'category',
    imageUrl: 'image_url',
    isActive: 'is_active',
  };
  for (const [k, col] of Object.entries(map)) {
    if (fields[k] !== undefined) {
      sets.push(`${col} = ?`);
      params.push(fields[k]);
    }
  }
  if (sets.length === 0) return findProductById(id, conn);
  params.push(id);
  await conn.query(`UPDATE products SET ${sets.join(', ')} WHERE id = ?`, params);
  return findProductById(id, conn);
}

export async function softDeleteProduct(id, conn = getPool()) {
  await conn.query('UPDATE products SET is_active = 0 WHERE id = ?', [id]);
  return findProductById(id, conn);
}

export async function listVariantsByProductId(productId, conn = getPool()) {
  const [rows] = await conn.query(
    `SELECT pv.id, pv.product_id, pv.sku, pv.variant_name, pv.attributes_json,
            pv.sale_price, pv.cost_price, pv.is_active, pv.created_at, pv.updated_at,
            COALESCE(i.on_hand, 0) AS on_hand,
            COALESCE(i.reserved, 0) AS reserved,
            COALESCE(i.available, 0) AS available
     FROM product_variants pv
     LEFT JOIN inventory i ON i.variant_id = pv.id
     WHERE pv.product_id = ?
     ORDER BY pv.id ASC`,
    [productId],
  );
  return rows;
}

export async function findVariantById(id, conn = getPool()) {
  const [rows] = await conn.query(
    `SELECT pv.id, pv.product_id, pv.sku, pv.variant_name, pv.attributes_json,
            pv.sale_price, pv.cost_price, pv.is_active, pv.created_at, pv.updated_at,
            COALESCE(i.on_hand, 0) AS on_hand,
            COALESCE(i.reserved, 0) AS reserved,
            COALESCE(i.available, 0) AS available
     FROM product_variants pv
     LEFT JOIN inventory i ON i.variant_id = pv.id
     WHERE pv.id = ?
     LIMIT 1`,
    [id],
  );
  return rows[0] || null;
}

export async function createVariantWithInventory(
  { productId, sku, variantName, attributesJson, salePrice, costPrice },
  conn,
) {
  const [res] = await conn.query(
    `INSERT INTO product_variants
       (product_id, sku, variant_name, attributes_json, sale_price, cost_price, is_active)
     VALUES (?, ?, ?, ?, ?, ?, 1)`,
    [
      productId,
      sku,
      variantName,
      attributesJson !== undefined && attributesJson !== null
        ? JSON.stringify(attributesJson)
        : null,
      salePrice,
      costPrice,
    ],
  );
  const variantId = res.insertId;
  await conn.query('INSERT INTO inventory (variant_id, on_hand, reserved) VALUES (?, 0, 0)', [
    variantId,
  ]);
  return findVariantById(variantId, conn);
}

export async function updateVariant(id, fields, conn = getPool()) {
  const sets = [];
  const params = [];
  const map = {
    sku: 'sku',
    variantName: 'variant_name',
    salePrice: 'sale_price',
    costPrice: 'cost_price',
    isActive: 'is_active',
  };
  for (const [k, col] of Object.entries(map)) {
    if (fields[k] !== undefined) {
      sets.push(`${col} = ?`);
      params.push(fields[k]);
    }
  }
  if (fields.attributesJson !== undefined) {
    sets.push('attributes_json = ?');
    params.push(fields.attributesJson === null ? null : JSON.stringify(fields.attributesJson));
  }
  if (sets.length === 0) return findVariantById(id, conn);
  params.push(id);
  await conn.query(`UPDATE product_variants SET ${sets.join(', ')} WHERE id = ?`, params);
  return findVariantById(id, conn);
}

export async function softDeleteVariant(id, conn = getPool()) {
  await conn.query('UPDATE product_variants SET is_active = 0 WHERE id = ?', [id]);
  return findVariantById(id, conn);
}
