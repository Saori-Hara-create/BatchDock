import { useCallback, useEffect, useState } from 'react';
import { apiRequest, formatVnd } from '../services/api.js';
import { ModalDialog } from '../components/ModalDialog.jsx';

function channelBadgeClass(code) {
  if (code === 'shopee') return 'b-shopee';
  if (code === 'lazada') return 'b-lazada';
  return 'b-tiktok';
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

  const [feeModal, setFeeModal] = useState(null);
  const [feeRateInput, setFeeRateInput] = useState('');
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

  async function handleSaveFee(e) {
    e.preventDefault();
    if (!feeModal) return;
    setError('');
    setNotice('');
    try {
      await apiRequest(`/channels/${feeModal.id}`, {
        method: 'PUT',
        body: { fee_rate: Number(feeRateInput) },
      });
      setNotice(`Đã cập nhật phí sàn ${feeModal.name} thành ${feeRateInput}%.`);
      setFeeModal(null);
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
              <h2 className="sec-title">Kênh bán mô phỏng &amp; Phí sàn (UC-05)</h2>
              <div className="sec-sub">Đổi fee_rate không làm thay đổi số liệu đơn đã bàn giao</div>
            </div>
          </div>

          <div tabIndex={0} role="region" aria-label="Bảng kênh bán và tỷ lệ phí sàn" className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Kênh</th>
                  <th>Mã kênh</th>
                  <th className="num">Phí sàn (%)</th>
                  {isOwner ? <th>Thao tác</th> : null}
                </tr>
              </thead>
              <tbody>
                {channels.map((c) => (
                  <tr key={c.id}>
                    <th>
                      <span className={`badge ${channelBadgeClass(c.code)}`}>{c.name}</span>
                    </th>
                    <td className="mono">{c.code}</td>
                    <td className="num">
                      <strong>{Number(c.fee_rate).toFixed(2)}%</strong>
                    </td>
                    {isOwner ? (
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setFeeModal(c);
                            setFeeRateInput(String(c.fee_rate));
                          }}
                        >
                          Sửa phí
                        </button>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="alert alert-info" style={{ marginTop: 12 }}>
            Ràng buộc hệ thống: tỷ lệ phí sàn nằm trong <strong>0,00% – 100,00%</strong> (<span className="mono">DECIMAL(5,2)</span>).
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

      <ModalDialog open={Boolean(feeModal)} title={`Cập nhật phí sàn: ${feeModal?.name || ''}`} onClose={() => setFeeModal(null)}>
        <form onSubmit={handleSaveFee}>
          <div className="dlg-body">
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
                autoFocus
                aria-invalid="false"
                data-error="c-fee-err"
                value={feeRateInput}
                onChange={(e) => setFeeRateInput(e.target.value)}
              />
              <span id="c-fee-err" className="field-error">
                Tỷ lệ phí phải nằm trong khoảng 0 đến 100.
              </span>
            </div>
          </div>
          <div className="dlg-foot">
            <button type="button" className="btn btn-secondary" onClick={() => setFeeModal(null)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              Lưu tỷ lệ phí
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={Boolean(confirmTarget)}
        title={
          confirmTarget?.type === 'product'
            ? 'Xác nhận vô hiệu hóa sản phẩm'
            : 'Xác nhận tắt biến thể SKU'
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
            ) : confirmTarget ? (
              <>
                Bạn có chắc muốn tắt biến thể <strong className="mono">{confirmTarget.item.sku}</strong> (
                {confirmTarget.item.variant_name})? Biến thể đã tắt sẽ không dùng cho ánh xạ mới.
              </>
            ) : null}
          </p>
        </div>
        <div className="dlg-foot">
          <button type="button" className="btn btn-secondary" onClick={() => setConfirmTarget(null)}>
            Hủy
          </button>
          <button type="button" className="btn btn-danger-outline" onClick={handleConfirmDisable}>
            Xác nhận vô hiệu hóa
          </button>
        </div>
      </ModalDialog>
    </>
  );
}
