import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  port: Number(process.env.PORT || 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database:
      process.env.NODE_ENV === 'test'
        ? process.env.DB_TEST_NAME || 'batchdock_test'
        : process.env.DB_NAME || 'batchdock',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'batchdock-dev-secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  },
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  webhookKeys: {
    shopee: process.env.WEBHOOK_KEY_SHOPEE || 'shopee-dev-webhook-key-2026',
    lazada: process.env.WEBHOOK_KEY_LAZADA || 'lazada-dev-webhook-key-2026',
    tiktok: process.env.WEBHOOK_KEY_TIKTOK || 'tiktok-dev-webhook-key-2026',
  },
};
