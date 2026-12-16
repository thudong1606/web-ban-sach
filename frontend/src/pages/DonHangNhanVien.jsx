import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Eye, Search, Truck } from 'lucide-react';
import { useStore } from '../context/NguCanhCuaHang';
import { adminGet, adminPut, currency, formatDateTime, ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from '../utils/apiQuanTri';

export default function StaffOrders() {
  const { notify } = useStore();
  const { permissions = [] } = useOutletContext() || {};
  const canShipping = permissions.includes('*') || permissions.includes('orders.shipping') || permissions.includes('orders.manage');

  const [orders, setOrders] = useState([]);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState({ status: '', note: '' });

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
      setForm({ status: res.data.status, note: '' });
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
            <thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Tổng tiền</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td><strong>#{o.id}</strong><br /><small className="admin-muted">{formatDateTime(o.created_at)}</small></td>
                  <td><strong>{o.shipping_name}</strong><br /><small className="admin-muted">{o.shipping_phone}</small></td>
                  <td>{currency(o.total)}</td>
                  <td><span className={`admin-badge status-${o.status}`}>{ORDER_STATUS_LABELS[o.status] || o.status}</span></td>
                  <td><button type="button" className="admin-btn-xs" onClick={() => openDetail(o.id)}><Eye size={14} /> Xử lý</button></td>
                </tr>
              ))}
              {orders.length === 0 && <tr><td colSpan={5} className="admin-muted">Không có đơn hàng được phép truy cập.</td></tr>}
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
