import { ok } from '../utils/errors.js';
import { login } from '../services/authService.js';

export async function loginController(req, res) {
  const result = await login(req.body || {});
  return ok(res, result, 'Đăng nhập thành công');
}

export async function meController(req, res) {
  return ok(res, req.user, 'Thông tin phiên đăng nhập hiện tại');
}
