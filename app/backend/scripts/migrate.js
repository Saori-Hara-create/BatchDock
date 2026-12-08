import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

export async function runMigrations({
  database = process.env.DB_NAME || 'batchdock',
  reset = false,
} = {}) {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
    timezone: 'Z',
    allowPublicKeyRetrieval: true,
  });

  try {
    if (reset) {
      await conn.query(`DROP DATABASE IF EXISTS \`${database}\``);
    }
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
    await conn.query(`USE \`${database}\``);

    const schemaPath = path.resolve(__dirname, '../sql/001_init_schema.sql');
    const sql = await fs.readFile(schemaPath, 'utf8');
    await conn.query(sql);

    const [tables] = await conn.query('SHOW TABLES');
    return { database, tableCount: tables.length };
  } finally {
    await conn.end();
  }
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  const reset = process.argv.includes('--reset');
  const useTestDb = process.argv.includes('--test');
  const targetDb = useTestDb
    ? process.env.DB_TEST_NAME || 'batchdock_test'
    : process.env.DB_NAME || 'batchdock';

  runMigrations({ database: targetDb, reset })
    .then(({ database, tableCount }) => {
      console.log(`[migrate] Database "${database}" ready with ${tableCount} tables.`);
      process.exit(0);
    })
    .catch((err) => {
      console.error('[migrate] Failed:', err.message);
      process.exit(1);
    });
}
