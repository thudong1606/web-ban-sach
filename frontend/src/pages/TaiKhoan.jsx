import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { UserRound, Lock, Package, LogOut, MapPin, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../context/NguCanhCuaHang';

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
  const [addresses, setAddresses] = useState([]);
  const [addressForm, setAddressForm] = useState({ recipient_name: '', phone: '', address_line: '', is_default: false });
  const [editingAddressId, setEditingAddressId] = useState(null);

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
                  <strong>{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(order.total)}</strong>
                  <span className="status">{{ pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', shipping: 'Đang giao', completed: 'Đã giao', cancelled: 'Đã hủy' }[order.status] || order.status}</span>
                  {['pending', 'confirmed'].includes(order.status) && <button className="btn btn-outline btn-sm" type="button" onClick={async () => {
                    try {
                      await axios.put(`/api/orders/${order.id}/cancel`, {}, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
                      setOrders((rows) => rows.map((row) => row.id === order.id ? { ...row, status: 'cancelled' } : row));
                      notify('Đã hủy đơn hàng');
                    } catch (err) { notify(err.response?.data?.message || 'Không thể hủy đơn hàng', 'error'); }
                  }}>Hủy đơn</button>}
                </div>
              ))}
            </>
          )}
          {tab === 'addresses' && (
            <section>
              <h3>Sổ địa chỉ nhận hàng</h3>
              {addresses.map((address) => <article className="account-address-card" key={address.id}>
                <div><strong>{address.recipient_name}</strong> · {address.phone} {address.is_default ? <span className="status">Mặc định</span> : null}<p>{address.address_line}</p></div>
                <div className="account-address-actions"><button type="button" className="btn btn-outline btn-sm" onClick={() => { setEditingAddressId(address.id); setAddressForm({ recipient_name: address.recipient_name, phone: address.phone, address_line: address.address_line, is_default: Boolean(address.is_default) }); }}>Sửa</button><button type="button" className="btn btn-outline btn-sm" aria-label="Xóa địa chỉ" onClick={async () => { try { await axios.delete(`/api/addresses/${address.id}`, { headers: authHeaders() }); setAddresses((rows) => rows.filter((row) => row.id !== address.id)); notify('Đã xóa địa chỉ'); } catch (err) { setError(err.response?.data?.message || 'Không thể xóa địa chỉ'); } }}><Trash2 size={15} /></button></div>
              </article>)}
              {!addresses.length && <p>Bạn chưa lưu địa chỉ nhận hàng nào.</p>}
              <form className="account-address-form" onSubmit={async (event) => { event.preventDefault(); setError(''); try { if (editingAddressId) { await axios.put(`/api/addresses/${editingAddressId}`, addressForm, { headers: authHeaders() }); } else { await axios.post('/api/addresses', addressForm, { headers: authHeaders() }); } const { data } = await axios.get('/api/addresses', { headers: authHeaders() }); setAddresses(data); setEditingAddressId(null); setAddressForm({ recipient_name: '', phone: '', address_line: '', is_default: false }); notify('Đã lưu địa chỉ'); } catch (err) { setError(err.response?.data?.message || 'Không thể lưu địa chỉ'); } }}>
                <h4>{editingAddressId ? 'Cập nhật địa chỉ' : 'Thêm địa chỉ mới'}</h4>
                <div className="field"><label>Người nhận</label><input required value={addressForm.recipient_name} onChange={(event) => setAddressForm({ ...addressForm, recipient_name: event.target.value })} /></div>
                <div className="field"><label>Số điện thoại</label><input required type="tel" value={addressForm.phone} onChange={(event) => setAddressForm({ ...addressForm, phone: event.target.value })} /></div>
                <div className="field"><label>Địa chỉ</label><textarea required value={addressForm.address_line} onChange={(event) => setAddressForm({ ...addressForm, address_line: event.target.value })} /></div>
                <label className="address-default-check"><input type="checkbox" checked={addressForm.is_default} onChange={(event) => setAddressForm({ ...addressForm, is_default: event.target.checked })} /> Đặt làm địa chỉ mặc định</label>
                <div className="checkout-actions"><button type="submit" className="btn btn-primary"><Plus size={16} /> {editingAddressId ? 'Cập nhật địa chỉ' : 'Thêm địa chỉ'}</button>{editingAddressId && <button type="button" className="btn btn-outline" onClick={() => { setEditingAddressId(null); setAddressForm({ recipient_name: '', phone: '', address_line: '', is_default: false }); }}>Hủy sửa</button>}</div>
              </form>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
