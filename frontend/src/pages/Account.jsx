import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { UserRound, Lock, Package, LogOut } from 'lucide-react';
import { useStore } from '../context/StoreContext';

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

  useEffect(() => {
    setForm({ name: user?.name || '', phone: user?.phone || '', address: user?.address || '' });
  }, [user]);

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
              <h3>Đơn hàng gần đây</h3>
              <div className="order-row">
                <div>
                  <strong>#PK-1001</strong>
                  <div style={{ color: 'var(--muted)', fontSize: 12, marginTop: 3 }}>
                    02/12/2026
                  </div>
                </div>
                <strong>286.000đ</strong>
                <span className="status">Đang xử lý</span>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
