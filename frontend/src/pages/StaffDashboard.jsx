import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Package, ShoppingBag, Truck } from 'lucide-react';
import { adminGet, formatDateTime } from '../utils/adminApi';

export default function StaffDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminGet('/api/staff/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Không tải được dashboard nhân viên.'));
  }, []);

  const s = data?.summary || {};
  const perms = data?.permissions || [];

  return (
    <div className="admin-page">
      <div className="admin-dashboard-heading">
        <div>
          <span className="admin-eyebrow">STAFF WORKSPACE</span>
          <h1>Dashboard nhân viên</h1>
          <p>Tổng quan công việc được phân công và quyền hạn hiện tại của bạn.</p>
        </div>
        <span className="admin-live-badge"><i /> Đang làm việc</span>
      </div>

      {error && <div className="admin-data-warning"><AlertTriangle size={16} />{error}</div>}

      <section className="admin-stat-grid">
        <article className="admin-stat-card"><span><ShoppingBag size={18} /></span><small>Tổng đơn được phân công</small><strong>{s.assignedTotal ?? '—'}</strong></article>
        <article className="admin-stat-card"><span><Clock size={18} /></span><small>Đơn chờ xử lý</small><strong>{s.pendingCount ?? '—'}</strong></article>
        <article className="admin-stat-card"><span><Package size={18} /></span><small>Đơn đang xử lý</small><strong>{s.processingCount ?? '—'}</strong></article>
        <article className="admin-stat-card"><span><Truck size={18} /></span><small>Đơn cần giao / đang giao</small><strong>{s.shippingCount ?? '—'}</strong></article>
        <article className="admin-stat-card"><span><CheckCircle2 size={18} /></span><small>Đơn đã hoàn thành</small><strong>{s.completedCount ?? '—'}</strong></article>
      </section>

      <section className="admin-panel">
        <h3>Quyền chức năng được Admin cấp</h3>
        <div className="admin-tag-wrap">
          {perms.length ? perms.map((p) => <span key={p} className="admin-badge ok">{p}</span>) : <span className="admin-muted">Chưa được cấp quyền chức năng nào. Liên hệ Admin để được phân quyền.</span>}
        </div>
      </section>

      <div className="admin-grid-2">
        {data?.inventoryAlerts !== null && (
          <section className="admin-panel">
            <h3><AlertTriangle size={16} /> Cảnh báo tồn kho</h3>
            <div className="admin-alert-stack">
              {(data?.inventoryAlerts || []).map((p) => (
                <div key={p.id} className="admin-alert-item warn">
                  <span><strong>{p.name}</strong> ({p.sku})</span>
                  <b>Còn {p.stock} / ngưỡng {p.low_stock_threshold}</b>
                </div>
              ))}
              {(!data?.inventoryAlerts || data.inventoryAlerts.length === 0) && <p className="admin-muted">Không có sản phẩm sắp hết hàng.</p>}
            </div>
          </section>
        )}

        <section className="admin-panel">
          <h3>Lịch sử công việc của bản thân</h3>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Thời gian</th><th>Hành động</th><th>Chi tiết</th></tr></thead>
              <tbody>
                {(data?.recentWork || []).map((w) => (
                  <tr key={w.id}><td>{formatDateTime(w.created_at)}</td><td><span className="admin-badge">{w.action}</span></td><td>{w.detail || '—'}</td></tr>
                ))}
                {(!data?.recentWork || data.recentWork.length === 0) && <tr><td colSpan={3} className="admin-muted">Chưa có lịch sử thao tác.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
