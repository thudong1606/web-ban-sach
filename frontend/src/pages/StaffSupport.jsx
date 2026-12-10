import { useEffect, useState } from 'react';
import { Headphones, Plus, Search } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { adminGet, adminPost, adminPut, currency, formatDateTime, ORDER_STATUS_LABELS } from '../utils/adminApi';

const CATEGORY_LABELS = {
  inquiry: 'Giải đáp thắc mắc',
  return_guide: 'Hướng dẫn đổi trả',
  complaint: 'Khiếu nại',
  feedback: 'Phản hồi khách hàng',
  other: 'Khác'
};

export default function StaffSupport() {
  const { notify } = useStore();
  const [tab, setTab] = useState('tickets');
  const [tickets, setTickets] = useState([]);
  const [lookupQ, setLookupQ] = useState('');
  const [lookupRes, setLookupRes] = useState({ customers: [], orders: [] });
  const [newTicket, setNewTicket] = useState({ customer_name: '', customer_phone: '', order_id: '', category: 'inquiry', subject: '', message: '' });
  const [replying, setReplying] = useState(null);
  const [replyForm, setReplyForm] = useState({ staff_reply: '', status: 'resolved' });

  const loadTickets = async () => {
    try {
      const res = await adminGet('/api/staff/support/tickets');
      setTickets(res.data || []);
    } catch (err) {
      notify(err.response?.data?.message || 'Không tải được yêu cầu hỗ trợ', 'error');
    }
  };

  useEffect(() => { loadTickets(); }, []);

  const searchCustomer = async (e) => {
    e.preventDefault();
    try {
      const res = await adminGet('/api/staff/support/customers', { q: lookupQ });
      setLookupRes(res.data || { customers: [], orders: [] });
    } catch (err) {
      notify(err.response?.data?.message || 'Lỗi tra cứu', 'error');
    }
  };

  const createTicket = async (e) => {
    e.preventDefault();
    try {
      await adminPost('/api/staff/support/tickets', newTicket);
      notify('Đã tiếp nhận yêu cầu hỗ trợ');
      setNewTicket({ customer_name: '', customer_phone: '', order_id: '', category: 'inquiry', subject: '', message: '' });
      await loadTickets();
    } catch (err) {
      notify(err.response?.data?.message || 'Không tạo được yêu cầu', 'error');
    }
  };

  const sendReply = async (e) => {
    e.preventDefault();
    try {
      await adminPut(`/api/staff/support/tickets/${replying.id}`, replyForm);
      notify('Đã cập nhật phản hồi hỗ trợ');
      setReplying(null);
      await loadTickets();
    } catch (err) {
      notify(err.response?.data?.message || 'Lỗi gửi phản hồi', 'error');
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-dashboard-heading">
        <div>
          <span className="admin-eyebrow">CHĂM SÓC KHÁCH HÀNG</span>
          <h1>Hỗ trợ &amp; Tra cứu đơn hàng</h1>
          <p>Tiếp nhận yêu cầu hỗ trợ, giải đáp, hướng dẫn đổi trả, ghi nhận phản hồi (ẩn thông tin nhạy cảm).</p>
        </div>
        <div className="admin-pill-tabs">
          <button type="button" className={tab === 'tickets' ? 'active' : ''} onClick={() => setTab('tickets')}>Yêu cầu hỗ trợ ({tickets.length})</button>
          <button type="button" className={tab === 'lookup' ? 'active' : ''} onClick={() => setTab('lookup')}>Tra cứu khách &amp; đơn</button>
        </div>
      </div>

      {tab === 'tickets' && (
        <div className="admin-grid-2-sidebar">
          <form className="admin-panel" onSubmit={createTicket}>
            <h3><Plus size={16} /> Tiếp nhận yêu cầu / Phản hồi</h3>
            <label>Tên khách hàng *<input required value={newTicket.customer_name} onChange={(e) => setNewTicket({ ...newTicket, customer_name: e.target.value })} /></label>
            <label>Số điện thoại<input value={newTicket.customer_phone} onChange={(e) => setNewTicket({ ...newTicket, customer_phone: e.target.value })} /></label>
            <label>Mã đơn hàng liên quan<input value={newTicket.order_id} onChange={(e) => setNewTicket({ ...newTicket, order_id: e.target.value })} placeholder="VD: 12" /></label>
            <label>Phân loại
              <select value={newTicket.category} onChange={(e) => setNewTicket({ ...newTicket, category: e.target.value })}>
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label>Tiêu đề *<input required value={newTicket.subject} onChange={(e) => setNewTicket({ ...newTicket, subject: e.target.value })} /></label>
            <label>Nội dung *<textarea rows={3} required value={newTicket.message} onChange={(e) => setNewTicket({ ...newTicket, message: e.target.value })} /></label>
            <button type="submit" className="admin-primary-btn">Ghi nhận yêu cầu</button>
          </form>

          <section className="admin-panel">
            <h3><Headphones size={16} /> Danh sách hỗ trợ khách hàng</h3>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Khách hàng</th><th>Phân loại</th><th>Nội dung &amp; Trả lời</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
                <tbody>
                  {tickets.map((t) => (
                    <tr key={t.id}>
                      <td><strong>{t.customer_name}</strong><br /><small className="admin-muted">{t.customer_phone || '—'} {t.order_id ? `· Đơn #${t.order_id}` : ''}</small></td>
                      <td><span className="admin-badge">{CATEGORY_LABELS[t.category] || t.category}</span></td>
                      <td><strong>{t.subject}</strong><p style={{ margin: '2px 0' }}>{t.message}</p>{t.staff_reply && <small className="admin-reply-note">Trả lời: {t.staff_reply}</small>}</td>
                      <td><span className={`admin-badge ${t.status === 'resolved' || t.status === 'closed' ? 'ok' : 'warn'}`}>{t.status}</span></td>
                      <td><button type="button" className="admin-btn-xs" onClick={() => { setReplying(t); setReplyForm({ staff_reply: t.staff_reply || '', status: t.status === 'open' ? 'resolved' : t.status }); }}>Trả lời</button></td>
                    </tr>
                  ))}
                  {tickets.length === 0 && <tr><td colSpan={5} className="admin-muted">Chưa có yêu cầu hỗ trợ nào.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'lookup' && (
        <section className="admin-panel">
          <form className="admin-toolbar" onSubmit={searchCustomer}>
            <div className="admin-search"><Search size={15} /><input value={lookupQ} onChange={(e) => setLookupQ(e.target.value)} placeholder="Nhập mã đơn, tên hoặc SĐT khách hàng..." /></div>
            <button type="submit" className="admin-primary-btn">Tra cứu</button>
          </form>
          <div className="admin-grid-2">
            <div>
              <h4>Thông tin khách hàng (cơ bản)</h4>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Tên</th><th>SĐT</th><th>Địa chỉ giao hàng</th></tr></thead>
                  <tbody>
                    {lookupRes.customers.map((c) => <tr key={c.id}><td>{c.name}</td><td>{c.phone || '—'}</td><td>{c.address || '—'}</td></tr>)}
                    {lookupRes.customers.length === 0 && <tr><td colSpan={3} className="admin-muted">Không có kết quả.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
            <div>
              <h4>Đơn hàng tra cứu</h4>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Mã đơn</th><th>Người nhận</th><th>Trạng thái</th><th>Tổng tiền</th><th>Ngày đặt</th></tr></thead>
                  <tbody>
                    {lookupRes.orders.map((o) => <tr key={o.id}><td>#{o.id}</td><td>{o.shipping_name} ({o.shipping_phone})</td><td>{ORDER_STATUS_LABELS[o.status] || o.status}</td><td>{currency(o.total)}</td><td>{formatDateTime(o.created_at)}</td></tr>)}
                    {lookupRes.orders.length === 0 && <tr><td colSpan={5} className="admin-muted">Không có kết quả.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      )}

      {replying && (
        <div className="admin-modal-backdrop">
          <form className="admin-modal" onSubmit={sendReply}>
            <h3>Trả lời hỗ trợ: {replying.customer_name}</h3>
            <p className="admin-muted">{replying.message}</p>
            <label>Trạng thái
              <select value={replyForm.status} onChange={(e) => setReplyForm({ ...replyForm, status: e.target.value })}>
                <option value="in_progress">Đang xử lý</option>
                <option value="resolved">Đã giải quyết</option>
                <option value="closed">Đóng yêu cầu</option>
              </select>
            </label>
            <label>Nội dung trả lời / Hướng dẫn đổi trả
              <textarea rows={4} required value={replyForm.staff_reply} onChange={(e) => setReplyForm({ ...replyForm, staff_reply: e.target.value })} />
            </label>
            <div className="admin-modal-actions">
              <button type="button" onClick={() => setReplying(null)}>Hủy</button>
              <button type="submit" className="admin-primary-btn">Lưu phản hồi</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
