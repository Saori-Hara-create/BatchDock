export class AppError extends Error {
  constructor(status, errorCode, message) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.errorCode = errorCode;
  }
}

export function ok(res, data, message = 'Success', status = 200, pagination = undefined) {
  const payload = { success: true, message, data };
  if (pagination) {
    payload.pagination = pagination;
  }
  return res.status(status).json(payload);
}

export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
