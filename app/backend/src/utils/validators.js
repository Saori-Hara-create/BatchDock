import { AppError } from './errors.js';

export function parsePagination(query) {
  const page = Math.max(1, Number.parseInt(query.page || '1', 10) || 1);
  const rawLimit = Number.parseInt(query.limit || '20', 10) || 20;
  const limit = Math.min(100, Math.max(1, rawLimit));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

export function buildPaginationMeta(page, limit, total) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export function parsePositiveIntId(raw, fieldName = 'id') {
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) {
    throw new AppError(400, 'VALIDATION_ERROR', `Trường ${fieldName} phải là số nguyên dương`);
  }
  return n;
}

export function requireNonEmptyString(val, fieldName) {
  if (typeof val !== 'string' || val.trim().length === 0) {
    throw new AppError(400, 'VALIDATION_ERROR', `Trường ${fieldName} không được để trống`);
  }
  return val.trim();
}

export function parseNonNegativeNumber(val, fieldName) {
  if (val === undefined || val === null || val === '') {
    throw new AppError(400, 'VALIDATION_ERROR', `Thiếu trường bắt buộc ${fieldName}`);
  }
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) {
    throw new AppError(400, 'VALIDATION_ERROR', `Trường ${fieldName} phải là số không âm`);
  }
  return n;
}

export function parseFeeRate(val) {
  if (val === undefined || val === null || val === '') {
    throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu tỷ lệ phí sàn fee_rate');
  }
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0 || n > 100) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Tỷ lệ phí sàn fee_rate phải nằm trong [0, 100]');
  }
  return Math.round(n * 100) / 100;
}

export function toMysqlUtc(dateInput) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Định dạng thời gian không hợp lệ');
  }
  const pad = (n) => String(n).padStart(2, '0');
  return (
    `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ` +
    `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`
  );
}

export function parseDateRangeBound(dateStr, isEnd = false) {
  if (!dateStr) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Ngày lọc phải có định dạng YYYY-MM-DD');
  }
  // Convert Vietnam calendar day (UTC+7) to UTC boundary
  const suffix = isEnd ? 'T23:59:59+07:00' : 'T00:00:00+07:00';
  return toMysqlUtc(new Date(`${dateStr}${suffix}`));
}
