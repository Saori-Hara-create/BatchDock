import { env } from '../config/env.js';
import { isAdapterSupported } from '../adapters/index.js';
import { AppError } from '../utils/errors.js';
import {
  parseFeeRate,
  parsePositiveIntId,
  requireNonEmptyString,
} from '../utils/validators.js';
import {
  createChannel,
  findChannelById,
  listChannels,
  updateChannel,
} from '../repositories/channelRepository.js';

const CHANNEL_CODE_REGEX = /^[a-z0-9][a-z0-9_-]{1,29}$/;

function formatChannel(row) {
  if (!row) return null;
  const code = String(row.code || '').toLowerCase();
  return {
    ...row,
    webhook_endpoint: `/api/webhook/${code}`,
    adapter_supported: isAdapterSupported(code),
    webhook_key_configured: Boolean(env.webhookKeys[code]),
  };
}

export async function getChannels() {
  const rows = await listChannels();
  return rows.map(formatChannel);
}

export async function addChannel(body) {
  const code = requireNonEmptyString(body.code, 'code').toLowerCase();
  if (!CHANNEL_CODE_REGEX.test(code)) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      "Mã kênh (code) chỉ gồm chữ thường, số, '-' hoặc '_', dài 2–30 ký tự (ví dụ: tiki, sendo)",
    );
  }
  const name = requireNonEmptyString(body.name, 'name');
  const feeRate = parseFeeRate(body.fee_rate ?? 0);

  try {
    const created = await createChannel({ code, name, feeRate });
    return formatChannel(created);
  } catch (err) {
    if (err?.code === 'ER_DUP_ENTRY') {
      throw new AppError(409, 'DUPLICATE_CHANNEL_CODE', `Mã kênh '${code}' đã tồn tại`);
    }
    throw err;
  }
}

export async function editChannel(rawId, body) {
  const id = parsePositiveIntId(rawId, 'id');
  const existing = await findChannelById(id);
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy kênh bán');
  }
  const fields = {};
  if (body.name !== undefined) fields.name = requireNonEmptyString(body.name, 'name');
  if (body.fee_rate !== undefined) fields.feeRate = parseFeeRate(body.fee_rate);
  if (body.is_active !== undefined) fields.isActive = Boolean(body.is_active);
  const updated = await updateChannel(id, fields);
  return formatChannel(updated);
}
