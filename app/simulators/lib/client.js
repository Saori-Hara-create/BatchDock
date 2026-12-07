import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadBackendEnv() {
  const envPath = path.resolve(__dirname, '../backend/.env');
  const values = {};
  if (!fs.existsSync(envPath)) return values;
  const raw = fs.readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    values[key] = val;
  }
  return values;
}

const backendEnv = loadBackendEnv();

export const API_BASE_URL = process.env.API_BASE_URL || `http://127.0.0.1:${backendEnv.PORT || 3000}`;

export const WEBHOOK_KEYS = {
  shopee: process.env.WEBHOOK_KEY_SHOPEE || backendEnv.WEBHOOK_KEY_SHOPEE || 'shopee-dev-webhook-key-2026',
  lazada: process.env.WEBHOOK_KEY_LAZADA || backendEnv.WEBHOOK_KEY_LAZADA || 'lazada-dev-webhook-key-2026',
  tiktok: process.env.WEBHOOK_KEY_TIKTOK || backendEnv.WEBHOOK_KEY_TIKTOK || 'tiktok-dev-webhook-key-2026',
};

export async function sendWebhook(channel, payload, label = '') {
  const url = `${API_BASE_URL}/api/webhook/${channel}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Webhook-Key': WEBHOOK_KEYS[channel],
    },
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => ({}));
  const tag = label ? `[${channel}:${label}]` : `[${channel}]`;
  console.log(`${tag} HTTP ${res.status} ->`, JSON.stringify(body));
  return { status: res.status, body };
}
