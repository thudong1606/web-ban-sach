import { useState } from 'react';
import axios from 'axios';
import { Link, useSearchParams } from 'react-router-dom';

export function QuenMatKhau() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post('/api/auth/forgot-password', { email: email.trim() });
      setMessage(res.data?.message || 'Nếu email tồn tại, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu.');
    } catch {
      setMessage('Nếu email tồn tại, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={submit}>
        <span className="eyebrow">F03 · KHÔI PHỤC TÀI KHOẢN</span>
        <h1>Quên mật khẩu</h1>
        {message && <div style={{ padding: 10, borderRadius: 8, background: '#eefaf1', color: '#276749', fontSize: 13 }}>{message}</div>}
        <div className="field">
          <label>Email đã đăng ký</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@example.com" />
        </div>
        <button type="submit" className="btn-primary" disabled={loading} style={{ width: '100%' }}>
          {loading ? 'Đang gửi...' : 'Gửi hướng dẫn đặt lại'}
        </button>
        <p className="auth-switch"><Link to="/login">Quay lại đăng nhập</Link></p>
      </form>
    </div>
  );
}

export function DatLaiMatKhau() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return setErr('Mật khẩu cần ít nhất 8 ký tự gồm chữ và số.');
    }
    if (password !== confirm) return setErr('Mật khẩu nhập lại không khớp.');
    try {
      const res = await axios.post('/api/auth/reset-password', { token, password });
      setMsg(res.data?.message || 'Đã đổi mật khẩu. Vui lòng đăng nhập lại.');
    } catch (error) {
      setErr(error.response?.data?.message || 'Liên kết đã hết hạn hoặc không hợp lệ. Hãy yêu cầu lại.');
    }
  };

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={submit}>
        <span className="eyebrow">F03 · ĐẶT LẠI MẬT KHẨU</span>
        <h1>Đặt lại mật khẩu</h1>
        {err && <div className="account-error">{err}</div>}
        {msg && <div style={{ padding: 10, borderRadius: 8, background: '#eefaf1', color: '#276749', fontSize: 13 }}>{msg}</div>}
        <div className="field"><label>Mật khẩu mới</label><input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <div className="field"><label>Nhập lại mật khẩu</label><input type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} /></div>
        <button type="submit" className="btn-primary" style={{ width: '100%' }}>Lưu mật khẩu mới</button>
        <p className="auth-switch"><Link to="/login">Đăng nhập</Link></p>
      </form>
    </div>
  );
}
