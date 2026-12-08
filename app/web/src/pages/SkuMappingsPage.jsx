import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';
import { ModalDialog } from '../components/ModalDialog.jsx';

function channelBadgeClass(code) {
  if (code === 'shopee') return 'b-shopee';
  if (code === 'lazada') return 'b-lazada';
  if (code === 'tiktok') return 'b-tiktok';
  return 'b-info';
}

export function SkuMappingsPage() {
  const [mappings, setMappings] = useState([]);
  const [unmapped, setUnmapped] = useState([]);
  const [channels, setChannels] = useState([]);
  const [variants, setVariants] = useState([]);
  const [filterChannel, setFilterChannel] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [mapModalOpen, setMapModalOpen] = useState(false);
  const [resolveTarget, setResolveTarget] = useState(null);
  const [editingMapping, setEditingMapping] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [mapForm, setMapForm] = useState({ channel_id: '', channel_sku_code: '', variant_id: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (filterChannel) qs.set('channel_id', filterChannel);
      if (search.trim()) qs.set('search', search.trim());

      const [mapRes, unmapRes, chanRes, prodRes] = await Promise.all([
        apiRequest(`/sku-mappings?${qs.toString()}`),
        apiRequest('/unmapped-skus?status=pending'),
        apiRequest('/channels'),
        apiRequest('/products?limit=50'),
      ]);

      setMappings(mapRes.data || []);
      setUnmapped(unmapRes.data || []);
      setChannels(chanRes.data || []);

      const prodList = prodRes.data || [];
      const variantResponses = await Promise.all(
        prodList.map((p) => apiRequest(`/products/${p.id}/variants`).then((vRes) => ({ p, vRes }))),
      );
      const allVariants = variantResponses.flatMap(({ p, vRes }) =>
        (vRes.data || []).map((v) => ({ ...v, product_name: p.name })),
      );
      setVariants(allVariants);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filterChannel, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openNewMappingModal() {
    setResolveTarget(null);
    setEditingMapping(null);
    setMapForm({
      channel_id: channels[0] ? String(channels[0].id) : '',
      channel_sku_code: '',
      variant_id: variants[0] ? String(variants[0].id) : '',
    });
    setMapModalOpen(true);
  }

  function openEditMappingModal(m) {
    setResolveTarget(null);
    setEditingMapping(m);
    setMapForm({
      channel_id: String(m.channel_id),
      channel_sku_code: m.channel_sku_code,
      variant_id: String(m.variant_id),
    });
    setMapModalOpen(true);
  }

  function openResolveModal(u) {
    setEditingMapping(null);
    setResolveTarget(u);
    setMapForm({
      channel_id: String(u.channel_id),
      channel_sku_code: u.channel_sku_code,
      variant_id: variants[0] ? String(variants[0].id) : '',
    });
    setMapModalOpen(true);
  }

  async function handleSaveMapping(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      if (resolveTarget) {
        const res = await apiRequest(`/unmapped-skus/${resolveTarget.id}/resolve`, {
          method: 'POST',
          body: { action: 'map', variant_id: Number(mapForm.variant_id) },
        });
        setNotice(
          `Đã ánh xạ mã ${resolveTarget.channel_sku_code} và cập nhật ngược ${res.data.backfilled_items} dòng đơn tạm giữ.`,
        );
      } else if (editingMapping) {
        await apiRequest(`/sku-mappings/${editingMapping.id}`, {
          method: 'PUT',
          body: {
            channel_id: Number(mapForm.channel_id),
            channel_sku_code: mapForm.channel_sku_code.trim(),
            variant_id: Number(mapForm.variant_id),
          },
        });
        setNotice(`Đã cập nhật ánh xạ ${mapForm.channel_sku_code.trim()}.`);
      } else {
        const res = await apiRequest('/sku-mappings', {
          method: 'POST',
          body: {
            channel_id: Number(mapForm.channel_id),
            channel_sku_code: mapForm.channel_sku_code.trim(),
            variant_id: Number(mapForm.variant_id),
          },
        });
        setNotice(
          `Đã lưu ánh xạ SKU (cập nhật ngược ${res.data.backfilled_items} dòng đơn tạm giữ).`,
        );
      }
      setMapModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleExecuteConfirm() {
    if (!confirmAction) return;
    const { type, item } = confirmAction;
    setConfirmAction(null);
    setError('');
    setNotice('');
    try {
      if (type === 'deactivate') {
        await apiRequest(`/sku-mappings/${item.id}`, { method: 'DELETE' });
        setNotice(`Đã tắt ánh xạ SKU ${item.channel_sku_code} (is_active = 0).`);
      } else if (type === 'ignore') {
        await apiRequest(`/unmapped-skus/${item.id}/resolve`, {
          method: 'POST',
          body: { action: 'ignore' },
        });
        setNotice(`Đã ẩn bản ghi #${item.id} (${item.channel_sku_code}) sang trạng thái ignored.`);
      }
      await loadData();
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
              <h2 className="sec-title">Bảng ánh xạ SKU đa kênh 1:N (UC-06, UC-07 · G2)</h2>
              <div className="sec-sub">Một SKU nội bộ gắn nhiều mã sàn · Cả Owner và Staff đều thao tác được trên Web</div>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={openNewMappingModal}>
              + Tạo ánh xạ SKU
            </button>
          </div>

          <div className="filter-bar">
            <div className="filter-left">
              <select
                className="select"
                aria-label="Lọc theo kênh bán"
                value={filterChannel}
                onChange={(e) => setFilterChannel(e.target.value)}
              >
                <option value="">Tất cả 3 kênh</option>
                {channels.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                className="input"
                style={{ width: 240 }}
                type="search"
                placeholder="Tìm mã SKU kênh hoặc SKU nội bộ..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div tabIndex={0} role="region" aria-label="Bảng ánh xạ SKU đa kênh" className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Kênh</th>
                  <th>Mã SKU kênh</th>
                  <th>SKU nội bộ</th>
                  <th>Sản phẩm / Biến thể</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5}>Đang tải bảng ánh xạ...</td>
                  </tr>
                ) : mappings.length === 0 ? (
                  <tr>
                    <td colSpan={5}>Chưa có ánh xạ SKU phù hợp.</td>
                  </tr>
                ) : (
                  mappings.map((m) => (
                    <tr key={m.id}>
                      <td>
                        <span className={`badge ${channelBadgeClass(m.channel_code)}`}>{m.channel_name}</span>
                      </td>
                      <th className="mono">{m.channel_sku_code}</th>
                      <td className="mono">
                        <strong>{m.internal_sku}</strong>
                      </td>
                      <td>
                        {m.product_name} · {m.variant_name}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openEditMappingModal(m)}
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            onClick={() => setConfirmAction({ type: 'deactivate', item: m })}
                          >
                            Tắt
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="sec-head">
            <div>
              <h2 className="sec-title">Hàng đợi SKU chưa ánh xạ (UC-08)</h2>
              <div className="sec-sub">Đơn có mã lạ tự chuyển sang on_hold (unmapped_sku)</div>
            </div>
            <span className={`badge ${unmapped.length > 0 ? 'b-warn' : 'b-success'}`}>
              {unmapped.length} mã chờ xử lý
            </span>
          </div>

          <div tabIndex={0} role="region" aria-label="Hàng đợi SKU chưa ánh xạ" className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Kênh &amp; Mã lạ</th>
                  <th>Đơn phát sinh</th>
                  <th>Xử lý</th>
                </tr>
              </thead>
              <tbody>
                {unmapped.length === 0 ? (
                  <tr>
                    <td colSpan={3}>Không còn mã SKU lạ đang chờ xử lý.</td>
                  </tr>
                ) : (
                  unmapped.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <span className={`badge ${channelBadgeClass(u.channel_code)}`}>{u.channel_name}</span>
                        <div className="mono" style={{ marginTop: 4, fontWeight: 700 }}>
                          {u.channel_sku_code}
                        </div>
                      </td>
                      <td className="mono">{u.channel_order_id}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => openResolveModal(u)}
                          >
                            Ánh xạ
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setConfirmAction({ type: 'ignore', item: u })}
                          >
                            Bỏ qua
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="alert alert-warn" style={{ marginTop: 12 }}>
            Khi chọn <strong>Ánh xạ (map)</strong>, hệ thống chỉ điền <span className="mono">variant_id</span> và chụp{' '}
            <span className="mono">cost_price</span> cho dòng chưa gắn SKU thuộc đơn <span className="mono">on_hold</span>.
          </div>
        </div>
      </div>

      <ModalDialog
        open={mapModalOpen}
        title={
          resolveTarget
            ? `Ánh xạ SKU lạ: ${resolveTarget.channel_sku_code}`
            : editingMapping
              ? `Cập nhật ánh xạ: ${editingMapping.channel_sku_code}`
              : 'Tạo ánh xạ SKU mới (UC-07)'
        }
        onClose={() => setMapModalOpen(false)}
      >
        <form onSubmit={handleSaveMapping}>
          <div className="dlg-body">
            <div className="field">
              <label htmlFor="m-channel">Kênh bán</label>
              <select
                id="m-channel"
                className="select"
                disabled={Boolean(resolveTarget)}
                value={mapForm.channel_id}
                onChange={(e) => setMapForm({ ...mapForm, channel_id: e.target.value })}
              >
                {channels.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="m-code">Mã SKU trên kênh</label>
              <input
                id="m-code"
                className="input mono"
                required
                disabled={Boolean(resolveTarget)}
                aria-invalid="false"
                data-error="m-code-err"
                value={mapForm.channel_sku_code}
                onChange={(e) => setMapForm({ ...mapForm, channel_sku_code: e.target.value })}
              />
              <span id="m-code-err" className="field-error">
                Vui lòng nhập mã SKU kênh.
              </span>
            </div>
            <div className="field">
              <label htmlFor="m-var">Biến thể nội bộ đích</label>
              <select
                id="m-var"
                className="select"
                required
                autoFocus
                value={mapForm.variant_id}
                onChange={(e) => setMapForm({ ...mapForm, variant_id: e.target.value })}
              >
                {variants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.sku} — {v.product_name} ({v.variant_name})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="dlg-foot">
            <button type="button" className="btn btn-secondary" onClick={() => setMapModalOpen(false)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              {editingMapping ? 'Lưu thay đổi' : 'Lưu ánh xạ'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction?.type === 'deactivate'
            ? 'Xác nhận tắt ánh xạ SKU'
            : 'Xác nhận bỏ qua mã SKU chưa ánh xạ'
        }
        onClose={() => setConfirmAction(null)}
      >
        <div className="dlg-body">
          <p style={{ margin: 0, lineHeight: 1.5 }}>
            {confirmAction?.type === 'deactivate' ? (
              <>
                Bạn có chắc muốn tắt ánh xạ <strong className="mono">{confirmAction.item.channel_sku_code}</strong> →{' '}
                <strong className="mono">{confirmAction.item.internal_sku}</strong>? Các đơn đã ánh xạ trước đó không
                bị ảnh hưởng; có thể kích hoạt lại khi tạo lại cùng cặp mã.
              </>
            ) : confirmAction ? (
              <>
                Bạn có chắc muốn chuyển bản ghi <strong className="mono">#{confirmAction.item.id}</strong> (
                <strong className="mono">{confirmAction.item.channel_sku_code}</strong>) sang trạng thái{' '}
                <span className="mono">ignored</span>? Chỉ bản ghi này bị ẩn khỏi hàng đợi chờ xử lý.
              </>
            ) : null}
          </p>
        </div>
        <div className="dlg-foot">
          <button type="button" className="btn btn-secondary" onClick={() => setConfirmAction(null)}>
            Hủy
          </button>
          <button type="button" className="btn btn-danger-outline" onClick={handleExecuteConfirm}>
            Xác nhận
          </button>
        </div>
      </ModalDialog>
    </>
  );
}
