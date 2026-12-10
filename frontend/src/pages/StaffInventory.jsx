import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Boxes, Search } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { adminGet, adminPost, formatDateTime } from '../utils/adminApi';

const TYPE_LABELS = { import: 'Nhập kho', export: 'Xuất kho', adjustment: 'Điều chỉnh', stocktake: 'Kiểm kê', order: 'Bán hàng', cancel: 'Hủy đơn' };

export default function StaffInventory() {
  const { notify } = useStore();
  const { permissions = [] } = useOutletContext() || {};
  const canManage = permissions.includes('*') || permissions.includes('inventory.manage');
  const canHistory = permissions.includes('*') || permissions.includes('inventory.view') || permissions.includes('inventory.manage');

  const [tab, setTab] = useState('stock');
  const [items, setItems] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('');
  const [slipForm, setSlipForm] = useState({ product_id: '', type: 'import', quantity: 10, note: '' });

  const load = async () => {
    try {
      const invRes = await adminGet('/api/staff/inventory', { q, filter });
      setItems(invRes.data || []);
      if (canHistory) {
        const txRes = await adminGet('/api/staff/inventory/transactions');
        setTransactions(txRes.data || []);
      }
    } catch (err) {
      notify(err.response?.data?.message || 'Không tải được dữ liệu kho', 'error');
    }
  };

  useEffect(() => { load(); }, [q, filter, canHistory]);

  const submitSlip = async (e) => {
    e.preventDefault();
    try {
      const res = await adminPost('/api/staff/inventory/transactions', slipForm);
      notify(res.data.message);
      setSlipForm({ product_id: '', type: 'import', quantity: 10, note: '' });
      await load();
    } catch (err) {
      notify(err.response?.data?.message || 'Không lập được phiếu kho', 'error');
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-dashboard-heading">
        <div>
          <span className="admin-eyebrow">QUẢN LÝ KHO (STAFF)</span>
          <h1>Tồn kho &amp; Phiếu nhập xuất</h1>
          <p>Kiểm tra tồn kho, báo cáo hàng sắp hết, lập phiếu nhập/xuất/kiểm kê theo quyền được cấp.</p>
        </div>
        <div className="admin-pill-tabs">
          <button type="button" className={tab === 'stock' ? 'active' : ''} onClick={() => setTab('stock')}>Tồn kho ({items.length})</button>
          {canManage && <button type="button" className={tab === 'slips' ? 'active' : ''} onClick={() => setTab('slips')}>Lập phiếu kho</button>}
          {canHistory && <button type="button" className={tab === 'history' ? 'active' : ''} onClick={() => setTab('history')}>Lịch sử nhập xuất</button>}
        </div>
      </div>

      {tab === 'stock' && (
        <section className="admin-panel">
          <div className="admin-toolbar">
            <div className="admin-search"><Search size={15} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tên hoặc SKU..." /></div>
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">Tất cả tình trạng</option>
              <option value="low">Sắp hết hàng</option>
              <option value="out">Hết hàng</option>
            </select>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>SKU</th><th>Sản phẩm</th><th>Tồn kho</th><th>Ngưỡng cảnh báo</th><th>Tình trạng</th></tr></thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p.id}>
                    <td>{p.sku}</td>
                    <td><strong>{p.name}</strong></td>
                    <td>{p.stock}</td>
                    <td>{p.low_stock_threshold}</td>
                    <td>
                      <span className={`admin-badge ${p.stock === 0 ? 'danger' : p.stock <= p.low_stock_threshold ? 'warn' : 'ok'}`}>
                        {p.stock === 0 ? 'Hết hàng' : p.stock <= p.low_stock_threshold ? 'Sắp hết hàng' : 'Đủ hàng'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'slips' && canManage && (
        <form className="admin-panel" onSubmit={submitSlip}>
          <h3><Boxes size={16} /> Tạo phiếu nhập / xuất / kiểm kê kho</h3>
          <div className="admin-form-grid">
            <label>Sản phẩm *
              <select required value={slipForm.product_id} onChange={(e) => setSlipForm({ ...slipForm, product_id: e.target.value })}>
                <option value="">— Chọn sản phẩm —</option>
                {items.map((p) => <option key={p.id} value={p.id}>{p.sku} - {p.name} (Tồn: {p.stock})</option>)}
              </select>
            </label>
            <label>Loại phiếu *
              <select value={slipForm.type} onChange={(e) => setSlipForm({ ...slipForm, type: e.target.value })}>
                <option value="import">Phiếu nhập kho</option>
                <option value="export">Phiếu xuất kho</option>
                <option value="adjustment">Điều chỉnh tồn kho</option>
                <option value="stocktake">Kiểm kê kho</option>
              </select>
            </label>
            <label>Số lượng *<input type="number" required value={slipForm.quantity} onChange={(e) => setSlipForm({ ...slipForm, quantity: e.target.value })} /></label>
          </div>
          <label>Ghi chú<textarea rows={2} value={slipForm.note} onChange={(e) => setSlipForm({ ...slipForm, note: e.target.value })} /></label>
          <div className="admin-modal-actions"><button type="submit" className="admin-primary-btn">Lập phiếu</button></div>
        </form>
      )}

      {tab === 'history' && canHistory && (
        <section className="admin-panel">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Mã phiếu</th><th>Thời gian</th><th>Loại</th><th>Sản phẩm</th><th>Biến động</th><th>Trước → Sau</th><th>Ghi chú</th></tr></thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td><strong>{tx.slip_code}</strong></td>
                    <td>{formatDateTime(tx.created_at)}</td>
                    <td><span className="admin-badge">{TYPE_LABELS[tx.type] || tx.type}</span></td>
                    <td>{tx.product_name}</td>
                    <td>{tx.quantity_change >= 0 ? `+${tx.quantity_change}` : tx.quantity_change}</td>
                    <td>{tx.stock_before} → {tx.stock_after}</td>
                    <td>{tx.note || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
