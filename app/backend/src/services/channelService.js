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

export async function getChannels() {
  return listChannels();
}

export async function addChannel(body) {
  const code = requireNonEmptyString(body.code, 'code').toLowerCase();
  const name = requireNonEmptyString(body.name, 'name');
  const feeRate = parseFeeRate(body.fee_rate ?? 0);

  try {
    return await createChannel({ code, name, feeRate });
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
  return updateChannel(id, fields);
}
