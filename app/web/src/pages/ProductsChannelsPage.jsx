import { useCallback, useEffect, useState } from 'react';
import { apiRequest, formatVnd } from '../services/api.js';
import { ModalDialog } from '../components/ModalDialog.jsx';
import { CopyEndpointButton } from '../components/CopyEndpointButton.jsx';

function channelBadgeClass(code) {
  if (code === 'shopee') return 'b-shopee';
  if (code === 'lazada') return 'b-lazada';
  if (code === 'tiktok') return 'b-tiktok';
  return 'b-info';
}

export function ProductsChannelsPage({ currentUser }) {
  const isOwner = currentUser.role === 'owner';
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [channels, setChannels] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProd, setEditingProd] = useState(null);
  const [prodForm, setProdForm] = useState({ name: '', category: '', description: '' });

  const [varModalOpen, setVarModalOpen] = useState(false);
  const [editingVar, setEditingVar] = useState(null);
  const [varForm, setVarForm] = useState({
    sku: '',
    variant_name: '',
    sale_price: '150000',
    cost_price: '80000',
  });

  const [channelModalOpen, setChannelModalOpen] = useState(false);
  const [editingChannel, setEditingChannel] = useState(null);
  const [channelForm, setChannelForm] = useState({ code: '', name: '', fee_rate: '5.00' });
  const [confirmTarget, setConfirmTarget] = useState(null);

  const loadAll = useCallback(async (searchText = '', keepSelectedId = null) => {
    setLoading(true);
    setError('');
    try {
      const qs = searchText ? `?search=${encodeURIComponent(searchText)}&limit=50` : '?limit=50';
      const [prodRes, chanRes] = await Promise.all([
        apiRequest(`/products${qs}`),
        apiRequest('/channels'),
      ]);
      const prodList = prodRes.data || [];
      setProducts(prodList);
      setChannels(chanRes.data || []);

      const targetId =
        keepSelectedId && prodList.some((p) => p.id === keepSelectedId)
          ? keepSelectedId
          : prodList[0]?.id || null;
      if (targetId) {
        const detail = await apiRequest(`/products/${targetId}`);
        setSelectedProduct(detail.data);
      } else {
        setSelectedProduct(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function selectProduct(id) {
    setError('');
    try {
      const detail = await apiRequest(`/products/${id}`);
      setSelectedProduct(detail.data);
    } catch (err) {
      setError(err.message);
    }
  }

  function openCreateProduct() {
    setEditingProd(null);
    setProdForm({ name: '', category: '', description: '' });
    setProdModalOpen(true);
  }

  function openEditProduct(p) {
    setEditingProd(p);
    setProdForm({
      name: p.name || '',
      category: p.category || '',
      description: p.description || '',
    });
    setProdModalOpen(true);
  }

  async function handleSaveProduct(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      if (editingProd) {
        await apiRequest(`/products/${editingProd.id}`, { method: 'PUT', body: prodForm });
        setNotice(`Đã cập nhật sản phẩm "${prodForm.name}".`);
        setProdModalOpen(false);
        await loadAll(search, editingProd.id);
      } else {
        const res = await apiRequest('/products', { method: 'POST', body: prodForm });
        setNotice(`Đã thêm sản phẩm "${res.data.name}".`);
        setProdModalOpen(false);
        await loadAll(search, res.data.id);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleConfirmDisable() {
    if (!confirmTarget) return;
    const { type, item } = confirmTarget;
    setConfirmTarget(null);
    setError('');
    setNotice('');
    try {
      if (type === 'product') {
        await apiRequest(`/products/${item.id}`, { method: 'DELETE' });
        setNotice(`Đã vô hiệu hóa sản phẩm "${item.name}".`);
        await loadAll(search);
      } else if (type === 'variant' && selectedProduct) {
        await apiRequest(`/variants/${item.id}`, { method: 'DELETE' });
        setNotice(`Đã vô hiệu hóa biến thể ${item.sku}.`);
        await selectProduct(selectedProduct.id);
      } else if (type === 'channel-toggle') {
        const nextActive = !item.is_active;
        await apiRequest(`/channels/${item.id}`, {
          method: 'PUT',
          body: { is_active: nextActive },
        });
        setNotice(
          nextActive
            ? `Đã bật lại kênh ${item.name} (tiếp nhận webhook bình thường).`
            : `Đã tạm tắt kênh ${item.name} (chặn tiếp nhận webhook mới).`,
        );
        await loadAll(search, selectedProduct?.id);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  function openCreateVariant() {
    setEditingVar(null);
    setVarForm({ sku: '', variant_name: '', sale_price: '150000', cost_price: '80000' });
    setVarModalOpen(true);
  }

  function openEditVariant(v) {
    setEditingVar(v);
    setVarForm({
      sku: v.sku,
      variant_name: v.variant_name,
      sale_price: String(v.sale_price),
      cost_price: String(v.cost_price ?? 0),
    });
    setVarModalOpen(true);
  }

  async function handleSaveVariant(e) {
    e.preventDefault();
    if (!selectedProduct) return;
    setError('');
    setNotice('');
    try {
      const payload = {
        sku: varForm.sku.trim(),
        variant_name: varForm.variant_name.trim(),
        sale_price: Number(varForm.sale_price),
        cost_price: Number(varForm.cost_price),
      };
      if (editingVar) {
        await apiRequest(`/variants/${editingVar.id}`, { method: 'PUT', body: payload });
        setNotice(`Đã cập nhật biến thể ${payload.sku}.`);
      } else {
        const res = await apiRequest(`/products/${selectedProduct.id}/variants`, {
          method: 'POST',
          body: payload,
        });
        setNotice(`Đã tạo biến thể ${res.data.sku} và tự động khởi tạo tồn kho (0/0/0).`);
      }
      setVarModalOpen(false);
      await selectProduct(selectedProduct.id);
    } catch (err) {
      setError(err.message);
    }
  }

  function openCreateChannel() {
    setEditingChannel(null);
    setChannelForm({ code: '', name: '', fee_rate: '5.00' });
    setChannelModalOpen(true);
  }

  function openEditChannel(c) {
    setEditingChannel(c);
    setChannelForm({
      code: c.code,
      name: c.name,
      fee_rate: String(c.fee_rate),
    });
    setChannelModalOpen(true);
  }

  async function handleSaveChannel(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      if (editingChannel) {
        await apiRequest(`/channels/${editingChannel.id}`, {
          method: 'PUT',
          body: {
            name: channelForm.name.trim(),
            fee_rate: Number(channelForm.fee_rate),
          },
        });
        setNotice(`Đã cập nhật kênh ${channelForm.name.trim()} (phí ${channelForm.fee_rate}%).`);
      } else {
        const res = await apiRequest('/channels', {
          method: 'POST',
          body: {
            code: channelForm.code.trim().toLowerCase(),
            name: channelForm.name.trim(),
            fee_rate: Number(channelForm.fee_rate),
          },
        });
        setNotice(
          `Đã thêm kênh "${res.data.name}" (${res.data.webhook_endpoint}). Gắn adapter và X-Webhook-Key trên server khi cần nhận đơn tự động.`,
        );
      }
      setChannelModalOpen(false);
      await loadAll(search, selectedProduct?.id);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      {error ? <div className="alert alert-danger">{error}</div> : null}
      {notice ? <div className="alert alert-success">{notice}</div> : null}

      <div className="split-2">
        <div className="card">
          <div className="sec-head">
            <div>
              <h2 className="sec-title">Danh mục Sản phẩm &amp; Biến thể SKU nội bộ (UC-03, UC-04)</h2>
              <div className="sec-sub">
                Tạo biến thể mới tự sinh dòng tồn kho 1:1 · {isOwner ? 'Toàn quyền Owner' : 'Chế độ chỉ xem Staff (ẩn giá vốn)'}
              </div>
            </div>
            {isOwner ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={openCreateProduct}>
                + Thêm sản phẩm
              </button>
            ) : null}
          </div>

          <form
            className="filter-bar"
            onSubmit={(e) => {
              e.preventDefault();
              loadAll(search);
            }}
          >
            <div className="filter-left">
              <input
                className="input"
                style={{ width: 250 }}
                type="search"
                placeholder="Tìm theo tên sản phẩm hoặc mã SKU..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button type="submit" className="btn btn-secondary btn-sm">
                Lọc
              </button>
            </div>
          </form>

          <div tabIndex={0} role="region" aria-label="Danh sách sản phẩm" className="table-wrapper" style={{ marginBottom: 14 }}>
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Tên sản phẩm</th>
                  <th>Danh mục</th>
                  <th className="num">Biến thể</th>
                  {isOwner ? <th>Thao tác</th> : <th>Trạng thái</th>}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5}>Đang tải sản phẩm...</td>
                  </tr>
                ) : products.length === 0 ? (
                  <tr>
                    <td colSpan={5}>Chưa có sản phẩm phù hợp bộ lọc.</td>
                  </tr>
                ) : (
                  products.map((p) => (
                    <tr
                      key={p.id}
                      className={selectedProduct?.id === p.id ? 'row-selected' : ''}
                      style={{ cursor: 'pointer' }}
                      onClick={() => selectProduct(p.id)}
                    >
                      <th className="mono">#{p.id}</th>
                      <td>
                        <strong>{p.name}</strong>
                      </td>
                      <td>{p.category || '—'}</td>
                      <td className="num">{p.variant_count}</td>
                      {isOwner ? (
                        <td onClick={(e) => e.stopPropagation()}>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => openEditProduct(p)}
                            >
                              Sửa
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-outline btn-sm"
                              onClick={() => setConfirmTarget({ type: 'product', item: p })}
                            >
                              Ẩn
                            </button>
                          </div>
                        </td>
                      ) : (
                        <td>
                          <span className="badge b-success">Hoạt động</span>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {selectedProduct ? (
            <div>
              <div className="sec-head">
                <div>
                  <h3 className="sec-title">Biến thể của: {selectedProduct.name}</h3>
                  <div className="sec-sub">{selectedProduct.description || 'Không có mô tả'}</div>
                </div>
                {isOwner ? (
                  <button type="button" className="btn btn-primary btn-sm" onClick={openCreateVariant}>
                    + Thêm biến thể SKU
                  </button>
                ) : null}
              </div>

              <div tabIndex={0} role="region" aria-label="Danh sách biến thể" className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>SKU nội bộ</th>
                      <th>Biến thể</th>
                      <th className="num">Giá bán</th>
                      {isOwner ? <th className="num">Giá vốn</th> : null}
                      <th className="num">Khả dụng</th>
                      {isOwner ? <th>Thao tác</th> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedProduct.variants || []).map((v) => (
                      <tr key={v.id}>
                        <th className="mono">{v.sku}</th>
                        <td>
                          {v.variant_name}{' '}
                          {!v.is_active ? <span className="badge b-danger">Đã tắt</span> : null}
                        </td>
                        <td className="num">{formatVnd(v.sale_price)}</td>
                        {isOwner ? <td className="num">{formatVnd(v.cost_price)}</td> : null}
                        <td className="num">
                          <strong>{v.available}</strong>
                        </td>
                        {isOwner ? (
                          <td>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => openEditVariant(v)}
                              >
                                Sửa
                              </button>
                              {v.is_active ? (
                                <button
                                  type="button"
                                  className="btn btn-danger-outline btn-sm"
                                  onClick={() => setConfirmTarget({ type: 'variant', item: v })}
                                >
                                  Tắt
                                </button>
                              ) : null}
                            </div>
                          </td>
                        ) : null}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </div>

        <div className="card">
          <div className="sec-head">
            <div>
              <h2 className="sec-title">Kênh bán &amp; Tích hợp Webhook (UC-05)</h2>
              <div className="sec-sub">Đổi fee_rate không làm thay đổi số liệu đơn đã bàn giao</div>
            </div>
            {isOwner ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={openCreateChannel}>
                + Thêm kênh bán
              </button>
            ) : null}
          </div>

          <div tabIndex={0} role="region" aria-label="Bảng kênh bán, phí sàn và điểm tích hợp webhook" className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Kênh bán</th>
                  <th className="num">Phí sàn</th>
                  <th>Webhook Endpoint &amp; Trạng thái</th>
                  {isOwner ? <th>Thao tác</th> : null}
                </tr>
              </thead>
              <tbody>
                {channels.map((c) => {
                  const endpoint = c.webhook_endpoint || `/api/webhook/${c.code}`;
                  const ready = Boolean(c.is_active) && Boolean(c.adapter_supported) && Boolean(c.webhook_key_configured);
                  return (
                    <tr key={c.id}>
                      <th>
                        <span className={`badge ${channelBadgeClass(c.code)}`}>{c.name}</span>
                        <div className="mono sec-sub" style={{ marginTop: 3 }}>
                          {c.code}
                        </div>
                      </th>
                      <td className="num">
                        <strong>{Number(c.fee_rate).toFixed(2)}%</strong>
                      </td>
                      <td>
                        <div className="endpoint-row">
                          <code className="mono">POST {endpoint}</code>
                          <CopyEndpointButton text={endpoint} channelName={c.name} />
                        </div>
                        <div style={{ marginTop: 4 }}>
                          {!c.is_active ? (
                            <span className="badge b-danger">Tạm tắt · chặn webhook</span>
                          ) : ready ? (
                            <span className="badge b-success">Sẵn sàng nhận webhook</span>
                          ) : (
                            <span className="badge b-warn">Chưa gắn adapter / key</span>
                          )}
                        </div>
                      </td>
                      {isOwner ? (
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => openEditChannel(c)}
                            >
                              Sửa
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm ${c.is_active ? 'btn-danger-outline' : 'btn-secondary'}`}
                              onClick={() => setConfirmTarget({ type: 'channel-toggle', item: c })}
                            >
                              {c.is_active ? 'Tắt' : 'Bật'}
                            </button>
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="alert alert-info" style={{ marginTop: 12 }}>
            Phí sàn hợp lệ <strong>0,00% – 100,00%</strong> (<span className="mono">DECIMAL(5,2)</span>). Khóa xác thực{' '}
            <span className="mono">X-Webhook-Key</span> được bảo vệ trong <span className="mono">.env</span> phía máy chủ
            (<span className="mono">NFR-01</span>); khi mở rộng sàn mới, gắn thêm adapter vào{' '}
            <span className="mono">app/backend/src/adapters/</span>.
          </div>
        </div>
      </div>

      <ModalDialog
        open={prodModalOpen}
        title={editingProd ? `Cập nhật sản phẩm: ${editingProd.name}` : 'Thêm sản phẩm mới (UC-03)'}
        onClose={() => setProdModalOpen(false)}
      >
        <form onSubmit={handleSaveProduct}>
          <div className="dlg-body">
            <div className="field">
              <label htmlFor="p-name">Tên sản phẩm</label>
              <input
                id="p-name"
                className="input"
                required
                autoFocus
                aria-invalid="false"
                data-error="p-name-err"
                value={prodForm.name}
                onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
              />
              <span id="p-name-err" className="field-error">
                Vui lòng nhập tên sản phẩm.
              </span>
            </div>
            <div className="field">
              <label htmlFor="p-cat">Danh mục</label>
              <input
                id="p-cat"
                className="input"
                placeholder="VD: Áo, Quần, Phụ kiện"
                value={prodForm.category}
                onChange={(e) => setProdForm({ ...prodForm, category: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="p-desc">Mô tả</label>
              <input
                id="p-desc"
                className="input"
                value={prodForm.description}
                onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
              />
            </div>
          </div>
          <div className="dlg-foot">
            <button type="button" className="btn btn-secondary" onClick={() => setProdModalOpen(false)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              {editingProd ? 'Lưu thay đổi' : 'Lưu sản phẩm'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={varModalOpen}
        title={
          editingVar
            ? `Cập nhật biến thể: ${editingVar.sku}`
            : `Thêm biến thể cho ${selectedProduct?.name || ''}`
        }
        onClose={() => setVarModalOpen(false)}
      >
        <form onSubmit={handleSaveVariant}>
          <div className="dlg-body">
            <div className="field">
              <label htmlFor="v-sku">Mã SKU nội bộ (duy nhất)</label>
              <input
                id="v-sku"
                className="input mono"
                required
                autoFocus
                aria-invalid="false"
                data-error="v-sku-err"
                placeholder="VD: AT-005-MINT-L"
                value={varForm.sku}
                onChange={(e) => setVarForm({ ...varForm, sku: e.target.value })}
              />
              <span id="v-sku-err" className="field-error">
                Vui lòng nhập mã SKU nội bộ.
              </span>
            </div>
            <div className="field">
              <label htmlFor="v-name">Tên biến thể</label>
              <input
                id="v-name"
                className="input"
                required
                aria-invalid="false"
                data-error="v-name-err"
                placeholder="VD: Xanh Mint - L"
                value={varForm.variant_name}
                onChange={(e) => setVarForm({ ...varForm, variant_name: e.target.value })}
              />
              <span id="v-name-err" className="field-error">
                Vui lòng nhập tên biến thể.
              </span>
            </div>
            <div className="field">
              <label htmlFor="v-sale">Giá bán tham chiếu (VND)</label>
              <input
                id="v-sale"
                className="input num"
                type="number"
                min="0"
                required
                value={varForm.sale_price}
                onChange={(e) => setVarForm({ ...varForm, sale_price: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="v-cost">Giá vốn (VND)</label>
              <input
                id="v-cost"
                className="input num"
                type="number"
                min="0"
                required
                value={varForm.cost_price}
                onChange={(e) => setVarForm({ ...varForm, cost_price: e.target.value })}
              />
            </div>
          </div>
          <div className="dlg-foot">
            <button type="button" className="btn btn-secondary" onClick={() => setVarModalOpen(false)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              {editingVar ? 'Lưu thay đổi' : 'Tạo biến thể'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={channelModalOpen}
        title={editingChannel ? `Cập nhật kênh bán: ${editingChannel.name}` : 'Thêm kênh bán mới (UC-05)'}
        onClose={() => setChannelModalOpen(false)}
      >
        <form onSubmit={handleSaveChannel}>
          <div className="dlg-body">
            <div className="field">
              <label htmlFor="c-code">Mã kênh (code — dùng trong /api/webhook/:code)</label>
              <input
                id="c-code"
                className="input mono"
                required
                disabled={Boolean(editingChannel)}
                autoFocus={!editingChannel}
                pattern="[a-z0-9][a-z0-9_\-]{1,29}"
                placeholder="tiki"
                aria-invalid="false"
                data-error="c-code-err"
                value={channelForm.code}
                onChange={(e) => setChannelForm({ ...channelForm, code: e.target.value.toLowerCase() })}
              />
              <span id="c-code-err" className="field-error">
                Mã kênh gồm 2–30 ký tự chữ thường, số, &quot;-&quot; hoặc &quot;_&quot; (ví dụ: tiki, sendo).
              </span>
            </div>
            <div className="field">
              <label htmlFor="c-name">Tên kênh bán</label>
              <input
                id="c-name"
                className="input"
                required
                autoFocus={Boolean(editingChannel)}
                placeholder="Tiki"
                aria-invalid="false"
                data-error="c-name-err"
                value={channelForm.name}
                onChange={(e) => setChannelForm({ ...channelForm, name: e.target.value })}
              />
              <span id="c-name-err" className="field-error">
                Bắt buộc nhập tên kênh bán.
              </span>
            </div>
            <div className="field">
              <label htmlFor="c-fee">Tỷ lệ phí sàn (%) — từ 0 đến 100</label>
              <input
                id="c-fee"
                className="input num"
                type="number"
                step="0.01"
                min="0"
                max="100"
                required
                aria-invalid="false"
                data-error="c-fee-err"
                value={channelForm.fee_rate}
                onChange={(e) => setChannelForm({ ...channelForm, fee_rate: e.target.value })}
              />
              <span id="c-fee-err" className="field-error">
                Tỷ lệ phí phải nằm trong khoảng 0 đến 100.
              </span>
            </div>
          </div>
          <div className="dlg-foot">
            <button type="button" className="btn btn-secondary" onClick={() => setChannelModalOpen(false)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              {editingChannel ? 'Lưu thay đổi' : 'Tạo kênh bán'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={Boolean(confirmTarget)}
        title={
          confirmTarget?.type === 'product'
            ? 'Xác nhận vô hiệu hóa sản phẩm'
            : confirmTarget?.type === 'variant'
              ? 'Xác nhận tắt biến thể SKU'
              : confirmTarget?.item?.is_active
                ? 'Xác nhận tạm tắt kênh bán'
                : 'Xác nhận bật lại kênh bán'
        }
        onClose={() => setConfirmTarget(null)}
      >
        <div className="dlg-body">
          <p style={{ margin: 0, lineHeight: 1.5 }}>
            {confirmTarget?.type === 'product' ? (
              <>
                Bạn có chắc muốn vô hiệu hóa (ẩn mềm) sản phẩm <strong>{confirmTarget.item.name}</strong>? Dữ liệu
                đơn hàng và lịch sử kho cũ vẫn được giữ nguyên.
              </>
            ) : confirmTarget?.type === 'variant' ? (
              <>
                Bạn có chắc muốn tắt biến thể <strong className="mono">{confirmTarget.item.sku}</strong> (
                {confirmTarget.item.variant_name})? Biến thể đã tắt sẽ không dùng cho ánh xạ mới.
              </>
            ) : confirmTarget?.type === 'channel-toggle' ? (
              confirmTarget.item.is_active ? (
                <>
                  Bạn có chắc muốn tạm tắt kênh <strong>{confirmTarget.item.name}</strong> (
                  <span className="mono">{confirmTarget.item.code}</span>)? Khi tắt, mọi webhook mới gửi vào{' '}
                  <span className="mono">/api/webhook/{confirmTarget.item.code}</span> sẽ bị từ chối (
                  <span className="mono">403 CHANNEL_INACTIVE</span>) nhưng dữ liệu đơn cũ vẫn giữ nguyên.
                </>
              ) : (
                <>
                  Bật lại kênh <strong>{confirmTarget.item.name}</strong> (
                  <span className="mono">{confirmTarget.item.code}</span>) để tiếp tục tiếp nhận đơn qua webhook?
                </>
              )
            ) : null}
          </p>
        </div>
        <div className="dlg-foot">
          <button type="button" className="btn btn-secondary" onClick={() => setConfirmTarget(null)}>
            Hủy
          </button>
          <button
            type="button"
            className={`btn ${confirmTarget?.type === 'channel-toggle' && !confirmTarget.item.is_active ? 'btn-primary' : 'btn-danger-outline'}`}
            onClick={handleConfirmDisable}
          >
            {confirmTarget?.type === 'channel-toggle' && !confirmTarget.item.is_active
              ? 'Xác nhận bật kênh'
              : 'Xác nhận'}
          </button>
        </div>
      </ModalDialog>
    </>
  );
}
