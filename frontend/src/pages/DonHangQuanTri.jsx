import { useEffect, useState } from 'react';
import { Eye, Search, Truck } from 'lucide-react';
import { useStore } from '../context/NguCanhCuaHang';
import {
  adminGet,
  adminPut,
  currency,
  formatDateTime,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS
} from '../utils/apiQuanTri';

const NEXT_STATUSES = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['shipping', 'cancelled'],
  shipping: ['completed'],
  completed: [],
  cancelled: []
};

export default function AdminOrders() {
  const { notify } = useStore();
  const [orders, setOrders] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [detail, setDetail] = useState(null);
  const [statusNote, setStatusNote] = useState('');

  const load = async () => {
    try {
      const [ordRes, staffRes] = await Promise.all([
        adminGet('/api/admin/orders', { q, status: statusFilter, paymentStatus: paymentFilter }),
        adminGet('/api/admin/staff')
      ]);
      setOrders(ordRes.data || []);
      setStaffList(staffRes.data?.staff || []);
    } catch (err) {
      notify(err.response?.data?.message || 'Không tải được danh sách đơn hàng', 'error');
    }
  };

  useEffect(() => { load(); }, [q, statusFilter, paymentFilter]);

  const openDetail = async (id) => {
    try {
      const res = await adminGet(`/api/admin/orders/${id}`);
      setDetail(res.data);
      setStatusNote('');
    } catch (err) {
      notify(err.response?.data?.message || 'Không tải được chi tiết đơn hàng', 'error');
    }
  };

  const changeStatus = async (orderId, nextStatus) => {
    try {
      await adminPut(`/api/admin/orders/${orderId}/status`, { status: nextStatus, note: statusNote || undefined });
      notify(`Đã chuyển trạng thái sang ${ORDER_STATUS_LABELS[nextStatus]}`);
      await load();
      if (detail?.id === orderId) await openDetail(orderId);
    } catch (err) {
      notify(err.response?.data?.message || 'Không thể cập nhật trạng thái', 'error');
    }
  };

  const assignStaff = async (orderId, staffId) => {
    try {
      await adminPut(`/api/admin/orders/${orderId}/assign`, { staffId: staffId || null });
      notify('Đã phân công nhân viên xử lý đơn hàng');
      await load();
      if (detail?.id === orderId) await openDetail(orderId);
    } catch (err) {
      notify(err.response?.data?.message || 'Không phân công được nhân viên', 'error');
    }
  };

  const updatePayment = async (orderId, payment_status) => {
    try {
      await adminPut(`/api/admin/orders/${orderId}/payment`, { payment_status });
      notify('Đã cập nhật trạng thái thanh toán');
      await load();
      if (detail?.id === orderId) await openDetail(orderId);
    } catch (err) {
      notify(err.response?.data?.message || 'Không cập nhật được thanh toán', 'error');
    }
  };


  return (
    <div className="admin-page">
      <div className="admin-dashboard-heading">
        <div>
          <span className="admin-eyebrow">XỬ LÝ ĐƠN HÀNG</span>
          <h1>Quản lý đơn hàng</h1>
          <p>Theo dõi tiến trình xử lý, phân công nhân viên, thanh toán, nhân viên phụ trách và thanh toán.</p>
        </div>
      </div>

      <section className="admin-panel">
        <div className="admin-toolbar">
          <div className="admin-search">
            <Search size={15} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm mã đơn, tên khách, SĐT, email..." />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Tất cả trạng thái đơn</option>
            {Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)}>
            <option value="">Tất cả thanh toán</option>
            {Object.entries(PAYMENT_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Mã đơn</th><th>Khách hàng</th><th>Tổng tiền</th><th>Trạng thái</th><th>Thanh toán</th><th>Nhân viên xử lý</th><th>Thao tác</th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td><strong>#{o.id}</strong><br /><small className="admin-muted">{formatDateTime(o.created_at)}</small></td>
                  <td><strong>{o.shipping_name}</strong><br /><small className="admin-muted">{o.shipping_phone}</small></td>
                  <td><strong>{currency(o.total)}</strong><br /><small className="admin-muted">{o.payment_method}</small></td>
                  <td><span className={`admin-badge status-${o.status}`}>{ORDER_STATUS_LABELS[o.status] || o.status}</span></td>
                  <td><span className={`admin-badge ${o.payment_status === 'paid' ? 'ok' : o.payment_status === 'refunded' ? 'warn' : ''}`}>{PAYMENT_STATUS_LABELS[o.payment_status] || o.payment_status || 'pending'}</span></td>
                  <td>
                    <select value={o.assigned_staff_id || ''} onChange={(e) => assignStaff(o.id, e.target.value)}>
                      <option value="">— Chưa phân công —</option>
                      {staffList.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </td>
                  <td>
                    <div className="admin-row-actions">
                      <button type="button" onClick={() => openDetail(o.id)}><Eye size={14} /> Chi tiết</button>
                      {o.status === 'pending' && <button type="button" onClick={() => changeStatus(o.id, 'confirmed')}>Xác nhận</button>}
                    </div>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && <tr><td colSpan={7} className="admin-muted">Không có đơn hàng phù hợp.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {detail && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal wide">
            <h3><Truck size={16} /> Chi tiết đơn hàng #{detail.id}</h3>
            <div className="admin-detail-grid">
              <div><strong>Khách hàng:</strong> {detail.shipping_name} ({detail.shipping_phone})</div>
              <div><strong>Địa chỉ:</strong> {detail.shipping_address}</div>
              <div><strong>Tạm tính:</strong> {currency(detail.subtotal)} · Giảm: {currency(detail.discount_amount)} · Phí ship: {currency(detail.shipping_fee)}</div>
              <div><strong>Tổng cộng:</strong> {currency(detail.total)}</div>
              <div><strong>Trạng thái hiện tại:</strong> {ORDER_STATUS_LABELS[detail.status]}</div>
              <div>
                <strong>Thanh toán:</strong>{' '}
                <select value={detail.payment_status || 'pending'} onChange={(e) => updatePayment(detail.id, e.target.value)}>
                  {Object.entries(PAYMENT_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
            </div>

            {NEXT_STATUSES[detail.status]?.length > 0 && (
              <div className="admin-inline-box">
                <input value={statusNote} onChange={(e) => setStatusNote(e.target.value)} placeholder="Ghi chú chuyển trạng thái (tùy chọn)..." />
                {NEXT_STATUSES[detail.status].map((st) => (
                  <button key={st} type="button" className={st === 'cancelled' ? 'admin-danger-btn' : 'admin-primary-btn'} onClick={() => changeStatus(detail.id, st)}>
                    Chuyển sang: {ORDER_STATUS_LABELS[st]}
                  </button>
                ))}
              </div>
            )}

            <h4>Sản phẩm trong đơn</h4>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Sản phẩm</th><th>Đơn giá</th><th>Số lượng</th><th>Thành tiền</th></tr></thead>
                <tbody>
                  {(detail.items || []).map((it) => (
                    <tr key={it.id}><td>{it.product_name}</td><td>{currency(it.price)}</td><td>{it.quantity}</td><td>{currency(it.price * it.quantity)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="admin-grid-2">
              <div>
                <h4>Lịch sử trạng thái</h4>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead><tr><th>Thời gian</th><th>Từ → Đến</th><th>Người xử lý</th><th>Ghi chú</th></tr></thead>
                    <tbody>
                      {(detail.history || []).map((h) => (
                        <tr key={h.id}><td>{formatDateTime(h.created_at)}</td><td>{h.from_status || 'mới'} → {h.to_status}</td><td>{h.changed_by_name || 'Hệ thống'}</td><td>{h.note || '—'}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

           </div>

            <div className="admin-modal-actions">
              <button type="button" className="admin-primary-btn" onClick={() => setDetail(null)}>Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
