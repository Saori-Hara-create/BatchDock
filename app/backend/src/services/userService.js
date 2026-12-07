import bcrypt from 'bcryptjs';
import { AppError } from '../utils/errors.js';
import {
  buildPaginationMeta,
  parsePagination,
  parsePositiveIntId,
  requireNonEmptyString,
} from '../utils/validators.js';
import {
  createUser,
  findUserById,
  listUsers,
  softDeleteUser,
  updateUser,
} from '../repositories/userRepository.js';

function validateEmail(email) {
  const clean = requireNonEmptyString(email, 'email').toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Email không đúng định dạng');
  }
  return clean;
}

function validateRole(role) {
  if (!['owner', 'staff'].includes(role)) {
    throw new AppError(400, 'VALIDATION_ERROR', "Vai trò phải là 'owner' hoặc 'staff'");
  }
  return role;
}

function mapDuplicateUserError(err) {
  if (err?.code === 'ER_DUP_ENTRY') {
    if (String(err.message).includes('uq_users_email')) {
      throw new AppError(409, 'DUPLICATE_EMAIL', 'Email đã được sử dụng bởi tài khoản khác');
    }
    throw new AppError(409, 'DUPLICATE_USERNAME', 'Tên đăng nhập đã tồn tại');
  }
  throw err;
}

export async function getUsers(query) {
  const { page, limit, offset } = parsePagination(query);
  const { rows, total } = await listUsers({
    search: query.search?.trim() || '',
    role: query.role?.trim() || '',
    isActive: query.is_active,
    limit,
    offset,
  });
  return { rows, pagination: buildPaginationMeta(page, limit, total) };
}

export async function addUser(body) {
  const username = requireNonEmptyString(body.username, 'username');
  const email = validateEmail(body.email);
  const password = requireNonEmptyString(body.password, 'password');
  if (password.length < 6) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Mật khẩu tối thiểu 6 ký tự');
  }
  const role = validateRole(body.role || 'staff');
  const fullName = requireNonEmptyString(body.full_name, 'full_name');
  const passwordHash = await bcrypt.hash(password, 10);

  try {
    return await createUser({ username, email, passwordHash, role, fullName });
  } catch (err) {
    mapDuplicateUserError(err);
  }
}

export async function editUser(rawId, body) {
  const id = parsePositiveIntId(rawId, 'id');
  const existing = await findUserById(id);
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy tài khoản nhân viên');
  }

  const fields = {};
  if (body.username !== undefined) fields.username = requireNonEmptyString(body.username, 'username');
  if (body.email !== undefined) fields.email = validateEmail(body.email);
  if (body.full_name !== undefined) fields.fullName = requireNonEmptyString(body.full_name, 'full_name');
  if (body.role !== undefined) fields.role = validateRole(body.role);
  if (body.is_active !== undefined) fields.isActive = body.is_active ? 1 : 0;
  if (body.password !== undefined && body.password !== '') {
    const pwd = requireNonEmptyString(body.password, 'password');
    if (pwd.length < 6) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Mật khẩu tối thiểu 6 ký tự');
    }
    fields.passwordHash = await bcrypt.hash(pwd, 10);
  }

  try {
    return await updateUser(id, fields);
  } catch (err) {
    mapDuplicateUserError(err);
  }
}

export async function removeUser(rawId, currentUserId) {
  const id = parsePositiveIntId(rawId, 'id');
  const existing = await findUserById(id);
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy tài khoản nhân viên');
  }
  if (id === currentUserId) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Không thể tự khóa tài khoản đang đăng nhập');
  }
  return softDeleteUser(id);
}
