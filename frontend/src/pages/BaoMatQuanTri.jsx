import { useState } from 'react';
import { Eye, EyeOff, KeyRound, ShieldCheck, X } from 'lucide-react';
import { useStore } from '../context/NguCanhCuaHang';
import { adminPut } from '../utils/apiQuanTri';
import { useNavigate } from 'react-router-dom';

export default function AdminSecurity() {
  const { notify } = useStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [visible, setVisible] = useState({ current: false, next: false, confirm: false });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!/[A-Za-z]/.test(form.newPassword) || !/\d/.test(form.newPassword) || form.newPassword.length < 8) {
      setError('Mật khẩu mới cần ít nhất 8 ký tự, gồm chữ và số.');
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      setError('Mật khẩu xác nhận chưa khớp.');
      return;
    }
    setSaving(true);
    try {
      await adminPut('/api/auth/password', { currentPassword: form.currentPassword, newPassword: form.newPassword });
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      notify('Đổi mật khẩu quản trị thành công.');
    } catch (err) {
      setError(err.response?.data?.message || 'Không đổi được mật khẩu. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  const passwordField = (key, label, hint) => <label className="security-field" key={key}>
    <span>{label}</span>
    <div className="security-input-wrap">
      <input type={visible[key] ? 'text' : 'password'} autoComplete={key === 'current' ? 'current-password' : 'new-password'} value={key === 'current' ? form.currentPassword : key === 'next' ? form.newPassword : form.confirmPassword} onChange={(event) => setForm((current) => ({ ...current, [key === 'current' ? 'currentPassword' : key === 'next' ? 'newPassword' : 'confirmPassword']: event.target.value }))} required />
      <button type="button" aria-label={visible[key] ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} onClick={() => setVisible((current) => ({ ...current, [key]: !current[key] }))}>{visible[key] ? <EyeOff size={17} /> : <Eye size={17} />}</button>
    </div>
    {hint && <small>{hint}</small>}
  </label>;

  return <div className="admin-page">
    <div className="admin-dashboard-heading"><div><span className="admin-eyebrow">BẢO MẬT TÀI KHOẢN</span><h1>Đổi mật khẩu</h1><p>Cập nhật mật khẩu quản trị để bảo vệ quyền truy cập hệ thống.</p></div></div>
    <div className="admin-security-layout security-page-backdrop">
      <aside className="admin-security-note"><span><ShieldCheck size={23} /></span><h2>Bảo vệ tài khoản</h2><p>Dùng mật khẩu riêng, không trùng mật khẩu ở website khác. Mật khẩu mới cần có chữ và số, tối thiểu 8 ký tự.</p></aside>
      <div className="admin-modal-backdrop admin-form-backdrop security-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) navigate('/admin'); }}>
      <form className="admin-security-card admin-security-modal" onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="security-modal-title">
        <button type="button" className="admin-modal-close" aria-label="Đóng" onClick={() => navigate('/admin')}><X size={18} /></button>
        <div className="admin-security-card-title"><span><KeyRound size={19} /></span><div><span className="admin-eyebrow">BẢO MẬT TÀI KHOẢN</span><h2 id="security-modal-title">Đổi mật khẩu</h2><p>Xác nhận mật khẩu hiện tại để cập nhật an toàn.</p></div></div>
        {error && <div className="account-error" role="alert">{error}</div>}
        {passwordField('current', 'Mật khẩu hiện tại')}
        {passwordField('next', 'Mật khẩu mới', 'Tối thiểu 8 ký tự, bao gồm ít nhất một chữ cái và một chữ số.')}
        {passwordField('confirm', 'Nhập lại mật khẩu mới')}
        <button className="admin-primary-btn admin-security-submit" disabled={saving}>{saving ? 'Đang cập nhật…' : 'Cập nhật mật khẩu'}</button>
      </form>
      </div>
    </div>
  </div>;
}
