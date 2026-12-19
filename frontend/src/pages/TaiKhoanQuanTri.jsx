import { useEffect, useState } from 'react';
import { Eye, KeyRound, Lock, Plus, Search, Shield, Unlock, UserPlus, X } from 'lucide-react';
import { useStore } from '../context/NguCanhCuaHang';
import { adminGet, adminPatch, adminPost, adminPut, currency, formatDateTime } from '../utils/apiQuanTri';

const WORK_STATUS_LABELS = { working: 'Đang làm việc', on_leave: 'Tạm nghỉ', inactive: 'Ngừng làm việc' };
const ACCOUNT_STATUS_LABELS = { active: 'Hoạt động', locked: 'Đã khóa', suspended: 'Tạm đình chỉ' };

export default function AdminAccounts() {
  const { notify } = useStore();
  const [tab, setTab] = useState('accounts');
  const [accounts, setAccounts] = useState([]);
  const [staffData, setStaffData] = useState({ availablePermissions: [], staff: [] });
  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [detail, setDetail] = useState(null);
  const [staffHistory, setStaffActivity] = useState(null);
  const [tempPassInfo, setTempPassInfo] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState(null);
  const [permModal, setPermModal] = useState(null);
  const [confirmCreatePassword, setConfirmCreatePassword] = useState('');

  const [createForm, setCreateForm] = useState({
    name: '', email: '', password: '', phone: '', address: '', role: 'staff', staff_title: 'Nhân viên bán hàng', permissions: []
  });

  const loadAccounts = async () => {
    try {
      const res = await adminGet('/api/admin/accounts', { q, role: roleFilter, status: statusFilter });
      setAccounts(res.data || []);
    } catch (err) {
      notify(err.response?.data?.message || 'Không tải được danh sách tài khoản', 'error');
    }
  };

  const loadStaff = async () => {
    try {
      const res = await adminGet('/api/admin/staff');
      setStaffData(res.data || { availablePermissions: [], staff: [] });
    } catch (err) {
      notify(err.response?.data?.message || 'Không tải được danh sách nhân viên', 'error');
    }
  };

  useEffect(() => { loadAccounts(); }, [q, roleFilter, statusFilter]);
  useEffect(() => { if (tab === 'staff') loadStaff(); }, [tab]);

  const openDetail = async (id) => {
    try {
      const res = await adminGet(`/api/admin/accounts/${id}`);
      setDetail(res.data);
    } catch (err) {
      notify(err.response?.data?.message || 'Không tải được chi tiết tài khoản', 'error');
    }
  };

  const openStaffActivity = async (staff) => {
    try {
      const res = await adminGet(`/api/admin/staff/${staff.id}/orders/history`);
      setStaffActivity({ staff, ...res.data });
    } catch (err) {
      notify(err.response?.data?.message || 'Không tải được lịch sử nhân viên', 'error');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (createForm.password !== confirmCreatePassword) {
      notify('Mật khẩu xác nhận chưa khớp.', 'error');
      return;
    }
    try {
      await adminPost('/api/admin/accounts', createForm);
      notify('Đã tạo tài khoản thành công');
      setShowCreate(false);
      setCreateForm({ name: '', email: '', password: '', phone: '', address: '', role: 'staff', staff_title: 'Nhân viên bán hàng', permissions: [] });
      setConfirmCreatePassword('');
      await Promise.all([loadAccounts(), loadStaff()]);
    } catch (err) {
      notify(err.response?.data?.message || 'Không tạo được tài khoản', 'error');
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      await adminPut(`/api/admin/accounts/${editing.id}`, editing);
      notify('Cập nhật tài khoản thành công');
      setEditing(null);
      await Promise.all([loadAccounts(), loadStaff()]);
    } catch (err) {
      notify(err.response?.data?.message || 'Không cập nhật được tài khoản', 'error');
    }
  };

  const toggleLock = async (acc) => {
    const nextStatus = acc.account_status === 'active' ? 'locked' : 'active';
    try {
      await adminPatch(`/api/admin/accounts/${acc.id}/status`, { status: nextStatus });
      notify(nextStatus === 'active' ? 'Đã mở khóa tài khoản' : 'Đã khóa tài khoản');
      await Promise.all([loadAccounts(), loadStaff()]);
    } catch (err) {
      notify(err.response?.data?.message || 'Thao tác thất bại', 'error');
    }
  };

  const handleResetPassword = async (acc) => {
    try {
      const res = await adminPost(`/api/admin/accounts/${acc.id}/reset-password`, {});
      setTempPassInfo({ email: acc.email, password: res.data.temporaryPassword });
      notify('Đã đặt lại mật khẩu tạm thời an toàn');
    } catch (err) {
      notify(err.response?.data?.message || 'Không đặt lại được mật khẩu', 'error');
    }
  };

  const handleWorkStatus = async (staffId, work_status) => {
    try {
      await adminPatch(`/api/admin/staff/${staffId}/work-status`, { work_status });
      notify('Đã cập nhật trạng thái làm việc');
      await loadStaff();
    } catch (err) {
      notify(err.response?.data?.message || 'Không cập nhật được trạng thái', 'error');
    }
  };

  const handleSavePermissions = async () => {
    try {
      await adminPut(`/api/admin/staff/${permModal.id}/permissions`, { permissions: permModal.permissions });
      notify('Đã cập nhật phân quyền nhân viên');
      setPermModal(null);
      await loadStaff();
    } catch (err) {
      notify(err.response?.data?.message || 'Không cập nhật được quyền', 'error');
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-dashboard-heading">
        <div>
          <span className="admin-eyebrow">QUẢN TRỊ NHÂN SỰ &amp; TÀI KHOẢN</span>
          <h1>Tài khoản &amp; Nhân viên</h1>
          <p>Quản lý tài khoản khách hàng, tạo tài khoản nhân viên, phân quyền và theo dõi lịch sử hoạt động.</p>
        </div>
        <div className="admin-actions-inline">
          <div className="admin-pill-tabs">
            <button type="button" className={tab === 'accounts' ? 'active' : ''} onClick={() => setTab('accounts')}>Tài khoản ({accounts.length})</button>
            <button type="button" className={tab === 'staff' ? 'active' : ''} onClick={() => setTab('staff')}>Nhân viên &amp; Quyền</button>
          </div>
          <button type="button" className="admin-primary-btn" onClick={() => { setConfirmCreatePassword(''); setShowCreate(true); loadStaff(); }}><UserPlus size={15} /> Tạo tài khoản nhân viên</button>
        </div>
      </div>

      {tempPassInfo && (
        <div className="admin-data-warning">
          <KeyRound size={16} />
          <span>Mật khẩu tạm thời cho <strong>{tempPassInfo.email}</strong>: <code>{tempPassInfo.password}</code> (chỉ hiển thị một lần, người dùng phải đổi khi đăng nhập).</span>
          <button type="button" className="admin-btn-xs" onClick={() => setTempPassInfo(null)}>Đóng</button>
        </div>
      )}

      {tab === 'accounts' && (
        <section className="admin-panel">
          <div className="admin-toolbar">
            <div className="admin-search">
              <Search size={15} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên, email, số điện thoại..." />
            </div>
            <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="">Tất cả vai trò</option>
              <option value="customer">Khách hàng</option>
              <option value="staff">Nhân viên</option>
              <option value="admin">Admin</option>
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">Tất cả trạng thái</option>
              <option value="active">Hoạt động</option>
              <option value="locked">Đã khóa</option>
              <option value="suspended">Tạm đình chỉ</option>
            </select>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Tài khoản</th><th>Liên hệ</th><th>Vai trò</th><th>Trạng thái</th><th>Đơn hàng</th><th>Đăng nhập cuối</th><th>Thao tác</th></tr>
              </thead>
              <tbody>
                {accounts.map((acc) => (
                  <tr key={acc.id}>
                    <td><strong>{acc.name}</strong><br /><small className="admin-muted">{acc.email}</small></td>
                    <td>{acc.phone || '—'}</td>
                    <td><span className="admin-badge">{acc.role}</span></td>
                    <td><span className={`admin-badge ${acc.account_status === 'active' ? 'ok' : 'danger'}`}>{ACCOUNT_STATUS_LABELS[acc.account_status] || acc.account_status}</span></td>
                    <td>{acc.order_count} ({currency(acc.total_spent)})</td>
                    <td>{formatDateTime(acc.last_login_at)}</td>
                    <td>
                      <div className="admin-row-actions">
                        <button type="button" title="Chi tiết" onClick={() => openDetail(acc.id)}><Eye size={14} /></button>
                        <button type="button" title="Sửa" onClick={() => setEditing({ ...acc })}>Sửa</button>
                        <button type="button" title={acc.account_status === 'active' ? 'Khóa' : 'Mở khóa'} onClick={() => toggleLock(acc)}>
                          {acc.account_status === 'active' ? <Lock size={14} /> : <Unlock size={14} />}
                        </button>
                        <button type="button" title="Đặt lại mật khẩu an toàn" onClick={() => handleResetPassword(acc)}><KeyRound size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'staff' && (
        <section className="admin-panel">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Nhân viên</th><th>Chức danh</th><th>Trạng thái làm việc</th><th>Tài khoản</th><th>Quyền chức năng</th><th>Đơn phụ trách</th><th>Thao tác</th></tr>
              </thead>
              <tbody>
                {staffData.staff.map((st) => (
                  <tr key={st.id}>
                    <td><strong>{st.name}</strong><br /><small className="admin-muted">{st.email}</small></td>
                    <td>{st.staff_title || (st.role === 'admin' ? 'Quản trị viên' : 'Nhân viên')}</td>
                    <td>
                      <select value={st.work_status || 'working'} onChange={(e) => handleWorkStatus(st.id, e.target.value)}>
                        <option value="working">Đang làm việc</option>
                        <option value="on_leave">Tạm nghỉ</option>
                        <option value="inactive">Ngừng làm việc</option>
                      </select>
                    </td>
                    <td><span className={`admin-badge ${st.account_status === 'active' ? 'ok' : 'danger'}`}>{ACCOUNT_STATUS_LABELS[st.account_status] || 'Hoạt động'}</span></td>
                    <td>
                      <div className="admin-tag-wrap">
                        {st.role === 'admin' ? <span className="admin-badge ok">Toàn quyền</span> : st.permissions.length ? st.permissions.map((p) => <span key={p} className="admin-badge">{p}</span>) : <span className="admin-muted">Chưa gán quyền</span>}
                      </div>
                    </td>
                    <td>{st.assigned_orders || 0}</td>
                    <td>
                      <div className="admin-row-actions">
                        <button type="button" onClick={() => setPermModal({ ...st })}><Shield size={14} /> Quyền</button>
                        <button type="button" onClick={() => setEditing({ ...st })}>Sửa</button>
                        <button type="button" onClick={() => toggleLock(st)}>{st.account_status === 'active' ? 'Khóa' : 'Mở'}</button>
                        <button type="button" onClick={() => openStaffActivity(st)}>Hoạt động</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {showCreate && (
        <div className="admin-modal-backdrop admin-employee-backdrop">
          <form className="admin-modal admin-employee-modal" onSubmit={handleCreate}>
            <button type="button" className="admin-modal-close" aria-label="Đóng biểu mẫu" title="Đóng" onClick={() => { setShowCreate(false); setConfirmCreatePassword(''); setCreateForm({ name: '', email: '', password: '', phone: '', address: '', role: 'staff', staff_title: 'Nhân viên bán hàng', permissions: [] }); }}><X size={18} /></button>
            <div className="admin-employee-hero"><span><UserPlus size={22} /></span><div><small>THÊM NHÂN SỰ</small><h3>Tạo tài khoản nhân viên</h3><p>Cấp thông tin đăng nhập và quyền truy cập cho nhân viên mới.</p></div></div>
            <section className="admin-employee-section"><h4>Thông tin cá nhân</h4><div className="admin-form-grid employee-form-grid">
              <label>Họ và tên *<input autoFocus required maxLength={100} value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} placeholder="Nguyễn Văn An" /></label>
              <label>Email đăng nhập *<input type="email" required value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} placeholder="nhanvien@example.com" /></label>
              <label>Số điện thoại<input type="tel" maxLength={20} value={createForm.phone} onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })} placeholder="09xx xxx xxx" /></label>
              <label>Chức danh<select value={createForm.staff_title} onChange={(e) => setCreateForm({ ...createForm, staff_title: e.target.value })}><option>Nhân viên bán hàng</option><option>Nhân viên xử lý đơn hàng</option><option>Nhân viên kho</option><option>Nhân viên chăm sóc khách hàng</option></select></label>
            </div><div className="employee-role-note"><Shield size={16} /><span>Vai trò tài khoản: <strong>Nhân viên</strong></span></div></section>
            <section className="admin-employee-section"><h4>Thiết lập đăng nhập</h4><div className="admin-form-grid employee-form-grid">
              <label>Mật khẩu tạm thời *<input type="password" autoComplete="new-password" required minLength={8} pattern="(?=.*[A-Za-z])(?=.*\d).{8,}" title="Tối thiểu 8 ký tự, gồm chữ và số" value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} placeholder="Tối thiểu 8 ký tự, gồm chữ và số" /></label>
              <label>Xác nhận mật khẩu *<input type="password" autoComplete="new-password" required minLength={8} value={confirmCreatePassword} onChange={(e) => setConfirmCreatePassword(e.target.value)} placeholder="Nhập lại mật khẩu" /></label>
            </div></section>
            <section className="admin-employee-section"><div className="employee-permission-heading"><div><h4>Quyền truy cập ban đầu</h4><p>Chỉ cấp các chức năng cần thiết cho công việc.</p></div><span>{createForm.permissions.length} quyền</span></div><div className="admin-check-grid employee-permission-grid">
              {staffData.availablePermissions.map((perm) => (
                <label key={perm.key}>
                  <input
                    type="checkbox"
                    checked={createForm.permissions.includes(perm.key)}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...createForm.permissions, perm.key]
                        : createForm.permissions.filter((k) => k !== perm.key);
                      setCreateForm({ ...createForm, permissions: next });
                    }}
                  />
                  {perm.label}
                </label>
              ))}
              {!staffData.availablePermissions.length && <p className="admin-muted">Đang tải danh sách quyền…</p>}
            </div></section>
            <div className="admin-modal-actions">
              <button type="button" onClick={() => { setShowCreate(false); setConfirmCreatePassword(''); }}>Hủy</button>
              <button type="submit" className="admin-primary-btn"><UserPlus size={15} /> Tạo nhân viên</button>
            </div>
          </form>
        </div>
      )}

      {editing && (
        <div className="admin-modal-backdrop">
          <form className="admin-modal" onSubmit={handleSaveEdit}>
            <button type="button" className="admin-modal-close" aria-label="Đóng biểu mẫu" title="Đóng" onClick={() => setEditing(null)}><X size={18} /></button>
            <h3>Chỉnh sửa tài khoản: {editing.email}</h3>
            <div className="admin-form-grid">
              <label>Họ tên *<input required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></label>
              <label>Số điện thoại<input value={editing.phone || ''} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} /></label>
              <label>Vai trò
                <select value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value })}>
                  <option value="customer">Khách hàng</option>
                  <option value="staff">Nhân viên</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
              <label>Trạng thái tài khoản
                <select value={editing.account_status || 'active'} onChange={(e) => setEditing({ ...editing, account_status: e.target.value })}>
                  <option value="active">Hoạt động</option>
                  <option value="locked">Đã khóa</option>
                  <option value="suspended">Tạm đình chỉ</option>
                </select>
              </label>
              <label>Chức danh nhân viên<input value={editing.staff_title || ''} onChange={(e) => setEditing({ ...editing, staff_title: e.target.value })} /></label>
              <label>Trạng thái làm việc
                <select value={editing.work_status || 'working'} onChange={(e) => setEditing({ ...editing, work_status: e.target.value })}>
                  <option value="working">Đang làm việc</option>
                  <option value="on_leave">Tạm nghỉ</option>
                  <option value="inactive">Ngừng làm việc</option>
                </select>
              </label>
            </div>
            <label>Địa chỉ<input value={editing.address || ''} onChange={(e) => setEditing({ ...editing, address: e.target.value })} /></label>
            <div className="admin-modal-actions">
              <button type="button" onClick={() => setEditing(null)}>Hủy</button>
              <button type="submit" className="admin-primary-btn">Lưu thay đổi</button>
            </div>
          </form>
        </div>
      )}

      {permModal && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal">
            <h3>Phân quyền chức năng: {permModal.name}</h3>
            <p className="admin-muted">Chọn quyền được cấp hoặc bỏ chọn để thu hồi quyền.</p>
            <div className="admin-check-grid">
              {staffData.availablePermissions.map((perm) => (
                <label key={perm.key}>
                  <input
                    type="checkbox"
                    checked={permModal.permissions.includes(perm.key)}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...permModal.permissions, perm.key]
                        : permModal.permissions.filter((k) => k !== perm.key);
                      setPermModal({ ...permModal, permissions: next });
                    }}
                  />
                  {perm.label}
                </label>
              ))}
            </div>
            <div className="admin-modal-actions">
              <button type="button" onClick={() => setPermModal(null)}>Đóng</button>
              <button type="button" className="admin-primary-btn" onClick={handleSavePermissions}>Lưu phân quyền</button>
            </div>
          </div>
        </div>
      )}

      {detail && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal wide">
            <h3>Chi tiết tài khoản: {detail.name}</h3>
            <div className="admin-detail-grid">
              <div><strong>Email:</strong> {detail.email}</div>
              <div><strong>Điện thoại:</strong> {detail.phone || '—'}</div>
              <div><strong>Vai trò:</strong> {detail.role}</div>
              <div><strong>Trạng thái:</strong> {ACCOUNT_STATUS_LABELS[detail.account_status] || detail.account_status}</div>
              <div><strong>Tổng đơn:</strong> {detail.orderStats?.total_orders || 0}</div>
              <div><strong>Tổng chi tiêu:</strong> {currency(detail.orderStats?.total_spent || 0)}</div>
            </div>
            <h4>Lịch sử đăng nhập gần đây</h4>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Thời gian</th><th>Trạng thái</th><th>IP</th><th>Ghi chú</th></tr></thead>
                <tbody>
                  {detail.loginLogs?.length ? detail.loginLogs.map((l) => (
                    <tr key={l.id}><td>{formatDateTime(l.created_at)}</td><td><span className={`admin-badge ${l.status === 'success' ? 'ok' : 'danger'}`}>{l.status}</span></td><td>{l.ip_address || '—'}</td><td>{l.note || '—'}</td></tr>
                  )) : <tr><td colSpan={4} className="admin-muted">Chưa có lịch sử đăng nhập.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="admin-modal-actions">
              <button type="button" className="admin-primary-btn" onClick={() => setDetail(null)}>Đóng</button>
            </div>
          </div>
        </div>
      )}

      {staffHistory && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal wide">
            <h3>Hoạt động &amp; Xử lý đơn hàng: {staffHistory.staff.name}</h3>
            <h4>Lịch sử xử lý đơn hàng</h4>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Thời gian</th><th>Đơn hàng</th><th>Chuyển trạng thái</th><th>Ghi chú</th></tr></thead>
                <tbody>
                  {staffHistory.handledOrders?.length ? staffHistory.handledOrders.map((h) => (
                    <tr key={h.id}><td>{formatDateTime(h.created_at)}</td><td>#{h.order_id} · {h.shipping_name}</td><td>{h.from_status || 'mới'} → {h.to_status}</td><td>{h.note || '—'}</td></tr>
                  )) : <tr><td colSpan={4} className="admin-muted">Chưa xử lý đơn hàng nào.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="admin-modal-actions">
              <button type="button" className="admin-primary-btn" onClick={() => setStaffActivity(null)}>Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
