import { AppError } from '../utils/errors.js';

export function notFoundHandler(_req, _res, next) {
  next(new AppError(404, 'NOT_FOUND', 'Không tìm thấy endpoint yêu cầu'));
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      success: false,
      message: err.message,
      error_code: err.errorCode,
    });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Dữ liệu JSON không hợp lệ',
      error_code: 'VALIDATION_ERROR',
    });
  }

  // Never leak stack traces or raw SQL to clients (NFR-01)
  if (process.env.NODE_ENV !== 'test') {
    console.error('[INTERNAL_ERROR]', err);
  }
  return res.status(500).json({
    success: false,
    message: 'Lỗi hệ thống nội bộ, vui lòng thử lại sau',
    error_code: 'INTERNAL_ERROR',
  });
}
