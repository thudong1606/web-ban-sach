import { useState } from 'react';
import axios from 'axios';
import { Search } from 'lucide-react';

const currency = (v) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(Number(v || 0));

export default function TraCuuDonHang() {
  const [orderId, setOrderId] = useState('');
  const [email, setEmail] = useState('');
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setOrder(null);
    setLoading(true);
    try {
      const res = await axios.post('/api/orders/lookup', { orderId: orderId.trim(), email: email.trim() });
      setOrder(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Không tìm thấy đơn hàng phù hợp.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={submit} style={{ maxWidth: 520, width: '100%' }}>
        <span className="eyebrow">F14 · TRA CỨU ĐƠN HÀNG</span>
        <h1>Tra cứu đơn hàng</h1>
        <p style={{ color: '#6b6d7c', fontSize: 13 }}>Nhập mã đơn hàng và email đặt hàng để kiểm tra trạng thái xử lý.</p>
        {error && <div className="account-error">{error}</div>}
        <div className="field">
          <label>Mã đơn hàng</label>
          <input required value={orderId} onChange={(e) => setOrderId(e.target.value)} placeholder="VD: 12 hoặc TS241218001" />
        </div>
        <div className="field">
          <label>Email</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@example.com" />
        </div>
        <button type="submit" className="btn-primary" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
          <Search size={16} /> {loading ? 'Đang tra cứu...' : 'Tra cứu đơn hàng'}
        </button>

        {order && (
          <div style={{ marginTop: 18, padding: 14, borderRadius: 10, background: '#f8f9fc', border: '1px solid #e8e9f0', display: 'grid', gap: 8, fontSize: 13 }}>
            <div><strong>Mã đơn:</strong> #{order.ma || order.id}</div>
            <div><strong>Người nhận:</strong> {order.ten_nguoi_nhan || order.shipping_name} ({order.so_dien_thoai_nhan || order.shipping_phone})</div>
            <div><strong>Trạng thái:</strong> <span className="admin-badge ok">{order.trang_thai || order.status}</span></div>
            <div><strong>Tổng tiền:</strong> {currency(order.tong_tien ?? order.total)}</div>
            <div><strong>Ngày đặt:</strong> {new Date(order.ngay_tao || order.created_at).toLocaleString('vi-VN')}</div>
          </div>
        )}
      </form>
    </div>
  );
}
