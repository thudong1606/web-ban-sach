import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { UserRound, Lock, Package, LogOut, MapPin, Plus, Trash2, Eye, X, Star } from 'lucide-react';
import { useStore } from '../context/NguCanhCuaHang';

const ORDER_STATUS_LABELS = { pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', shipping: 'Đang giao', completed: 'Đã giao', cancelled: 'Đã hủy' };
const formatMoney = (value) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(Number(value || 0));

export default function Account() {
  const { user, setUser, logout, notify } = useStore();
  const [tab, setTab] = useState('profile');
  const [form, setForm] = useState({ name: '', phone: '', address: '' });
  const [password, setPassword] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderDetailLoading, setOrderDetailLoading] = useState(false);
  const [reviewProductId, setReviewProductId] = useState('');
  const [orderReviewRating, setOrderReviewRating] = useState(5);
  const [orderReviewComment, setOrderReviewComment] = useState('');
  const [orderReviewSaving, setOrderReviewSaving] = useState(false);
  const [orderReviewError, setOrderReviewError] = useState('');
  const [addresses, setAddresses] = useState([]);
  const [addressForm, setAddressForm] = useState({ recipient_name: '', phone: '', address_line: '', is_default: false });
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [addressSaving, setAddressSaving] = useState(false);

  useEffect(() => {
    setForm({ name: user?.name || '', phone: user?.phone || '', address: user?.address || '' });
  }, [user]);

  useEffect(() => {
    if (location.state?.tab === 'orders') setTab('orders');
  }, [location.state]);

  useEffect(() => {
    if (tab !== 'orders') return;
    const token = localStorage.getItem('token');
    setOrdersLoading(true);
    axios.get('/api/orders/my', { headers: { Authorization: `Bearer ${token}` } })
      .then(({ data }) => setOrders(Array.isArray(data) ? data : []))
      .catch((err) => setError(err.response?.data?.message || 'Không thể tải lịch sử đơn hàng'))
      .finally(() => setOrdersLoading(false));
  }, [tab]);

  useEffect(() => {
    if (tab !== 'addresses') return;
    axios.get('/api/addresses', { headers: authHeaders() })
      .then(({ data }) => setAddresses(Array.isArray(data) ? data : []))
      .catch((err) => setError(err.response?.data?.message || 'Không thể tải sổ địa chỉ'));
  }, [tab]);

  if (!user) {
    return (
      <div className="empty-state">
        <div>
          <h1>Vui lòng đăng nhập</h1>
          <p>Đăng nhập để quản lý hồ sơ và theo dõi đơn hàng của bạn.</p>
          <Link className="btn btn-primary" to="/login">
            Đăng nhập
          </Link>
        </div>
      </div>
    );
  }

  const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

  const updateProfile = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await axios.put('/api/auth/me', form, { headers: authHeaders() });
      const updated = { ...user, ...form };
      localStorage.setItem('user', JSON.stringify(updated));
      setUser(updated);
      notify('Cập nhật hồ sơ thành công');
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể cập nhật hồ sơ');
    } finally {
      setLoading(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setError('');
    if (password.newPassword !== password.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp');
      return;
    }
    setLoading(true);
    try {
      await axios.put('/api/auth/password', password, { headers: authHeaders() });
      setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' });
      notify('Đổi mật khẩu thành công');
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể đổi mật khẩu');
    } finally {
      setLoading(false);
    }
  };

  const openOrderDetail = async (orderId) => {
    setSelectedOrder({ id: orderId });
    setOrderDetailLoading(true);
    try {
      const { data } = await axios.get(`/api/orders/${orderId}`, { headers: authHeaders() });
      setSelectedOrder(data);
      setReviewProductId(String(data.items?.find((item) => item.product_id)?.product_id || ''));
      setOrderReviewRating(5);
      setOrderReviewComment('');
      setOrderReviewError('');
    } catch (err) {
      setSelectedOrder(null);
      notify(err.response?.data?.message || 'Không tải được chi tiết đơn hàng', 'error');
    } finally {
      setOrderDetailLoading(false);
    }
  };

  const submitOrderReview = async (event) => {
    event.preventDefault();
    if (!selectedOrder || !reviewProductId) return;
    setOrderReviewSaving(true);
    setOrderReviewError('');
    try {
      await axios.post('/api/reviews', {
        order_id: selectedOrder.id,
        product_id: Number(reviewProductId),
        rating: orderReviewRating,
        comment: orderReviewComment.trim() || null
      }, { headers: authHeaders() });
      const { data } = await axios.get(`/api/orders/${selectedOrder.id}`, { headers: authHeaders() });
      setSelectedOrder(data);
      setOrders((current) => current.map((order) => order.id === data.id ? { ...order, review_id: data.review?.id, review_rating: data.review?.rating } : order));
      notify('Đã gửi đánh giá cho đơn hàng.');
    } catch (err) {
      setOrderReviewError(err.response?.data?.message || 'Không gửi được đánh giá. Vui lòng thử lại.');
    } finally {
      setOrderReviewSaving(false);
    }
  };

  const closeAddressForm = () => {
    setAddressFormOpen(false);
    setEditingAddressId(null);
    setAddressForm({ recipient_name: '', phone: '', address_line: '', is_default: false });
    setError('');
  };

  const openAddressForm = (address = null) => {
    setError('');
    if (address) {
      setEditingAddressId(address.id);
      setAddressForm({ recipient_name: address.recipient_name || '', phone: address.phone || '', address_line: address.address_line || '', is_default: Boolean(address.is_default) });
    } else {
      setEditingAddressId(null);
      setAddressForm({ recipient_name: '', phone: '', address_line: '', is_default: addresses.length === 0 });
    }
    setAddressFormOpen(true);
  };

  const saveAddress = async (event) => {
    event.preventDefault();
    setError('');
    setAddressSaving(true);
    try {
      if (editingAddressId) {
        await axios.put(`/api/addresses/${editingAddressId}`, addressForm, { headers: authHeaders() });
      } else {
        await axios.post('/api/addresses', addressForm, { headers: authHeaders() });
      }
      const { data } = await axios.get('/api/addresses', { headers: authHeaders() });
      setAddresses(Array.isArray(data) ? data : []);
      closeAddressForm();
      notify(editingAddressId ? 'Đã cập nhật địa chỉ giao hàng' : 'Đã thêm địa chỉ giao hàng');
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể lưu địa chỉ giao hàng. Vui lòng kiểm tra lại thông tin.');
    } finally {
      setAddressSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <>
      <div className="page-banner">
        <div className="container">
          <div className="breadcrumb">
            <Link to="/">Trang chủ</Link>
            <span>/</span>
            <span>Tài khoản</span>
          </div>
          <h1>Xin chào, {user.name?.split(' ')[0]}</h1>
        </div>
      </div>

      <div className="container account-layout">
        <aside className="account-menu">
          <button
            type="button"
            className={tab === 'profile' ? 'active' : ''}
            onClick={() => {
              setTab('profile');
              setError('');
            }}
          >
            <UserRound size={17} /> Thông tin cá nhân
          </button>
          <button
            type="button"
            className={tab === 'password' ? 'active' : ''}
            onClick={() => {
              setTab('password');
              setError('');
            }}
          >
            <Lock size={17} /> Đổi mật khẩu
          </button>
          <button
            type="button"
            className={tab === 'orders' ? 'active' : ''}
            onClick={() => {
              setTab('orders');
              setError('');
            }}
          >
            <Package size={17} /> Lịch sử đơn hàng
          </button>
          <button type="button" className={tab === 'addresses' ? 'active' : ''} onClick={() => { setTab('addresses'); setError(''); }}><MapPin size={17} /> Sổ địa chỉ</button>
          <Link className="account-menu-link" to="/favorites"><UserRound size={17} /> Sách yêu thích</Link>
          <button type="button" className="logout-link" onClick={handleLogout}>
            <LogOut size={17} /> Đăng xuất
          </button>
        </aside>

        <div className="account-panel">
          {error && <div className="account-error">{error}</div>}
          {tab === 'profile' && (
            <form onSubmit={updateProfile}>
              <h3>Thông tin tài khoản</h3>
              <div className="field">
                <label>Họ và tên</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>Email</label>
                <input value={user.email || ''} readOnly />
              </div>
              <div className="field">
                <label>Số điện thoại</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Địa chỉ giao hàng</label>
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
              <button className="btn btn-primary" disabled={loading}>
                {loading ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </form>
          )}
          {tab === 'password' && (
            <form onSubmit={changePassword}>
              <h3>Đổi mật khẩu</h3>
              <div className="field">
                <label>Mật khẩu hiện tại</label>
                <input
                  type="password"
                  value={password.currentPassword}
                  onChange={(e) => setPassword({ ...password, currentPassword: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>Mật khẩu mới</label>
                <input
                  type="password"
                  value={password.newPassword}
                  onChange={(e) => setPassword({ ...password, newPassword: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>Xác nhận mật khẩu mới</label>
                <input
                  type="password"
                  value={password.confirmPassword}
                  onChange={(e) => setPassword({ ...password, confirmPassword: e.target.value })}
                  required
                />
              </div>
              <button className="btn btn-primary" disabled={loading}>
                {loading ? 'Đang cập nhật...' : 'Đổi mật khẩu'}
              </button>
            </form>
          )}
          {tab === 'orders' && (
            <>
              <h3>Lịch sử đơn hàng</h3>
              {ordersLoading ? <p>Đang tải đơn hàng…</p> : orders.length === 0 ? <p>Bạn chưa có đơn hàng nào.</p> : orders.map((order) => (
                <div className="order-row" key={order.id}>
                  <div>
                    <strong>Đơn hàng #{order.id}</strong>
                    <div style={{ color: 'var(--muted)', fontSize: 12, marginTop: 3 }}>
                      {new Date(order.created_at).toLocaleString('vi-VN')}
                    </div>
                    <div style={{ color: 'var(--muted)', fontSize: 12, marginTop: 3 }}>{order.payment_method === 'cod' ? 'Thanh toán khi nhận hàng' : 'Chuyển khoản'}</div>
                  </div>
                  <strong>{formatMoney(order.total)}</strong>
                  <span className="status">{ORDER_STATUS_LABELS[order.status] || order.status}</span>
                  <div className="order-row-actions">
                    <button className="btn btn-outline btn-sm order-detail-trigger" type="button" onClick={() => openOrderDetail(order.id)}><Eye size={14} /> Chi tiết</button>
                    {order.status === 'completed' && (order.review_id
                      ? <span className="order-reviewed-label">Đã đánh giá</span>
                      : <button className="btn btn-primary btn-sm order-detail-trigger" type="button" onClick={() => openOrderDetail(order.id)}><Star size={14} /> Đánh giá</button>)}
                    {['pending', 'confirmed'].includes(order.status) && <button className="btn btn-outline btn-sm" type="button" onClick={async () => {
                    try {
                      await axios.put(`/api/orders/${order.id}/cancel`, {}, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
                      setOrders((rows) => rows.map((row) => row.id === order.id ? { ...row, status: 'cancelled' } : row));
                      notify('Đã hủy đơn hàng');
                    } catch (err) { notify(err.response?.data?.message || 'Không thể hủy đơn hàng', 'error'); }
                    }}>Hủy đơn</button>}
                  </div>
                </div>
              ))}
            </>
          )}
          {tab === 'addresses' && (
            <section>
              <h3>Sổ địa chỉ nhận hàng</h3>
              {addresses.map((address) => <article className="account-address-card" key={address.id}>
                <div><strong>{address.recipient_name}</strong> · {address.phone} {address.is_default ? <span className="status">Mặc định</span> : null}<p>{address.address_line}</p></div>
                <div className="account-address-actions"><button type="button" className="btn btn-outline btn-sm" onClick={() => openAddressForm(address)}>Sửa</button><button type="button" className="btn btn-outline btn-sm" aria-label="Xóa địa chỉ" onClick={async () => { try { await axios.delete(`/api/addresses/${address.id}`, { headers: authHeaders() }); setAddresses((rows) => rows.filter((row) => row.id !== address.id)); notify('Đã xóa địa chỉ'); } catch (err) { setError(err.response?.data?.message || 'Không thể xóa địa chỉ'); } }}><Trash2 size={15} /></button></div>
              </article>)}
              {!addresses.length && <p>Bạn chưa lưu địa chỉ nhận hàng nào.</p>}
              <button type="button" className="btn btn-primary account-add-address" onClick={() => openAddressForm()}><Plus size={16} /> Thêm địa chỉ giao hàng</button>
            </section>
          )}
        </div>
      </div>
      {addressFormOpen && <div className="login-backdrop address-edit-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeAddressForm(); }}>
        <form className="address-edit-modal" onSubmit={saveAddress} role="dialog" aria-modal="true" aria-labelledby="address-edit-title">
          <button type="button" className="login-modal-close" aria-label="Đóng biểu mẫu địa chỉ" onClick={closeAddressForm}><X size={19} /></button>
          <span className="eyebrow">SỔ ĐỊA CHỈ</span>
          <h2 id="address-edit-title">{editingAddressId ? 'Sửa địa chỉ giao hàng' : 'Thêm địa chỉ giao hàng'}</h2>
          {error && <div className="account-error" role="alert">{error}</div>}
          <div className="field"><label>Người nhận</label><input autoFocus required value={addressForm.recipient_name} onChange={(event) => setAddressForm({ ...addressForm, recipient_name: event.target.value })} /></div>
          <div className="field"><label>Số điện thoại</label><input required type="tel" value={addressForm.phone} onChange={(event) => setAddressForm({ ...addressForm, phone: event.target.value })} /></div>
          <div className="field"><label>Địa chỉ giao hàng</label><textarea required rows={3} value={addressForm.address_line} onChange={(event) => setAddressForm({ ...addressForm, address_line: event.target.value })} /></div>
          <label className="address-default-check"><input type="checkbox" checked={addressForm.is_default} onChange={(event) => setAddressForm({ ...addressForm, is_default: event.target.checked })} /> Đặt làm địa chỉ mặc định</label>
          <div className="address-edit-actions"><button type="button" className="btn btn-outline" onClick={closeAddressForm}>Đóng</button><button type="submit" className="btn btn-primary" disabled={addressSaving}><Plus size={16} /> {addressSaving ? 'Đang lưu...' : editingAddressId ? 'Lưu địa chỉ' : 'Thêm địa chỉ'}</button></div>
        </form>
      </div>}
      {selectedOrder && <div className="login-backdrop order-detail-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedOrder(null); }}>
        <section className="order-detail-modal" role="dialog" aria-modal="true" aria-labelledby="order-detail-title">
          <button type="button" className="login-modal-close" aria-label="Đóng chi tiết đơn hàng" onClick={() => setSelectedOrder(null)}><X size={19} /></button>
          {orderDetailLoading ? <div className="order-detail-loading">Đang tải chi tiết đơn hàng…</div> : <>
            <header className="order-detail-heading"><span className="order-detail-icon"><Package size={20} /></span><div><span className="eyebrow">CHI TIẾT ĐƠN HÀNG</span><h2 id="order-detail-title">Đơn hàng #{selectedOrder.id}</h2><p>{selectedOrder.created_at ? new Date(selectedOrder.created_at).toLocaleString('vi-VN') : ''}</p></div></header>
            <div className="order-detail-meta"><span className={`order-detail-status status-${selectedOrder.status}`}>{ORDER_STATUS_LABELS[selectedOrder.status] || selectedOrder.status}</span><span>{selectedOrder.payment_method === 'cod' ? 'Thanh toán khi nhận hàng' : 'Chuyển khoản / thẻ'}</span></div>
            <div className="order-detail-items">{(selectedOrder.items || []).map((item, index) => <article className="order-detail-item" key={item.id || `${item.product_id}-${index}`}><div><strong>{item.product_name}</strong><small>{formatMoney(item.price)} × {item.quantity}</small></div><strong>{formatMoney(Number(item.price) * Number(item.quantity))}</strong></article>)}</div>
            {selectedOrder.status === 'completed' ? (selectedOrder.review ? <section className="order-review-receipt"><div><span className="eyebrow">ĐÁNH GIÁ ĐÃ GỬI</span><h3>{selectedOrder.items?.find((item) => Number(item.product_id) === Number(selectedOrder.review.product_id))?.product_name || 'Sản phẩm trong đơn hàng'}</h3></div><span className="review-stars">{'★'.repeat(Number(selectedOrder.review.rating))}{'☆'.repeat(5 - Number(selectedOrder.review.rating))}</span>{selectedOrder.review.comment && <p>{selectedOrder.review.comment}</p>}<small>{new Date(selectedOrder.review.created_at).toLocaleDateString('vi-VN')}</small></section> : <form className="order-review-form" onSubmit={submitOrderReview}><div><span className="eyebrow">ĐƠN HÀNG ĐÃ GIAO</span><h3>Đánh giá một sản phẩm trong đơn</h3><p>Mỗi đơn hàng chỉ gửi được một đánh giá.</p></div>
              {selectedOrder.items?.some((item) => item.product_id) ? <>
                <label className="review-order-select">Sản phẩm muốn đánh giá<select value={reviewProductId} onChange={(event) => setReviewProductId(event.target.value)} required>{selectedOrder.items.filter((item) => item.product_id).map((item) => <option key={item.product_id} value={item.product_id}>{item.product_name}</option>)}</select></label>
                <fieldset className="review-rating-picker"><legend>Chọn số sao *</legend><div>{[1, 2, 3, 4, 5].map((star) => <button key={star} type="button" className={orderReviewRating >= star ? 'selected' : ''} aria-pressed={orderReviewRating === star} aria-label={`${star} sao`} onClick={() => setOrderReviewRating(star)}><span>{star}</span><Star size={19} fill={orderReviewRating >= star ? 'currentColor' : 'none'} /></button>)}</div><small>{orderReviewRating} / 5 sao</small></fieldset>
                <label className="review-comment-field">Nhận xét (không bắt buộc)<textarea rows={3} maxLength={5000} value={orderReviewComment} onChange={(event) => setOrderReviewComment(event.target.value)} placeholder="Chia sẻ trải nghiệm của bạn..." /></label>
                {orderReviewError && <p className="review-submit-error" role="alert">{orderReviewError}</p>}
                <button type="submit" className="btn btn-primary" disabled={orderReviewSaving}>{orderReviewSaving ? 'Đang gửi…' : 'Gửi đánh giá đơn hàng'}</button>
              </> : <p className="review-eligibility-note">Sản phẩm trong đơn không còn khả dụng để nhận đánh giá.</p>}
            </form>) : null}
            <div className="order-detail-totals"><div><span>Tạm tính</span><span>{formatMoney(selectedOrder.subtotal)}</span></div><div><span>Giảm giá</span><span>−{formatMoney(selectedOrder.discount_amount)}</span></div><div><span>Phí vận chuyển</span><span>{formatMoney(selectedOrder.shipping_fee)}</span></div><div className="order-detail-grand-total"><strong>Tổng thanh toán</strong><strong>{formatMoney(selectedOrder.total)}</strong></div></div>
            <section className="order-detail-shipping"><h3>Thông tin nhận hàng</h3><strong>{selectedOrder.shipping_name}</strong><span>{selectedOrder.shipping_phone}</span><p>{selectedOrder.shipping_address}</p></section>
            {selectedOrder.history?.length > 0 && <section className="order-detail-history"><h3>Tiến trình đơn hàng</h3><ol>{selectedOrder.history.map((entry) => <li key={entry.id}><span className="order-history-dot" /><div><strong>{ORDER_STATUS_LABELS[entry.to_status] || entry.to_status}</strong><small>{new Date(entry.created_at).toLocaleString('vi-VN')}{entry.note ? ` · ${entry.note}` : ''}</small></div></li>)}</ol></section>}
          </>}
        </section>
      </div>}
    </>
  );
}
