import { ok } from '../utils/errors.js';
import { addUser, editUser, getUsers, removeUser } from '../services/userService.js';

export async function listUsersController(req, res) {
  const { rows, pagination } = await getUsers(req.query);
  return ok(res, rows, 'Danh sách tài khoản', 200, pagination);
}

export async function createUserController(req, res) {
  const user = await addUser(req.body || {});
  return ok(res, user, 'Tạo tài khoản nhân viên thành công', 201);
}

export async function updateUserController(req, res) {
  const user = await editUser(req.params.id, req.body || {});
  return ok(res, user, 'Cập nhật tài khoản thành công');
}

export async function deleteUserController(req, res) {
  const user = await removeUser(req.params.id, req.user.id);
  return ok(res, user, 'Đã vô hiệu hóa tài khoản nhân viên');
}
