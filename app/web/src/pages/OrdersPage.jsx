import { useCallback, useEffect, useState } from 'react';
import { apiRequest, formatDateTimeVn, formatVnd } from '../services/api.js';

function channelBadgeClass(code) {
  if (code === 'shopee') return 'b-shopee';
  if (code === 'lazada') return 'b-lazada';
  if (code === 'tiktok') return 'b-tiktok';
  return 'b-info';
}

function statusBadge(status, holdReason) {
  if (status === 'on_hold') {
    return (
      <span className={`badge ${holdReason === 'insufficient_stock' ? 'b-danger' : 'b-warn'}`}>
        Tạm giữ · {holdReason || 'on_hold'}
      </span>
    );
  }
  if (status === 'ready_to_ship') return <span className="badge b-success">Sẵn sàng xuất</span>;
  if (status === 'handed_over') return <span className="badge b-info">Đã bàn giao</span>;
  return <span className="badge b-neutral">{status}</span>;
}

function webhookResultBadge(result) {
  if (result === 'created' || result === 'updated') return 'b-success';
  if (result === 'duplicate_event' || result === 'ignored_stale') return 'b-info';
  if (result === 'duplicate_order') return 'b-warn';
  return 'b-danger';
}

export function OrdersPage({ currentUser, onGoToSku }) {
  const isOwner = currentUser.role === 'owner';
  const [activeTab, setActiveTab] = useState('orders');
  const [channels, setChannels] = useState([]);

  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [filterChannel, setFilterChannel] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');

  const [logs, setLogs] = useState([]);
  const [selectedLog, setSelectedLog] = useState(null);
  const [logChannel, setLogChannel] = useState('');
  const [logResult, setLogResult] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ limit: '50' });
      if (filterChannel) qs.set('channel_id', filterChannel);
      if (filterStatus) qs.set('status', filterStatus);
      if (search.trim()) qs.set('search', search.trim());

      const [ordRes, chanRes] = await Promise.all([
        apiRequest(`/orders?${qs.toString()}`),
        apiRequest('/channels'),
      ]);
      const list = ordRes.data || [];
      setOrders(list);
      setChannels(chanRes.data || []);

      if (list.length > 0) {
        const detail = await apiRequest(`/orders/${list[0].id}`);
        setSelectedOrder(detail.data);
      } else {
        setSelectedOrder(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filterChannel, filterStatus, search]);

  const loadWebhookLogs = useCallback(async () => {
    if (!isOwner) return;
    setError('');
    try {
      const qs = new URLSearchParams({ limit: '50' });
      if (logChannel) qs.set('channel_id', logChannel);
      if (logResult) qs.set('result', logResult);
      const res = await apiRequest(`/webhook-logs?${qs.toString()}`);
      const list = res.data || [];
      setLogs(list);
      setSelectedLog(list[0] || null);
    } catch (err) {
      setError(err.message);
    }
  }, [isOwner, logChannel, logResult]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    if (activeTab === 'webhook' && isOwner) {
      loadWebhookLogs();
    }
  }, [activeTab, isOwner, loadWebhookLogs]);

  async function selectOrder(id) {
    setError('');
    try {
      const detail = await apiRequest(`/orders/${id}`);
      setSelectedOrder(detail.data);
    } catch (err) {
      setError(err.message);
    }
  }

  const onHoldCount = orders.filter((o) => o.status === 'on_hold').length;
  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  const readyCount = orders.filter((o) => o.status === 'ready_to_ship').length;

  return (
    <>
      <div className="kpi-grid">
        <div className="card">
          <div className="kpi-label">Tổng đơn tập trung (3 kênh)</div>
          <div className="kpi-val">{orders.length}</div>
          <div className="kpi-sub">Shopee · Lazada · TikTok Shop</div>
        </div>
        <div className="card">
          <div className="kpi-label">Đủ ánh xạ — chờ giữ tồn (pending)</div>
          <div className="kpi-val" style={{ color: 'var(--primary)' }}>
            {pendingCount}
          </div>
          <div className="kpi-sub">Nối bước giữ tồn tự động ở Tuần 8</div>
        </div>
        <div className="card">
          <div className="kpi-label">Đang tạm giữ (on_hold)</div>
          <div className="kpi-val" style={{ color: 'var(--warn-text)' }}>
            {onHoldCount}
          </div>
          <div className="kpi-sub">Thiếu ánh xạ SKU / thiếu tồn</div>
        </div>
        <div className="card">
          <div className="kpi-label">Sẵn sàng xuất (ready_to_ship)</div>
          <div className="kpi-val" style={{ color: 'var(--success-text)' }}>
            {readyCount}
          </div>
          <div className="kpi-sub">Sẵn sàng gom đợt ở Tuần 8</div>
        </div>
      </div>

      {error ? <div className="alert alert-danger">{error}</div> : null}

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          Đơn hàng tập trung (UC-12)
        </button>
        {isOwner ? (
          <button
            type="button"
            className={`tab-btn ${activeTab === 'webhook' ? 'active' : ''}`}
            onClick={() => setActiveTab('webhook')}
          >
            Nhật ký Webhook (UC-11 · Owner)
          </button>
        ) : null}
      </div>

      {activeTab === 'orders' ? (
        <div className="split-2">
          <div className="card">
            <div className="filter-bar">
              <div className="filter-left">
                <input
                  className="input"
                  style={{ width: 220 }}
                  type="search"
                  placeholder="Mã đơn kênh / Tên người mua..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <select
                  className="select"
                  aria-label="Lọc kênh bán"
                  value={filterChannel}
                  onChange={(e) => setFilterChannel(e.target.value)}
                >
                  <option value="">Tất cả kênh</option>
                  {channels.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  className="select"
                  aria-label="Lọc trạng thái kho"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="">Tất cả trạng thái</option>
                  <option value="pending">pending</option>
                  <option value="on_hold">on_hold (Tạm giữ)</option>
                  <option value="ready_to_ship">ready_to_ship</option>
                  <option value="handed_over">handed_over</option>
                </select>
                <button type="button" className="btn btn-secondary btn-sm" onClick={loadOrders}>
                  Tải lại
                </button>
              </div>
            </div>

            <div tabIndex={0} role="region" aria-label="Danh sách đơn hàng đa kênh" className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Mã đơn kênh</th>
                    <th>Kênh</th>
                    <th>Hãng VC</th>
                    <th>Trạng thái kho</th>
                    <th>Trạng thái sàn</th>
                    <th className="num">Tổng tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6}>Đang tải danh sách đơn...</td>
                    </tr>
                  ) : orders.length === 0 ? (
                    <tr>
                      <td colSpan={6}>Chưa có đơn hàng. Hãy chạy bộ mô phỏng 3 kênh ở app/simulators/.</td>
                    </tr>
                  ) : (
                    orders.map((o) => (
                      <tr
                        key={o.id}
                        className={selectedOrder?.id === o.id ? 'row-selected' : ''}
                        style={{ cursor: 'pointer' }}
                        onClick={() => selectOrder(o.id)}
                      >
                        <th className="mono">{o.channel_order_id}</th>
                        <td>
                          <span className={`badge ${channelBadgeClass(o.channel_code)}`}>{o.channel_name}</span>
                        </td>
                        <td>{o.shipping_carrier}</td>
                        <td>{statusBadge(o.status, o.hold_reason)}</td>
                        <td className="mono">{o.channel_status}</td>
                        <td className="num">{formatVnd(o.total_amount)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            {selectedOrder ? (
              <>
                <div className="sec-head">
                  <div>
                    <h2 className="sec-title">
                      Chi tiết đơn: <span className="mono">{selectedOrder.channel_order_id}</span>
                    </h2>
                    <div className="sec-sub">
                      {selectedOrder.buyer_name} · {selectedOrder.buyer_phone} · {selectedOrder.shipping_carrier}
                    </div>
                  </div>
                  {statusBadge(selectedOrder.status, selectedOrder.hold_reason)}
                </div>

                {selectedOrder.status === 'on_hold' ? (
                  <div className="alert alert-warn" style={{ marginBottom: 12 }}>
                    <strong>Đơn đang tạm giữ ({selectedOrder.hold_reason}):</strong> Hãy bổ sung ánh xạ SKU tại màn hình{' '}
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ marginLeft: 6 }}
                      onClick={onGoToSku}
                    >
                      Mở Ánh xạ SKU
                    </button>
                  </div>
                ) : null}

                <div style={{ fontSize: 12.5, marginBottom: 10 }}>
                  <strong>Địa chỉ:</strong> {selectedOrder.buyer_address}
                  <br />
                  <strong>Trạng thái sàn:</strong> <span className="mono">{selectedOrder.channel_status}</span> (cô lập với kho)
                  <br />
                  <strong>Thời điểm nguồn:</strong> {formatDateTimeVn(selectedOrder.channel_status_at)}
                </div>

                <div tabIndex={0} role="region" aria-label="Dòng hàng của đơn" className="table-wrapper" style={{ marginBottom: 12 }}>
                  <table>
                    <thead>
                      <tr>
                        <th>SKU kênh → Nội bộ</th>
                        <th className="num">SL</th>
                        <th className="num">Đơn giá</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(selectedOrder.items || []).map((it) => (
                        <tr key={it.id}>
                          <td>
                            <div className="mono">{it.channel_sku_code}</div>
                            {it.sku ? (
                              <span className="badge b-success">{it.sku}</span>
                            ) : (
                              <span className="badge b-danger">Chưa ánh xạ (NULL)</span>
                            )}
                          </td>
                          <td className="num">{it.quantity}</td>
                          <td className="num">{formatVnd(it.unit_price)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ fontSize: 12, color: 'var(--text-secondary)', borderTop: '1px solid var(--border-default)', paddingTop: 10 }}>
                  <strong>Lịch sử trạng thái (order_status_logs):</strong>
                  {(selectedOrder.logs || []).map((l) => (
                    <div key={l.id} style={{ marginTop: 4 }}>
                      • {formatDateTimeVn(l.created_at)} ({l.changed_by_username || 'Hệ thống'}):{' '}
                      <span className="mono">
                        {l.from_status || 'null'} → {l.to_status}
                      </span>{' '}
                      {l.note ? `— ${l.note}` : ''}
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="sec-sub">Chọn một đơn hàng ở bảng bên trái để xem chi tiết.</div>
            )}
          </div>
        </div>
      ) : (
        <div className="split-2">
          <div className="card">
            <div className="sec-head">
              <div>
                <h2 className="sec-title">Nhật ký Webhook đã xác thực (UC-11)</h2>
                <div className="sec-sub">Ghi nhận đủ 7 kết quả ENUM để kiểm chứng chống trùng và lỗi payload</div>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={loadWebhookLogs}>
                Tải lại
              </button>
            </div>

            <div className="filter-bar">
              <div className="filter-left">
                <select
                  className="select"
                  aria-label="Lọc kênh webhook"
                  value={logChannel}
                  onChange={(e) => setLogChannel(e.target.value)}
                >
                  <option value="">Tất cả kênh</option>
                  {channels.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  className="select"
                  aria-label="Lọc kết quả webhook"
                  value={logResult}
                  onChange={(e) => setLogResult(e.target.value)}
                >
                  <option value="">Tất cả 7 kết quả</option>
                  <option value="created">created</option>
                  <option value="updated">updated</option>
                  <option value="duplicate_event">duplicate_event</option>
                  <option value="duplicate_order">duplicate_order</option>
                  <option value="ignored_stale">ignored_stale</option>
                  <option value="order_not_found">order_not_found</option>
                  <option value="error">error</option>
                </select>
              </div>
            </div>

            <div tabIndex={0} role="region" aria-label="Bảng nhật ký webhook" className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Thời gian</th>
                    <th>Kênh</th>
                    <th>event_id</th>
                    <th>Mã đơn</th>
                    <th>Kết quả</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr
                      key={l.id}
                      className={selectedLog?.id === l.id ? 'row-selected' : ''}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setSelectedLog(l)}
                    >
                      <td className="mono">{formatDateTimeVn(l.created_at)}</td>
                      <td>
                        <span className={`badge ${channelBadgeClass(l.channel_code)}`}>{l.channel_name}</span>
                      </td>
                      <th className="mono">{l.event_id || '—'}</th>
                      <td className="mono">{l.channel_order_id || '—'}</td>
                      <td>
                        <span className={`badge ${webhookResultBadge(l.result)}`}>{l.result}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            {selectedLog ? (
              <>
                <div className="sec-head">
                  <div>
                    <h2 className="sec-title">
                      Chi tiết lượt gọi: <span className="mono">{selectedLog.event_id || `#${selectedLog.id}`}</span>
                    </h2>
                    <div className="sec-sub">{selectedLog.event_type || 'Không xác định'}</div>
                  </div>
                  <span className={`badge ${webhookResultBadge(selectedLog.result)}`}>{selectedLog.result}</span>
                </div>
                {selectedLog.error_message ? (
                  <div className="alert alert-danger" style={{ marginBottom: 10 }}>
                    {selectedLog.error_message}
                  </div>
                ) : null}
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>request_payload:</div>
                <pre className="payload-pre">
                  {(() => {
                    try {
                      return JSON.stringify(JSON.parse(selectedLog.request_payload), null, 2);
                    } catch {
                      return selectedLog.request_payload;
                    }
                  })()}
                </pre>
              </>
            ) : (
              <div className="sec-sub">Chọn một bản ghi nhật ký để xem chi tiết payload.</div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
