import { useEffect, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, Boxes, ClipboardCheck, Search, Settings2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { adminGet, adminPost, adminPut, currency, formatDateTime } from '../utils/adminApi';

const TYPE_LABELS = {
  import: 'Nhập kho',
  export: 'Xuất kho',
  adjustment: 'Điều chỉnh',
  stocktake: 'Kiểm kê',
  order: 'Bán hàng',
  cancel: 'Hủy đơn'
};

export default function AdminInventory() {
  const { notify } = useStore();
  const [tab, setTab] = useState('stock');
  const [items, setItems] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('');
  const [globalThreshold, setGlobalThreshold] = useState(10);
  const [slipForm, setSlipForm] = useState({ product_id: '', type: 'import', quantity: 10, unit_cost: '', note: '' });

  const load = async () => {
    try {
      const [invRes, txRes] = await Promise.all([
        adminGet('/api/admin/inventory', { q, filter }),
        adminGet('/api/admin/inventory/transactions')
      ]);
      setItems(invRes.data || []);
      setTransactions(txRes.data || []);
    } catch (err) {
      notify(err.response?.data?.message || 'Không tải được dữ liệu kho', 'error');
    }
  };

  useEffect(() => { load(); }, [q, filter]);

  const submitSlip = async (e) => {
    e.preventDefault();
    try {
      const res = await adminPost('/api/admin/inventory/transactions', slipForm);
      notify(res.data.message);
      setSlipForm({ product_id: '', type: 'import', quantity: 10, unit_cost: '', note: '' });
      await load();
    } catch (err) {
      notify(err.response?.data?.message || 'Lỗi tạo phiếu kho', 'error');
    }
  };

  const saveThreshold = async (productId, threshold) => {
    try {
      await adminPut('/api/admin/inventory/threshold', { product_id: productId || null, threshold: Number(threshold) });
      notify('Đã cập nhật ngưỡng cảnh báo hàng sắp hết');
      await load();
    } catch (err) {
      notify(err.response?.data?.message || 'Không cập nhật được ngưỡng', 'error');
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-dashboard-heading">
        <div>
          <span className="admin-eyebrow">QUẢN TRỊ KHO HÀNG</span>
          <h1>Quản lý kho</h1>
          <p>Theo dõi tồn kho, lập phiếu nhập/xuất, điều chỉnh, kiểm kê và cấu hình ngưỡng cảnh báo.</p>
        </div>
        <div className="admin-pill-tabs">
          <button type="button" className={tab === 'stock' ? 'active' : ''} onClick={() => setTab('stock')}>Tồn kho ({items.length})</button>
          <button type="button" className={tab === 'slips' ? 'active' : ''} onClick={() => setTab('slips')}>Lập phiếu kho</button>
          <button type="button" className={tab === 'history' ? 'active' : ''} onClick={() => setTab('history')}>Lịch sử biến động ({transactions.length})</button>
        </div>
      </div>

      {tab === 'stock' && (
        <section className="admin-panel">
          <div className="admin-toolbar">
            <div className="admin-search">
              <Search size={15} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tên sản phẩm hoặc SKU..." />
            </div>
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">Tất cả tồn kho</option>
              <option value="low">Sắp hết hàng</option>
              <option value="out">Hết hàng</option>
            </select>
            <div className="admin-inline-box">
              <Settings2 size={15} />
              <input type="number" min={0} value={globalThreshold} onChange={(e) => setGlobalThreshold(e.target.value)} style={{ width: 80 }} />
              <button type="button" onClick={() => saveThreshold(null, globalThreshold)}>Áp dụng ngưỡng chung</button>
            </div>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>SKU</th><th>Sản phẩm</th><th>Danh mục</th><th>Giá vốn</th><th>Giá bán</th><th>Tồn kho</th><th>Ngưỡng cảnh báo</th><th>Thao tác nhanh</th></tr></thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p.id}>
                    <td>{p.sku}</td>
                    <td><strong>{p.name}</strong></td>
                    <td>{p.category_name || '—'}</td>
                    <td>{currency(p.cost_price)}</td>
                    <td>{currency(p.price)}</td>
                    <td>
                      <span className={`admin-badge ${p.stock === 0 ? 'danger' : p.stock <= p.low_stock_threshold ? 'warn' : 'ok'}`}>
                        {p.stock}
                      </span>
                    </td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        defaultValue={p.low_stock_threshold}
                        style={{ width: 70 }}
                        onBlur={(e) => {
                          if (Number(e.target.value) !== Number(p.low_stock_threshold)) saveThreshold(p.id, e.target.value);
                        }}
                      />
                    </td>
                    <td>
                      <div className="admin-row-actions">
                        <button type="button" onClick={() => { setSlipForm({ product_id: String(p.id), type: 'import', quantity: 10, unit_cost: p.cost_price || '', note: '' }); setTab('slips'); }}><ArrowDownToLine size={14} /> Nhập</button>
                        <button type="button" onClick={() => { setSlipForm({ product_id: String(p.id), type: 'export', quantity: 1, unit_cost: '', note: '' }); setTab('slips'); }}><ArrowUpFromLine size={14} /> Xuất</button>
                        <button type="button" onClick={() => { setSlipForm({ product_id: String(p.id), type: 'stocktake', quantity: p.stock, unit_cost: '', note: 'Kiểm kê định kỳ' }); setTab('slips'); }}><ClipboardCheck size={14} /> Kiểm kê</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'slips' && (
        <form className="admin-panel" onSubmit={submitSlip}>
          <h3><Boxes size={16} /> Lập phiếu nhập / xuất / điều chỉnh / kiểm kê kho</h3>
          <div className="admin-form-grid">
            <label>Sản phẩm *
              <select required value={slipForm.product_id} onChange={(e) => setSlipForm({ ...slipForm, product_id: e.target.value })}>
                <option value="">— Chọn sản phẩm —</option>
                {items.map((p) => <option key={p.id} value={p.id}>{p.sku} - {p.name} (Tồn: {p.stock})</option>)}
              </select>
            </label>
            <label>Loại phiếu *
              <select value={slipForm.type} onChange={(e) => setSlipForm({ ...slipForm, type: e.target.value })}>
                <option value="import">Nhập kho (PN)</option>
                <option value="export">Xuất kho (PX)</option>
                <option value="adjustment">Điều chỉnh (+/-) (DC)</option>
                <option value="stocktake">Kiểm kê thực tế (KK)</option>
              </select>
            </label>
            <label>{slipForm.type === 'stocktake' ? 'Số lượng thực tế *' : slipForm.type === 'adjustment' ? 'Số lượng điều chỉnh (+/-) *' : 'Số lượng *'}
              <input type="number" required value={slipForm.quantity} onChange={(e) => setSlipForm({ ...slipForm, quantity: e.target.value })} />
            </label>
            <label>Đơn giá vốn (tùy chọn)
              <input type="number" value={slipForm.unit_cost} onChange={(e) => setSlipForm({ ...slipForm, unit_cost: e.target.value })} placeholder="Giữ nguyên nếu bỏ trống" />
            </label>
          </div>
          <label>Ghi chú / Lý do<textarea rows={3} value={slipForm.note} onChange={(e) => setSlipForm({ ...slipForm, note: e.target.value })} /></label>
          <div className="admin-modal-actions">
            <button type="submit" className="admin-primary-btn">Xác nhận lập phiếu</button>
          </div>
        </form>
      )}

      {tab === 'history' && (
        <section className="admin-panel">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Mã phiếu</th><th>Thời gian</th><th>Loại</th><th>Sản phẩm</th><th>Biến động</th><th>Trước → Sau</th><th>Người lập</th><th>Ghi chú</th></tr></thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td><strong>{tx.slip_code}</strong></td>
                    <td>{formatDateTime(tx.created_at)}</td>
                    <td><span className="admin-badge">{TYPE_LABELS[tx.type] || tx.type}</span></td>
                    <td>{tx.product_name} <small className="admin-muted">({tx.sku})</small></td>
                    <td><strong className={tx.quantity_change >= 0 ? 'admin-text-ok' : 'admin-text-danger'}>{tx.quantity_change >= 0 ? `+${tx.quantity_change}` : tx.quantity_change}</strong></td>
                    <td>{tx.stock_before} → {tx.stock_after}</td>
                    <td>{tx.created_by_name || 'Hệ thống'}</td>
                    <td>{tx.note || '—'}</td>
                  </tr>
                ))}
                {transactions.length === 0 && <tr><td colSpan={8} className="admin-muted">Chưa có biến động kho nào.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
