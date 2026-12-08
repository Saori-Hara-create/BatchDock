import { AppError } from '../utils/errors.js';
import { normalizeShopeePayload } from './shopeeAdapter.js';
import { normalizeLazadaPayload } from './lazadaAdapter.js';
import { normalizeTiktokPayload } from './tiktokAdapter.js';

const ADAPTERS = {
  shopee: normalizeShopeePayload,
  lazada: normalizeLazadaPayload,
  tiktok: normalizeTiktokPayload,
};

export function isAdapterSupported(channelCode) {
  return Boolean(ADAPTERS[String(channelCode || '').toLowerCase()]);
}

export function normalizeWebhookPayload(channelCode, payload) {
  const fn = ADAPTERS[channelCode];
  if (!fn) {
    throw new AppError(404, 'NOT_FOUND', `Không có adapter cho kênh '${channelCode}'`);
  }
  return fn(payload);
}
