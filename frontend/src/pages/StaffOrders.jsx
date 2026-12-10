import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Eye, Search, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { adminGet, adminPut, currency, formatDateTime, ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from '../utils/adminApi';

const PREP_LABELS = {
  none: 'Chưa chuẩn bị',
  preparing: 'Đang chuẩn bị hàng',
  packed: 'Đã đóng gói',
  ready_to_ship: 'Sẵn sàng giao'
};

export default function StaffOrders() {
  const { notify } = useStore();
  const { permissions = [] } = useOutletContext() || {};
  const canShipping = permissions.includes('*') || permissions.includes('orders.shipping') || permissions.includes('orders.manage');
  const canApproveRefund = permissions.includes('*') || permissions.includes('orders.refund_approve');

  const [orders, setOrders] = useState([]);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState({ status: '', prep_status: 'none', staff_note: '', return_reason: '', request_return: false });

  const load = async () => {
    try {
      const res = await adminGet('/api/staff/orders', { q, status: statusFilter });
      setOrders(res.data || []);
    } catch (err) {
      notify(err.response?.data?.message || 'Không tải được danh sách đơn hàng', 'error');
    }
  };

  useEffect(() => { load(); }, [q, statusFilter]);

  const openDetail = async (id) => {
    try {
      const res = await adminGet(`/api/staff/orders/${id}`);
      setDetail(res.data);
      setForm({
        status: res.data.status,
        prep_status: res.data.prep_status || 'none',
        staff_note: res.data.staff_note || '',
        return_reason: res.data.return_reason || '',
        request_return: false
      });
    } catch (err) {
      notify(err.response?.data?.message || 'Không tải được chi tiết đơn hàng', 'error');
    }
  };

  const saveProcess = async (e) => {
    e.preventDefault();
    try {
      await adminPut(`/api/staff/orders/${detail.id}/process`, form);
      notify('Đã cập nhật xử lý đơn hàng');
      await load();
      await openDetail(detail.id);
    } catch (err) {
      notify(err.response?.data?.message || 'Không cập nhật được đơn hàng', 'error');
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-dashboard-heading">
        <div>
          <span className="admin-eyebrow">NGHIỆP VỤ ĐƠN HÀNG</span>
          <h1>Xử lý đơn hàng</h1>
          <p>Xác nhận, chuẩn bị hàng, ghi chú đơn, tiếp nhận hủy/hoàn trả và chuyển yêu cầu hoàn tiền cho Admin.</p>
        </div>
      </div>

      <section className="admin-panel">
        <div className="admin-toolbar">
          <div className="admin-search">
            <Search size={15} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm mã đơn, tên khách, SĐT..." />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            {Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Tổng tiền</th><th>Trạng thái</th><th>Chuẩn bị hàng</th><th>Hoàn trả / Hoàn tiền</th><th>Thao tác</th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td><strong>#{o.id}</strong><br /><small className="admin-muted">{formatDateTime(o.created_at)}</small></td>
                  <td><strong>{o.shipping_name}</strong><br /><small className="admin-muted">{o.shipping_phone}</small></td>
                  <td>{currency(o.total)}</td>
                  <td><span className={`admin-badge status-${o.status}`}>{ORDER_STATUS_LABELS[o.status] || o.status}</span></td>
                  <td>{PREP_LABELS[o.prep_status] || 'Chưa chuẩn bị'}</td>
                  <td>{o.return_status !== 'none' ? <span className="admin-badge warn">{o.return_status} / {o.refund_status}</span> : '—'}</td>
                  <td><button type="button" className="admin-btn-xs" onClick={() => openDetail(o.id)}><Eye size={14} /> Xử lý</button></td>
                </tr>
              ))}
              {orders.length === 0 && <tr><td colSpan={7} className="admin-muted">Không có đơn hàng được phép truy cập.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {detail && (
        <div className="admin-modal-backdrop">
          <form className="admin-modal wide" onSubmit={saveProcess}>
            <h3><Truck size={16} /> Xử lý đơn hàng #{detail.id}</h3>
            <div className="admin-detail-grid">
              <div><strong>Người nhận:</strong> {detail.shipping_name} ({detail.shipping_phone})</div>
              <div><strong>Địa chỉ:</strong> {detail.shipping_address}</div>
              <div><strong>Tổng tiền:</strong> {currency(detail.total)} ({PAYMENT_STATUS_LABELS[detail.payment_status] || 'pending'})</div>
              <div><strong>Hoàn tiền:</strong> {detail.refund_status} {!canApproveRefund && '(Chỉ Admin phê duyệt)'}</div>
            </div>

            <div className="admin-form-grid">
              <label>Trạng thái đơn hàng
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value={detail.status}>{ORDER_STATUS_LABELS[detail.status]} (Hiện tại)</option>
                  {detail.status === 'pending' && <option value="confirmed">Xác nhận đơn hàng</option>}
                  {['pending', 'confirmed'].includes(detail.status) && <option value="cancelled">Tiếp nhận hủy đơn</option>}
                  {detail.status === 'confirmed' && canShipping && <option value="shipping">Chuyển đang giao</option>}
                  {detail.status === 'shipping' && canShipping && <option value="completed">Đã giao hoàn thành</option>}
                </select>
              </label>
              <label>Trạng thái chuẩn bị hàng
                <select value={form.prep_status} onChange={(e) => setForm({ ...form, prep_status: e.target.value })}>
                  {Object.entries(PREP_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
            </div>

            <label>Ghi chú đơn hàng (nội bộ)<textarea rows={2} value={form.staff_note} onChange={(e) => setForm({ ...form, staff_note: e.target.value })} /></label>

            <label className="admin-inline-check">
              <input type="checkbox" checked={form.request_return} onChange={(e) => setForm({ ...form, request_return: e.target.checked })} />
              Tiếp nhận yêu cầu hoàn trả &amp; chuyển yêu cầu hoàn tiền cho Admin phê duyệt
            </label>
            {form.request_return && (
              <label>Lý do hoàn trả từ khách<input required value={form.return_reason} onChange={(e) => setForm({ ...form, return_reason: e.target.value })} /></label>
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

            <div className="admin-modal-actions">
              <button type="button" onClick={() => setDetail(null)}>Đóng</button>
              <button type="submit" className="admin-primary-btn">Lưu xử lý</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
