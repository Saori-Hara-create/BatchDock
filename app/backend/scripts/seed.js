import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import mysql from 'mysql2/promise';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

export async function runSeed({ database = process.env.DB_NAME || 'batchdock' } = {}) {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database,
    timezone: 'Z',
    allowPublicKeyRetrieval: true,
  });

  try {
    await conn.beginTransaction();

    // 1. Seed users (owner1, staff1, staff_cu locked)
    const ownerHash = await bcrypt.hash('owner123', 10);
    const staffHash = await bcrypt.hash('staff123', 10);

    await conn.query(
      `INSERT INTO users (username, email, password_hash, role, full_name, is_active)
       VALUES
         ('owner1', 'owner1@batchdock.vn', ?, 'owner', 'Trịnh Văn Chinh', 1),
         ('staff1', 'staff1@batchdock.vn', ?, 'staff', 'Trần Nhân Viên', 1),
         ('staff_cu', 'staff_cu@batchdock.vn', ?, 'staff', 'Lê Văn Nghỉ Việc', 0)
       ON DUPLICATE KEY UPDATE
         full_name = VALUES(full_name),
         role = VALUES(role),
         is_active = VALUES(is_active)`,
      [ownerHash, staffHash, staffHash],
    );

    // 2. Seed 3 marketplace channels with fee rates matching docs & mockups
    await conn.query(
      `INSERT INTO channels (code, name, fee_rate, is_active)
       VALUES
         ('shopee', 'Shopee', 6.50, 1),
         ('lazada', 'Lazada', 5.00, 1),
         ('tiktok', 'TikTok Shop', 6.00, 1)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         fee_rate = VALUES(fee_rate),
         is_active = VALUES(is_active)`,
    );

    const [channelRows] = await conn.query('SELECT id, code FROM channels');
    const channelByCode = Object.fromEntries(channelRows.map((c) => [c.code, c.id]));

    // 3. Seed core products
    const seedProducts = [
      {
        name: 'Áo thun basic',
        description: 'Áo thun cotton 100% co giãn 4 chiều',
        category: 'Áo',
        variants: [
          {
            sku: 'AT-001-RED-M',
            variant_name: 'Đỏ - M',
            attributes_json: { color: 'Đỏ', size: 'M' },
            sale_price: 150000,
            cost_price: 80000,
            initial_stock: 10,
          },
          {
            sku: 'AT-001-BLK-L',
            variant_name: 'Đen - L',
            attributes_json: { color: 'Đen', size: 'L' },
            sale_price: 150000,
            cost_price: 80000,
            initial_stock: 15,
          },
        ],
      },
      {
        name: 'Quần jean slim',
        description: 'Quần jean nam dáng slim-fit co giãn nhẹ',
        category: 'Quần',
        variants: [
          {
            sku: 'QJ-002-BLUE-L',
            variant_name: 'Xanh - L',
            attributes_json: { color: 'Xanh', size: 'L' },
            sale_price: 350000,
            cost_price: 210000,
            initial_stock: 20,
          },
        ],
      },
      {
        name: 'Áo polo trắng',
        description: 'Áo polo cổ bẻ vải cá sấu thoáng mát',
        category: 'Áo',
        variants: [
          {
            sku: 'AT-003-WHITE-S',
            variant_name: 'Trắng - S',
            attributes_json: { color: 'Trắng', size: 'S' },
            sale_price: 200000,
            cost_price: 120000,
            initial_stock: 12,
          },
        ],
      },
    ];

    const variantBySku = {};
    for (const p of seedProducts) {
      const [existingProd] = await conn.query(
        'SELECT id FROM products WHERE name = ? LIMIT 1',
        [p.name],
      );
      let productId;
      if (existingProd.length > 0) {
        productId = existingProd[0].id;
      } else {
        const [ins] = await conn.query(
          'INSERT INTO products (name, description, category, is_active) VALUES (?, ?, ?, 1)',
          [p.name, p.description, p.category],
        );
        productId = ins.insertId;
      }

      for (const v of p.variants) {
        const [existingVar] = await conn.query(
          'SELECT id FROM product_variants WHERE sku = ? LIMIT 1',
          [v.sku],
        );
        let variantId;
        if (existingVar.length > 0) {
          variantId = existingVar[0].id;
        } else {
          const [insV] = await conn.query(
            `INSERT INTO product_variants
               (product_id, sku, variant_name, attributes_json, sale_price, cost_price, is_active)
             VALUES (?, ?, ?, ?, ?, ?, 1)`,
            [
              productId,
              v.sku,
              v.variant_name,
              JSON.stringify(v.attributes_json),
              v.sale_price,
              v.cost_price,
            ],
          );
          variantId = insV.insertId;
        }
        variantBySku[v.sku] = variantId;

        await conn.query(
          `INSERT INTO inventory (variant_id, on_hand, reserved)
           VALUES (?, ?, 0)
           ON DUPLICATE KEY UPDATE variant_id = variant_id`,
          [variantId, v.initial_stock],
        );
      }
    }

    // 4. Seed 1:N SKU mappings matching sample-payloads.md
    // Intentionally leave TT-AT-003-WHITE-S unmapped so TikTok simulator exercises unmapped_skus!
    const seedMappings = [
      { channel: 'shopee', code: 'SP-AT-001-RED-M', sku: 'AT-001-RED-M' },
      { channel: 'lazada', code: 'LZ-AT-001-RED-M', sku: 'AT-001-RED-M' },
      { channel: 'shopee', code: 'SP-QJ-002-BLUE-L', sku: 'QJ-002-BLUE-L' },
      { channel: 'tiktok', code: 'TT-QJ-002-BLUE-L', sku: 'QJ-002-BLUE-L' },
    ];

    for (const m of seedMappings) {
      await conn.query(
        `INSERT INTO sku_channel_mappings (variant_id, channel_id, channel_sku_code, is_active)
         VALUES (?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE
           variant_id = VALUES(variant_id),
           is_active = 1`,
        [variantBySku[m.sku], channelByCode[m.channel], m.code],
      );
    }

    await conn.commit();
    return {
      database,
      users: 3,
      channels: Object.keys(channelByCode).length,
      variants: Object.keys(variantBySku).length,
      mappings: seedMappings.length,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    await conn.end();
  }
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  const useTestDb = process.argv.includes('--test');
  const targetDb = useTestDb
    ? process.env.DB_TEST_NAME || 'batchdock_test'
    : process.env.DB_NAME || 'batchdock';

  runSeed({ database: targetDb })
    .then((summary) => {
      console.log('[seed] Completed:', summary);
      process.exit(0);
    })
    .catch((err) => {
      console.error('[seed] Failed:', err.message);
      process.exit(1);
    });
}
