import { useEffect, useState } from 'react';
import { BarChart3, Download } from 'lucide-react';
import { useStore } from '../context/NguCanhCuaHang';
import { adminGet, currency, formatDateTime, ORDER_STATUS_LABELS } from '../utils/apiQuanTri';

export default function AdminReports() {
  const { notify } = useStore();
  const [from, setFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  });
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [tab, setTab] = useState('revenue');
  const [data, setData] = useState(null);

  const load = async () => {
    try {
      const res = await adminGet('/api/admin/reports', { from, to });
      setData(res.data);
    } catch (err) {
      notify(err.response?.data?.message || 'Không tải được báo cáo', 'error');
    }
  };

  useEffect(() => { load(); }, [from, to]);

  const exportCsv = () => {
    if (!data) return;
    let rows = [];
    if (tab === 'revenue') {
      rows = [['Ngay', 'So don', 'Doanh thu goc', 'Giam gia', 'Doanh thu thuan'], ...(data.revenueByDate || []).map((r) => [r.date, r.orders, r.gross_sales, r.discounts, r.net_revenue])];
    } else if (tab === 'bestsellers') {
      rows = [['SKU', 'Ten san pham', 'Da ban', 'Doanh thu', 'Loi nhuan'], ...(data.bestsellers || []).map((b) => [b.sku, b.name, b.qty_sold, b.revenue, b.profit])];
    } else if (tab === 'customers') {
      rows = [['Khach hang', 'Email', 'So don', 'Tong chi tieu'], ...(data.topCustomers || []).map((c) => [c.name, c.email, c.order_count, c.total_spent])];
    } else if (tab === 'promotions') {
      rows = [['Ma', 'Ten', 'So don', 'Tong giam', 'Doanh thu'], ...(data.promotionEffectiveness || []).map((p) => [p.code, p.name || '', p.orders_count, p.total_discount, p.total_revenue])];
    }
    if (!rows.length) return;
    const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bao-cao-${tab}-${from}-${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const profit = data?.profitSummary || {};
  const inv = data?.inventorySummary || {};

  return (
    <div className="admin-page">
      <div className="admin-dashboard-heading">
        <div>
          <span className="admin-eyebrow">PHÂN TÍCH KINH DOANH</span>
          <h1>Báo cáo &amp; Thống kê</h1>
          <p>Doanh thu, lợi nhuận theo giá vốn, đơn hàng, sản phẩm bán chạy, tồn kho, khách hàng và khuyến mãi.</p>
        </div>
        <div className="admin-actions-inline">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <span>→</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          <button type="button" className="admin-primary-btn" onClick={exportCsv}><Download size={14} /> Xuất CSV</button>
        </div>
      </div>

      <section className="admin-stat-grid">
        <article className="admin-stat-card"><small>Doanh thu hàng bán</small><strong>{currency(profit.itemRevenue)}</strong></article>
        <article className="admin-stat-card"><small>Tổng giá vốn</small><strong>{currency(profit.totalCost)}</strong></article>
        <article className="admin-stat-card"><small>Lợi nhuận gộp</small><strong>{currency(profit.grossProfit)}</strong></article>
        <article className="admin-stat-card"><small>Biên lợi nhuận</small><strong>{profit.profitMargin ?? 0}%</strong></article>
        <article className="admin-stat-card"><small>Giá trị tồn kho (vốn)</small><strong>{currency(inv.total_cost_value)}</strong></article>
      </section>

      <div className="admin-pill-tabs" style={{ marginBottom: 14 }}>
        <button type="button" className={tab === 'revenue' ? 'active' : ''} onClick={() => setTab('revenue')}>Doanh thu &amp; Lợi nhuận</button>
        <button type="button" className={tab === 'orders' ? 'active' : ''} onClick={() => setTab('orders')}>Đơn hàng</button>
        <button type="button" className={tab === 'bestsellers' ? 'active' : ''} onClick={() => setTab('bestsellers')}>Sản phẩm bán chạy</button>
        <button type="button" className={tab === 'inventory' ? 'active' : ''} onClick={() => setTab('inventory')}>Tồn kho</button>
        <button type="button" className={tab === 'customers' ? 'active' : ''} onClick={() => setTab('customers')}>Khách hàng</button>
        <button type="button" className={tab === 'promotions' ? 'active' : ''} onClick={() => setTab('promotions')}>Khuyến mãi</button>
      </div>

      <section className="admin-panel">
        {tab === 'revenue' && (
          <div className="admin-table-wrap">
            <h3><BarChart3 size={16} /> Báo cáo doanh thu theo ngày</h3>
            <table className="admin-table">
              <thead><tr><th>Ngày</th><th>Số đơn</th><th>Doanh thu gốc</th><th>Giảm giá</th><th>Doanh thu thuần</th></tr></thead>
              <tbody>
                {(data?.revenueByDate || []).map((r) => (
                  <tr key={r.date}><td>{r.date}</td><td>{r.orders}</td><td>{currency(r.gross_sales)}</td><td>{currency(r.discounts)}</td><td><strong>{currency(r.net_revenue)}</strong></td></tr>
                ))}
                {(!data?.revenueByDate || data.revenueByDate.length === 0) && <tr><td colSpan={5} className="admin-muted">Không có dữ liệu trong khoảng thời gian này.</td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'orders' && (
          <div className="admin-table-wrap">
            <h3>Báo cáo đơn hàng theo trạng thái &amp; phương thức thanh toán</h3>
            <table className="admin-table">
              <thead><tr><th>Trạng thái</th><th>Thanh toán</th><th>Số lượng đơn</th><th>Tổng giá trị</th></tr></thead>
              <tbody>
                {(data?.orderStats || []).map((o, idx) => (
                  <tr key={idx}><td>{ORDER_STATUS_LABELS[o.status] || o.status}</td><td>{o.payment_method}</td><td>{o.count}</td><td>{currency(o.total)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'bestsellers' && (
          <div className="admin-table-wrap">
            <h3>Báo cáo sản phẩm bán chạy &amp; lợi nhuận</h3>
            <table className="admin-table">
              <thead><tr><th>SKU</th><th>Sản phẩm</th><th>Số lượng bán</th><th>Giá vốn</th><th>Doanh thu</th><th>Lợi nhuận</th></tr></thead>
              <tbody>
                {(data?.bestsellers || []).map((b) => (
                  <tr key={b.id}><td>{b.sku}</td><td><strong>{b.name}</strong></td><td>{b.qty_sold}</td><td>{currency(b.cost_price)}</td><td>{currency(b.revenue)}</td><td><strong className="admin-text-ok">{currency(b.profit)}</strong></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'inventory' && (
          <div className="admin-detail-grid">
            <div><strong>Số SKU đang bán:</strong> {inv.sku_count ?? 0}</div>
            <div><strong>Tổng số lượng tồn:</strong> {inv.total_units ?? 0}</div>
            <div><strong>Giá trị tồn theo giá vốn:</strong> {currency(inv.total_cost_value)}</div>
            <div><strong>Giá trị tồn theo giá bán:</strong> {currency(inv.total_retail_value)}</div>
            <div><strong>Sản phẩm sắp hết hàng:</strong> {inv.low_stock_count ?? 0}</div>
            <div><strong>Sản phẩm hết hàng:</strong> {inv.out_of_stock_count ?? 0}</div>
          </div>
        )}

        {tab === 'customers' && (
          <div className="admin-table-wrap">
            <h3>Báo cáo khách hàng tiêu biểu</h3>
            <table className="admin-table">
              <thead><tr><th>Khách hàng</th><th>Email</th><th>SĐT</th><th>Số đơn</th><th>Tổng chi tiêu</th><th>Đơn gần nhất</th></tr></thead>
              <tbody>
                {(data?.topCustomers || []).map((c) => (
                  <tr key={c.id}><td><strong>{c.name}</strong></td><td>{c.email}</td><td>{c.phone || '—'}</td><td>{c.order_count}</td><td><strong>{currency(c.total_spent)}</strong></td><td>{formatDateTime(c.last_order_at)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'promotions' && (
          <div className="admin-table-wrap">
            <h3>Báo cáo hiệu quả khuyến mãi</h3>
            <table className="admin-table">
              <thead><tr><th>Mã</th><th>Chương trình</th><th>Loại</th><th>Lượt dùng</th><th>Số đơn hợp lệ</th><th>Tổng tiền giảm</th><th>Doanh thu mang lại</th></tr></thead>
              <tbody>
                {(data?.promotionEffectiveness || []).map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.code}</strong></td>
                    <td>{p.name || '—'}</td>
                    <td>{p.discount_type === 'percent' ? `${p.discount_value}%` : currency(p.discount_value)}</td>
                    <td>{p.used_count} / {p.usage_limit || '∞'}</td>
                    <td>{p.orders_count}</td>
                    <td>{currency(p.total_discount)}</td>
                    <td><strong>{currency(p.total_revenue)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
