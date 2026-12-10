import { useEffect, useState } from 'react';
import { BarChart2 } from 'lucide-react';
import { adminGet, currency, formatDateTime, ORDER_STATUS_LABELS } from '../utils/adminApi';

export default function StaffPerformance() {
  const [data, setData] = useState(null);

  useEffect(() => {
    adminGet('/api/staff/performance').then((res) => setData(res.data)).catch(() => {});
  }, []);

  const m = data?.metrics || {};

  return (
    <div className="admin-page">
      <div className="admin-dashboard-heading">
        <div>
          <span className="admin-eyebrow">HIỆU SUẤT CÁ NHÂN</span>
          <h1>Báo cáo công việc</h1>
          <p>Theo dõi số đơn đã xử lý, đơn đang phụ trách, lịch sử thao tác và hiệu suất cá nhân.</p>
        </div>
      </div>

      <section className="admin-stat-grid">
        <article className="admin-stat-card"><small>Tổng đơn phụ trách</small><strong>{m.totalAssigned ?? '—'}</strong></article>
        <article className="admin-stat-card"><small>Đơn đã hoàn thành</small><strong>{m.completedOrders ?? '—'}</strong></article>
        <article className="admin-stat-card"><small>Đơn đang phụ trách</small><strong>{m.activeOrders ?? '—'}</strong></article>
        <article className="admin-stat-card"><small>Hoàn thành hôm nay</small><strong>{m.completedToday ?? '—'}</strong></article>
        <article className="admin-stat-card"><small>Tỷ lệ hoàn thành</small><strong>{m.completionRate ?? 0}%</strong></article>
      </section>

      <div className="admin-grid-2">
        <section className="admin-panel">
          <h3><BarChart2 size={16} /> Lịch sử xử lý đơn hàng</h3>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Thời gian</th><th>Đơn hàng</th><th>Trạng thái</th><th>Giá trị</th></tr></thead>
              <tbody>
                {(data?.orderHistory || []).map((h) => (
                  <tr key={h.id}>
                    <td>{formatDateTime(h.created_at)}</td>
                    <td>#{h.order_id} · {h.shipping_name}</td>
                    <td>{ORDER_STATUS_LABELS[h.from_status] || 'Mới'} → {ORDER_STATUS_LABELS[h.to_status] || h.to_status}</td>
                    <td>{currency(h.total)}</td>
                  </tr>
                ))}
                {(!data?.orderHistory || data.orderHistory.length === 0) && <tr><td colSpan={4} className="admin-muted">Chưa có lịch sử xử lý đơn.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        <section className="admin-panel">
          <h3>Lịch sử thao tác cá nhân</h3>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Thời gian</th><th>Hành động</th><th>Chi tiết</th></tr></thead>
              <tbody>
                {(data?.actions || []).map((a) => (
                  <tr key={a.id}><td>{formatDateTime(a.created_at)}</td><td><span className="admin-badge">{a.action}</span></td><td>{a.detail || '—'}</td></tr>
                ))}
                {(!data?.actions || data.actions.length === 0) && <tr><td colSpan={3} className="admin-muted">Chưa có thao tác nào.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
