import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Package, ShoppingBag, Truck } from 'lucide-react';
import { adminGet } from '../utils/apiQuanTri';

export default function StaffDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminGet('/api/staff/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Không tải được bảng điều khiển nhân viên.'));
  }, []);

  const summary = data?.summary || {};
  const permissions = data?.permissions || [];

  return (
    <div className="admin-page">
      <div className="admin-dashboard-heading">
        <div><span className="admin-eyebrow">NHÂN VIÊN</span><h1>Bảng điều khiển</h1><p>Tổng quan đơn hàng được phân công và quyền hiện tại.</p></div>
        <span className="admin-live-badge"><i /> Đang làm việc</span>
      </div>
      {error && <div className="admin-data-warning"><AlertTriangle size={16} />{error}</div>}
      <section className="admin-stat-grid">
        <article className="admin-stat-card"><span><ShoppingBag size={18} /></span><small>Đơn được phân công</small><strong>{summary.assignedTotal ?? '—'}</strong></article>
        <article className="admin-stat-card"><span><Clock size={18} /></span><small>Đơn chờ xử lý</small><strong>{summary.pendingCount ?? '—'}</strong></article>
        <article className="admin-stat-card"><span><Package size={18} /></span><small>Đơn đang xử lý</small><strong>{summary.processingCount ?? '—'}</strong></article>
        <article className="admin-stat-card"><span><Truck size={18} /></span><small>Đơn đang giao</small><strong>{summary.shippingCount ?? '—'}</strong></article>
        <article className="admin-stat-card"><span><CheckCircle2 size={18} /></span><small>Đơn hoàn thành</small><strong>{summary.completedCount ?? '—'}</strong></article>
      </section>
      <section className="admin-panel">
        <h3>Quyền được cấp</h3>
        <div className="admin-tag-wrap">{permissions.length ? permissions.map((permission) => <span key={permission} className="admin-badge ok">{permission}</span>) : <span className="admin-muted">Chưa được cấp quyền chức năng nào.</span>}</div>
      </section>
    </div>
  );
}
