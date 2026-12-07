const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export function getStoredToken() {
  return localStorage.getItem('batchdock_token') || '';
}

export function setStoredToken(token) {
  if (token) localStorage.setItem('batchdock_token', token);
  else localStorage.removeItem('batchdock_token');
}

export class ApiError extends Error {
  constructor(message, status, errorCode) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errorCode = errorCode;
  }
}

export async function apiRequest(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = getStoredToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'Không thể kết nối tới máy chủ Backend. Vui lòng kiểm tra server đang chạy ở cổng 3000.',
      0,
      'NETWORK_ERROR',
    );
  }

  const payload = await res.json().catch(() => ({}));
  if (!res.ok || payload.success === false) {
    throw new ApiError(
      payload.message || `Yêu cầu thất bại (HTTP ${res.status})`,
      res.status,
      payload.error_code || 'HTTP_ERROR',
    );
  }
  return payload;
}

export function formatVnd(value) {
  if (value === null || value === undefined || value === '') return '—';
  return `${Number(value).toLocaleString('vi-VN')} đ`;
}

export function formatDateTimeVn(isoStr) {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return String(isoStr);
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}
