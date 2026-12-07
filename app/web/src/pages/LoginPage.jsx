import { useState } from 'react';
import { apiRequest, setStoredToken } from '../services/api.js';

export function LoginPage({ onLoginSuccess }) {
  const [username, setUsername] = useState('owner1');
  const [password, setPassword] = useState('owner123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        auth: false,
        body: { username: username.trim(), password },
      });
      setStoredToken(res.data.token);
      onLoginSuccess(res.data.user);
    } catch (err) {
      setError(`${err.message}${err.errorCode ? ` (${err.errorCode})` : ''}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-shell">
      <div className="login-box">
        <div className="card" style={{ padding: 26 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
            <div className="brand-mark">BD</div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800 }}>BatchDock</div>
              <div className="sec-sub">Quản lý đơn đa kênh &amp; gom đơn xuất kho</div>
            </div>
            <span className="screen-code" style={{ marginLeft: 'auto' }}>
              SCR-WEB-01A
            </span>
          </div>

          <h1 style={{ fontSize: 17, margin: '0 0 14px' }}>Đăng nhập Website quản trị (UC-01)</h1>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field">
              <label htmlFor="login-username">Tên đăng nhập</label>
              <input
                id="login-username"
                className="input"
                type="text"
                required
                aria-invalid="false"
                data-error="login-username-err"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
              <span id="login-username-err" className="field-error">
                Vui lòng nhập tên đăng nhập.
              </span>
            </div>

            <div className="field">
              <label htmlFor="login-password">Mật khẩu</label>
              <input
                id="login-password"
                className="input"
                type="password"
                required
                aria-invalid="false"
                data-error="login-password-err"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <span id="login-password-err" className="field-error">
                Vui lòng nhập mật khẩu.
              </span>
            </div>

            {error ? (
              <div className="alert alert-danger" role="alert">
                {error}
              </div>
            ) : null}

            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Đang xác thực...' : 'Đăng nhập vào hệ thống'}
            </button>
          </form>
        </div>

        <div className="alert alert-info">
          <strong>Tài khoản mẫu cục bộ:</strong> Chủ cửa hàng <span className="mono">owner1 / owner123</span> ·
          Nhân viên <span className="mono">staff1 / staff123</span> · Tài khoản khóa mềm{' '}
          <span className="mono">staff_cu / staff123</span>.
        </div>
      </div>
    </main>
  );
}
