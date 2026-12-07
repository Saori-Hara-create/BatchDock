import { useEffect, useState } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from './services/api.js';
import { LoginPage } from './pages/LoginPage.jsx';
import { OrdersPage } from './pages/OrdersPage.jsx';
import { SkuMappingsPage } from './pages/SkuMappingsPage.jsx';
import { ProductsChannelsPage } from './pages/ProductsChannelsPage.jsx';
import { UsersPage } from './pages/UsersPage.jsx';

const SCREENS = {
  orders: { code: 'SCR-WEB-04', title: 'Danh sách Đơn hàng đa kênh & Nhật ký Webhook' },
  sku: { code: 'SCR-WEB-03', title: 'Ánh xạ SKU đa kênh & Xử lý SKU chưa ánh xạ' },
  products: { code: 'SCR-WEB-02', title: 'Sản phẩm, Biến thể SKU & Kênh bán / Phí sàn' },
  users: { code: 'SCR-WEB-01B', title: 'Quản lý tài khoản nhân viên (Chỉ Chủ cửa hàng)' },
};

export function App() {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [apiHealthy, setApiHealthy] = useState(false);
  const [activeScreen, setActiveScreen] = useState('orders');

  useEffect(() => {
    async function bootstrap() {
      try {
        await apiRequest('/health', { auth: false });
        setApiHealthy(true);
      } catch {
        setApiHealthy(false);
      }

      if (getStoredToken()) {
        try {
          const me = await apiRequest('/auth/me');
          setUser(me.data);
        } catch {
          setStoredToken('');
          setUser(null);
        }
      }
      setCheckingSession(false);
    }
    bootstrap();
  }, []);

  function handleLogout() {
    setStoredToken('');
    setUser(null);
    setActiveScreen('orders');
  }

  if (checkingSession) {
    return (
      <main className="login-shell">
        <div className="card">Đang kiểm tra phiên đăng nhập BatchDock...</div>
      </main>
    );
  }

  if (!user) {
    return <LoginPage onLoginSuccess={(u) => setUser(u)} />;
  }

  const meta = SCREENS[activeScreen] || SCREENS.orders;
  const initials = (user.full_name || user.username)
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">BD</div>
          <div>
            <div className="brand-name">BatchDock</div>
            <div className="brand-sub">Web Quản trị · 1 Kho</div>
          </div>
        </div>

        <div className="nav-section">Vận hành đơn &amp; Kho</div>
        <ul className="nav-list">
          <li>
            <button
              type="button"
              className={`nav-btn ${activeScreen === 'orders' ? 'active' : ''}`}
              onClick={() => setActiveScreen('orders')}
            >
              Đơn hàng đa kênh
            </button>
          </li>
          <li>
            <button
              type="button"
              className={`nav-btn ${activeScreen === 'sku' ? 'active' : ''}`}
              onClick={() => setActiveScreen('sku')}
            >
              Ánh xạ SKU
            </button>
          </li>
          <li>
            <button type="button" className="nav-btn" disabled title="Triển khai ở Tuần 8">
              Tồn kho một kho <span className="nav-soon">Tuần 8</span>
            </button>
          </li>
          <li>
            <button type="button" className="nav-btn" disabled title="Triển khai ở Tuần 8">
              Gom đơn &amp; Đợt xuất <span className="nav-soon">Tuần 8</span>
            </button>
          </li>
        </ul>

        <div className="nav-section">Danh mục &amp; Quản trị</div>
        <ul className="nav-list">
          <li>
            <button
              type="button"
              className={`nav-btn ${activeScreen === 'products' ? 'active' : ''}`}
              onClick={() => setActiveScreen('products')}
            >
              Sản phẩm &amp; Kênh bán
            </button>
          </li>
          <li>
            <button type="button" className="nav-btn" disabled title="Triển khai ở Tuần 9">
              Báo cáo &amp; Lợi nhuận <span className="nav-soon">Tuần 9</span>
            </button>
          </li>
          {user.role === 'owner' ? (
            <li>
              <button
                type="button"
                className={`nav-btn ${activeScreen === 'users' ? 'active' : ''}`}
                onClick={() => setActiveScreen('users')}
              >
                Tài khoản nhân viên <span className="nav-lock">Owner</span>
              </button>
            </li>
          ) : null}
        </ul>

        <div className="sidebar-footer">
          <div className="avatar">{initials || 'BD'}</div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user.full_name}
            </div>
            <div style={{ fontSize: 11, color: '#8ad1c2' }}>
              {user.role === 'owner' ? 'Chủ cửa hàng (owner)' : 'Nhân viên (staff)'}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleLogout}
            title="Đăng xuất"
          >
            Thoát
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="page-title-wrap">
            <span className="screen-code">{meta.code}</span>
            <h1 className="page-title">{meta.title}</h1>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className={`badge ${apiHealthy ? 'b-success' : 'b-danger'}`}>
              {apiHealthy ? 'API / MySQL 8.0: Trực tuyến' : 'API ngoại tuyến'}
            </span>
            <span className="badge b-neutral">Múi giờ hiển thị: UTC+7</span>
          </div>
        </header>

        <main className="content">
          {activeScreen === 'orders' ? (
            <OrdersPage currentUser={user} onGoToSku={() => setActiveScreen('sku')} />
          ) : null}
          {activeScreen === 'sku' ? <SkuMappingsPage /> : null}
          {activeScreen === 'products' ? <ProductsChannelsPage currentUser={user} /> : null}
          {activeScreen === 'users' ? <UsersPage currentUser={user} /> : null}
        </main>
      </div>
    </div>
  );
}
