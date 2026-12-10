import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  CircleDollarSign,
  Clock,
  Package,
  ShoppingBag,
  TrendingUp,
  UserCheck,
  Users
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { adminGet, currency, formatDateTime, ORDER_STATUS_LABELS } from '../utils/adminApi';

export default function AdminDashboard() {
  const { user } = useStore();
  const [period, setPeriod] = useState('day');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    adminGet('/api/admin/dashboard', { period })
      .then((res) => {
        if (!active) return;
        setData(res.data);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || 'Không tải được dữ liệu dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [period]);

  if (!user || !['admin', 'staff'].includes(user.role)) return null;

  const ov = data?.overview || {};
  const series = data?.revenueSeries || [];
  const maxRevenue = Math.max(1, ...series.map((s) => Number(s.revenue || 0)));

  return (
    <div className="admin-dashboard">
      <div className="admin-dashboard-heading">
        <div>
          <span className="admin-eyebrow">ADMIN WORKSPACE</span>
          <h1>Dashboard quản trị</h1>
          <p>Tổng quan doanh thu, đơn hàng, khách hàng, nhân viên, tồn kho và cảnh báo hệ thống.</p>
        </div>
        <span className="admin-live-badge"><i /> Hệ thống hoạt động</span>
      </div>

      {error && <div className="admin-data-warning"><AlertTriangle size={16} />{error}</div>}

      <section className="admin-stat-grid">
        <article className="admin-stat-card">
          <span><CircleDollarSign size={18} /></span>
          <small>Tổng doanh thu</small>
          <strong>{data ? currency(ov.totalRevenue) : '—'}</strong>
          <small className="admin-sub-metric">Hôm nay: {currency(ov.todayRevenue)} · Tháng: {currency(ov.monthRevenue)}</small>
        </article>
        <article className="admin-stat-card">
          <span><ShoppingBag size={18} /></span>
          <small>Tổng đơn hàng</small>
          <strong>{ov.totalOrders ?? '—'}</strong>
          <small className="admin-sub-metric">Cần xử lý: {data?.alerts?.pendingOrders?.length ?? 0} đơn</small>
        </article>
        <article className="admin-stat-card">
          <span><Users size={18} /></span>
          <small>Khách hàng</small>
          <strong>{ov.customers ?? '—'}</strong>
          <small className="admin-sub-metric">Hoạt động: {ov.activeCustomers ?? 0} · Mới 30d: +{ov.newCustomers30d ?? 0}</small>
        </article>
        <article className="admin-stat-card">
          <span><UserCheck size={18} /></span>
          <small>Nhân viên</small>
          <strong>{ov.staff ?? '—'}</strong>
          <small className="admin-sub-metric">Đang làm việc: {ov.activeStaff ?? 0}</small>
        </article>
        <article className="admin-stat-card">
          <span><Boxes size={18} /></span>
          <small>Tồn kho toàn hệ thống</small>
          <strong>{ov.totalStock ?? '—'}</strong>
          <small className="admin-sub-metric">Sắp hết: {ov.lowStock ?? 0} · Hết hàng: {ov.outOfStock ?? 0}</small>
        </article>
      </section>

      <div className="admin-grid-2">
        <section className="admin-panel">
          <div className="admin-panel-head">
            <div>
              <h3><TrendingUp size={16} /> Doanh thu theo {period === 'day' ? 'ngày' : period === 'month' ? 'tháng' : 'năm'}</h3>
              <small>Đơn hàng hợp lệ (không tính đơn đã hủy)</small>
            </div>
            <div className="admin-pill-tabs">
              <button type="button" className={period === 'day' ? 'active' : ''} onClick={() => setPeriod('day')}>Ngày</button>
              <button type="button" className={period === 'month' ? 'active' : ''} onClick={() => setPeriod('month')}>Tháng</button>
              <button type="button" className={period === 'year' ? 'active' : ''} onClick={() => setPeriod('year')}>Năm</button>
            </div>
          </div>
          {loading && !data ? <p className="admin-muted">Đang tải biểu đồ...</p> : series.length === 0 ? (
            <p className="admin-muted">Chưa có dữ liệu doanh thu trong khoảng thời gian này.</p>
          ) : (
            <div className="admin-bar-chart">
              {series.map((item) => {
                const pct = Math.max(4, Math.round((Number(item.revenue) / maxRevenue) * 100));
                return (
                  <div key={item.label} className="admin-bar-col" title={`${item.label}: ${currency(item.revenue)} (${item.orders} đơn)`}>
                    <span className="admin-bar-value">{item.revenue >= 1000000 ? `${(item.revenue / 1000000).toFixed(1)}M` : `${Math.round(item.revenue / 1000)}k`}</span>
                    <div className="admin-bar-track"><div className="admin-bar-fill" style={{ height: `${pct}%` }} /></div>
                    <span className="admin-bar-label">{item.label.slice(-5)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="admin-panel">
          <div className="admin-panel-head">
            <div>
              <h3><Package size={16} /> Thống kê đơn hàng theo trạng thái</h3>
              <small>Phân bổ trạng thái xử lý hiện tại</small>
            </div>
            <Link to="/admin/orders" className="admin-open-module">Quản lý đơn <ArrowUpRight size={14} /></Link>
          </div>
          <div className="admin-status-list">
            {(data?.ordersByStatus || []).map((row) => (
              <div key={row.status} className="admin-status-row">
                <span className={`admin-badge status-${row.status}`}>{ORDER_STATUS_LABELS[row.status] || row.status}</span>
                <strong>{row.count} đơn</strong>
                <span>{currency(row.amount)}</span>
              </div>
            ))}
            {(!data?.ordersByStatus || data.ordersByStatus.length === 0) && <p className="admin-muted">Chưa có đơn hàng nào.</p>}
          </div>
        </section>
      </div>

      <div className="admin-grid-2">
        <section className="admin-panel">
          <div className="admin-panel-head">
            <div>
              <h3>Sản phẩm bán chạy</h3>
              <small>Top đầu sách theo số lượng đã bán</small>
            </div>
            <Link to="/admin/reports" className="admin-open-module">Xem báo cáo <ArrowUpRight size={14} /></Link>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Sản phẩm</th><th>SKU</th><th>Đã bán</th><th>Tồn</th><th>Doanh thu</th></tr></thead>
              <tbody>
                {(data?.topProducts || []).map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.name}</strong></td>
                    <td>{p.sku}</td>
                    <td>{p.sold_count}</td>
                    <td><span className={p.stock <= 10 ? 'admin-badge warn' : 'admin-badge ok'}>{p.stock}</span></td>
                    <td>{currency(p.ordered_revenue || p.price * p.sold_count)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="admin-panel">
          <div className="admin-panel-head">
            <div>
              <h3><AlertTriangle size={16} /> Cảnh báo đơn hàng &amp; tồn kho</h3>
              <small>Sản phẩm dưới ngưỡng tồn kho và đơn chờ xử lý</small>
            </div>
            <Link to="/admin/inventory" className="admin-open-module">Mở kho <ArrowUpRight size={14} /></Link>
          </div>
          <div className="admin-alert-stack">
            {(data?.alerts?.lowStockProducts || []).map((p) => (
              <div key={`low-${p.id}`} className="admin-alert-item warn">
                <span><strong>{p.name}</strong> ({p.sku}) sắp hết hàng</span>
                <b>Còn {p.stock} / ngưỡng {p.low_stock_threshold}</b>
              </div>
            ))}
            {(data?.alerts?.pendingOrders || []).map((o) => (
              <div key={`ord-${o.id}`} className="admin-alert-item info">
                <span>Đơn <strong>#{o.id}</strong> · {o.shipping_name} ({ORDER_STATUS_LABELS[o.status] || o.status})</span>
                <b>{currency(o.total)}</b>
              </div>
            ))}
            {!(data?.alerts?.lowStockProducts?.length || data?.alerts?.pendingOrders?.length) && (
              <p className="admin-muted">Không có cảnh báo tồn kho hoặc đơn hàng tồn đọng.</p>
            )}
          </div>
        </section>
      </div>

      <section className="admin-panel">
        <div className="admin-panel-head">
          <div>
            <h3><Clock size={16} /> Hoạt động gần đây</h3>
            <small>Nhật ký thao tác quản trị và nhân viên trên hệ thống</small>
          </div>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Thời gian</th><th>Người thực hiện</th><th>Hành động</th><th>Đối tượng</th><th>Chi tiết</th></tr></thead>
            <tbody>
              {(data?.recentActivities || []).map((act) => (
                <tr key={act.id}>
                  <td>{formatDateTime(act.created_at)}</td>
                  <td>{act.user_name || 'Hệ thống'} <small className="admin-muted">{act.user_email || ''}</small></td>
                  <td><span className="admin-badge">{act.action}</span></td>
                  <td>{act.entity_type ? `${act.entity_type} #${act.entity_id || '-'}` : '—'}</td>
                  <td>{act.detail || '—'}</td>
                </tr>
              ))}
              {(!data?.recentActivities || data.recentActivities.length === 0) && (
                <tr><td colSpan={5} className="admin-muted">Chưa có hoạt động nào được ghi nhận.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
