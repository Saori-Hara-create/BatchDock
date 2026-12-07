import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';
import { ModalDialog } from '../components/ModalDialog.jsx';

export function UsersPage({ currentUser }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState({
    username: '',
    full_name: '',
    email: '',
    password: '',
    role: 'staff',
  });

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/users?limit=50');
      setUsers(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser.role === 'owner') loadUsers();
  }, [currentUser.role, loadUsers]);

  if (currentUser.role !== 'owner') {
    return (
      <div className="alert alert-danger" role="alert">
        <strong>403 FORBIDDEN_ROLE (G1):</strong> Chỉ Chủ cửa hàng (Owner) mới được quản lý tài khoản nhân viên.
      </div>
    );
  }

  function openCreateModal() {
    setEditingUser(null);
    setForm({ username: '', full_name: '', email: '', password: '', role: 'staff' });
    setModalOpen(true);
  }

  function openEditModal(u) {
    setEditingUser(u);
    setForm({
      username: u.username,
      full_name: u.full_name,
      email: u.email,
      password: '',
      role: u.role,
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      if (editingUser) {
        const body = {
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          role: form.role,
        };
        if (form.password.trim()) body.password = form.password;
        await apiRequest(`/users/${editingUser.id}`, { method: 'PUT', body });
        setNotice(`Đã cập nhật tài khoản ${editingUser.username}.`);
      } else {
        await apiRequest('/users', { method: 'POST', body: form });
        setNotice('Đã tạo tài khoản nhân viên mới.');
      }
      setModalOpen(false);
      await loadUsers();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleActive(u) {
    setError('');
    setNotice('');
    try {
      if (u.is_active) {
        await apiRequest(`/users/${u.id}`, { method: 'DELETE' });
        setNotice(`Đã khóa mềm tài khoản ${u.username}.`);
      } else {
        await apiRequest(`/users/${u.id}`, { method: 'PUT', body: { is_active: true } });
        setNotice(`Đã mở khóa tài khoản ${u.username}.`);
      }
      await loadUsers();
    } catch (err) {
      setError(err.message);
    }
  }

  const activeCount = users.filter((u) => u.is_active).length;

  return (
    <>
      <div className="kpi-grid">
        <div className="card">
          <div className="kpi-label">Tổng tài khoản</div>
          <div className="kpi-val">{users.length}</div>
          <div className="kpi-sub">Bảng users</div>
        </div>
        <div className="card">
          <div className="kpi-label">Đang hoạt động</div>
          <div className="kpi-val" style={{ color: 'var(--success-text)' }}>
            {activeCount}
          </div>
          <div className="kpi-sub">is_active = 1</div>
        </div>
        <div className="card">
          <div className="kpi-label">Đã khóa mềm</div>
          <div className="kpi-val" style={{ color: 'var(--danger-text)' }}>
            {users.length - activeCount}
          </div>
          <div className="kpi-sub">Giữ nguyên lịch sử cũ</div>
        </div>
        <div className="card">
          <div className="kpi-label">Xác thực</div>
          <div className="kpi-val" style={{ fontSize: 17 }}>
            bcrypt + JWT
          </div>
          <div className="kpi-sub">NFR-01</div>
        </div>
      </div>

      {error ? <div className="alert alert-danger">{error}</div> : null}
      {notice ? <div className="alert alert-success">{notice}</div> : null}

      <div className="card">
        <div className="sec-head">
          <div>
            <h2 className="sec-title">Quản lý tài khoản nhân viên (UC-02 · Chỉ Chủ cửa hàng)</h2>
            <div className="sec-sub">Khóa mềm is_active = 0 không làm mất lịch sử xử lý đơn và kho</div>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
            + Thêm nhân viên
          </button>
        </div>

        <div tabIndex={0} role="region" aria-label="Danh sách tài khoản nhân viên" className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Tên đăng nhập</th>
                <th>Họ và tên</th>
                <th>Email</th>
                <th>Vai trò</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6}>Đang tải danh sách tài khoản...</td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id}>
                    <th className="mono">{u.username}</th>
                    <td>{u.full_name}</td>
                    <td className="mono">{u.email}</td>
                    <td>
                      <span className={`badge ${u.role === 'owner' ? 'b-info' : 'b-neutral'}`}>{u.role}</span>
                    </td>
                    <td>
                      <span className={`badge ${u.is_active ? 'b-success' : 'b-danger'}`}>
                        {u.is_active ? 'Đang hoạt động' : 'Đã khóa (0)'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEditModal(u)}
                        >
                          Sửa
                        </button>
                        {u.id !== currentUser.id ? (
                          <button
                            type="button"
                            className={`btn btn-sm ${u.is_active ? 'btn-danger-outline' : 'btn-secondary'}`}
                            onClick={() => handleToggleActive(u)}
                          >
                            {u.is_active ? 'Khóa mềm' : 'Mở khóa'}
                          </button>
                        ) : (
                          <span className="sec-sub">Đang đăng nhập</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ModalDialog
        open={modalOpen}
        title={editingUser ? `Cập nhật tài khoản: ${editingUser.username}` : 'Tạo tài khoản nhân viên mới (UC-02)'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave}>
          <div className="dlg-body">
            <div className="field">
              <label htmlFor="u-username">Tên đăng nhập</label>
              <input
                id="u-username"
                className="input mono"
                required
                disabled={Boolean(editingUser)}
                autoFocus={!editingUser}
                aria-invalid="false"
                data-error="u-username-err"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
              />
              <span id="u-username-err" className="field-error">
                Bắt buộc nhập tên đăng nhập.
              </span>
            </div>
            <div className="field">
              <label htmlFor="u-fullname">Họ và tên</label>
              <input
                id="u-fullname"
                className="input"
                required
                autoFocus={Boolean(editingUser)}
                aria-invalid="false"
                data-error="u-fullname-err"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              />
              <span id="u-fullname-err" className="field-error">
                Bắt buộc nhập họ và tên.
              </span>
            </div>
            <div className="field">
              <label htmlFor="u-email">Email</label>
              <input
                id="u-email"
                className="input"
                type="email"
                required
                aria-invalid="false"
                data-error="u-email-err"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              <span id="u-email-err" className="field-error">
                Vui lòng nhập email hợp lệ.
              </span>
            </div>
            <div className="field">
              <label htmlFor="u-password">
                {editingUser ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu (tối thiểu 6 ký tự)'}
              </label>
              <input
                id="u-password"
                className="input"
                type="password"
                minLength={editingUser ? undefined : 6}
                required={!editingUser}
                aria-invalid="false"
                data-error="u-password-err"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <span id="u-password-err" className="field-error">
                Mật khẩu phải từ 6 ký tự trở lên.
              </span>
            </div>
            <div className="field">
              <label htmlFor="u-role">Vai trò</label>
              <select
                id="u-role"
                className="select"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                <option value="staff">staff (Nhân viên)</option>
                <option value="owner">owner (Chủ cửa hàng)</option>
              </select>
            </div>
          </div>
          <div className="dlg-foot">
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              {editingUser ? 'Lưu thay đổi' : 'Tạo tài khoản'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </>
  );
}
