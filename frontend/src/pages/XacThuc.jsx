import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, X } from 'lucide-react';
import { useStore } from '../context/NguCanhCuaHang';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { setUser, notify } = useStore();
  const navigate = useNavigate();

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event) => { if (event.key === 'Escape') navigate('/', { replace: true }); };
    document.addEventListener('keydown', closeOnEscape);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', closeOnEscape); };
  }, [navigate]);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError('Email không hợp lệ');
      return;
    }
    setLoading(true);
    try {
      const r = await axios.post('/api/auth/login', { email, password });
      localStorage.setItem('token', r.data.token);
      localStorage.setItem('user', JSON.stringify(r.data.user));
      setUser(r.data.user);
      notify('Đăng nhập thành công');
      navigate(r.data.user.role === 'admin' ? '/admin' : r.data.user.role === 'staff' ? '/staff' : '/');
    } catch (err) {
      const status = err.response?.status;
      const apiMessage = typeof err.response?.data === 'string' ? '' : err.response?.data?.message;
      setError(apiMessage || (status === 404
        ? 'Vercel chua route duoc /api/auth/login. Kiem tra Root Directory va deploy lai.'
        : status === 503 || (status >= 500)
          ? 'May chu chua ket noi duoc database. Kiem tra DB_HOST/DB_NAME tren Vercel va redeploy.'
          : !err.response
            ? 'Khong ket noi duoc API. Kiem tra deployment va thu lai.'
            : 'Dang nhap that bai. Vui long kiem tra email va mat khau.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) navigate('/', { replace: true }); }}>
      <form className="login-modal-card" onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="login-modal-title">
        <button type="button" className="login-modal-close" aria-label="Đóng đăng nhập" onClick={() => navigate('/', { replace: true })}><X size={20} /></button>
        <span className="eyebrow">Chào mừng trở lại</span>
        <h1 id="login-modal-title">Đăng nhập</h1>
        {error && <div className="account-error">{error}</div>}
        <div className="field">
          <label>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@gmail.com"
            required
          />
        </div>
        <div className="field">
          <label>Mật khẩu</label>
          <div className="password-wrap">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
            <button
              type="button"
              className="password-toggle"
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
        <button className="btn btn-primary" disabled={loading}>
          {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </button>
        <div className="auth-alt">
          Chưa có tài khoản? <Link to="/register">Tạo tài khoản</Link>
        </div>
      </form>
    </div>
  );
}

export function Register() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', address: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { notify } = useStore();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
      setError('Mật khẩu tối thiểu 8 ký tự, gồm chữ và số');
      return;
    }
    setLoading(true);
    try {
      await axios.post('/api/auth/register', form);
      notify('Tạo tài khoản thành công, vui lòng đăng nhập');
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể tạo tài khoản');
    } finally {
      setLoading(false);
    }
  };

  const set = (key, value) => setForm((v) => ({ ...v, [key]: value }));

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={submit}>
        <span className="eyebrow">Gia nhập ThuDong Bookstore</span>
        <h1>Tạo tài khoản</h1>
        {error && <div className="account-error">{error}</div>}
        <div className="field">
          <label>Họ và tên</label>
          <input
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            placeholder="Nguyễn Minh Anh"
            required
          />
        </div>
        <div className="field">
          <label>Email</label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
            placeholder="name@gmail.com"
            required
          />
        </div>
        <div className="field">
          <label>Số điện thoại</label>
          <input
            value={form.phone}
            onChange={(e) => set('phone', e.target.value)}
            placeholder="0901 234 567"
          />
        </div>
        <div className="field">
          <label>Mật khẩu</label>
          <div className="password-wrap">
            <input
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={(e) => set('password', e.target.value)}
              placeholder="Ít nhất 8 ký tự (chữ và số)"
              required
            />
            <button
              type="button"
              className="password-toggle"
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
        <button className="btn btn-primary" disabled={loading}>
          {loading ? 'Đang tạo...' : 'Đăng ký'}
        </button>
        <div className="auth-alt">
          Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
        </div>
      </form>
    </div>
  );
}
