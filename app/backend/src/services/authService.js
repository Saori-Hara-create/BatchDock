import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { requireNonEmptyString } from '../utils/validators.js';
import { findUserByUsername } from '../repositories/userRepository.js';

export async function login({ username, password }) {
  const cleanUser = requireNonEmptyString(username, 'username');
  const cleanPass = requireNonEmptyString(password, 'password');

  const user = await findUserByUsername(cleanUser);
  if (!user) {
    throw new AppError(401, 'AUTH_INVALID_CREDENTIALS', 'Sai tên đăng nhập hoặc mật khẩu');
  }
  if (!user.is_active) {
    throw new AppError(401, 'AUTH_ACCOUNT_DISABLED', 'Tài khoản đã bị vô hiệu hóa');
  }

  const matched = await bcrypt.compare(cleanPass, user.password_hash);
  if (!matched) {
    throw new AppError(401, 'AUTH_INVALID_CREDENTIALS', 'Sai tên đăng nhập hoặc mật khẩu');
  }

  const token = jwt.sign(
    { sub: user.id, username: user.username, role: user.role },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn },
  );

  return {
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      full_name: user.full_name,
    },
  };
}
