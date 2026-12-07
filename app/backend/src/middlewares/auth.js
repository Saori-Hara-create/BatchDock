import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { findUserById } from '../repositories/userRepository.js';

export async function requireAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      throw new AppError(401, 'AUTH_TOKEN_REQUIRED', 'Yêu cầu đăng nhập (thiếu Bearer Token)');
    }
    const token = header.slice(7).trim();
    if (!token) {
      throw new AppError(401, 'AUTH_TOKEN_REQUIRED', 'Yêu cầu đăng nhập (token rỗng)');
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwt.secret);
    } catch {
      throw new AppError(401, 'AUTH_TOKEN_INVALID', 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn');
    }

    const user = await findUserById(decoded.sub);
    if (!user) {
      throw new AppError(401, 'AUTH_TOKEN_INVALID', 'Tài khoản phiên đăng nhập không tồn tại');
    }
    if (!user.is_active) {
      throw new AppError(401, 'AUTH_ACCOUNT_DISABLED', 'Tài khoản đã bị vô hiệu hóa');
    }

    req.user = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      full_name: user.full_name,
    };
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'AUTH_TOKEN_REQUIRED', 'Yêu cầu đăng nhập'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(403, 'FORBIDDEN_ROLE', 'Tài khoản không có quyền thực hiện thao tác này'),
      );
    }
    return next();
  };
}

export function requireWebhookKey(req, _res, next) {
  const channel = String(req.params.channel || '').toLowerCase();
  const expectedKey = env.webhookKeys[channel];
  if (!expectedKey) {
    return next(new AppError(404, 'NOT_FOUND', `Kênh webhook '${channel}' không được hỗ trợ`));
  }
  const providedKey = req.headers['x-webhook-key'];
  if (!providedKey || providedKey !== expectedKey) {
    return next(
      new AppError(401, 'WEBHOOK_KEY_INVALID', 'Thiếu hoặc sai khóa xác thực X-Webhook-Key'),
    );
  }
  req.webhookChannelCode = channel;
  return next();
}
