import { useEffect, useState } from 'react';
import { Pencil, Plus, Tag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/NguCanhCuaHang';
import { adminDelete, adminGet, adminPost, adminPut, currency, formatDateTime } from '../utils/apiQuanTri';

const emptyForm = {
  code: '',
  name: '',
  description: '',
  discount_type: 'percent',
  discount_value: 10,
  minimum_order: 0,
  max_discount: '',
  applicable_category_id: '',
  usage_limit: '',
  starts_at: '',
  expires_at: '',
  is_active: true
};

const toLocalDatetime = (val) => (val ? new Date(val).toISOString().slice(0, 16) : '');

export default function AdminPromotions() {
  const { notify } = useStore();
  const [coupons, setCoupons] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);

  const load = async () => {
    try {
      const [cRes, catRes] = await Promise.all([
        adminGet('/api/admin/coupons'),
        adminGet('/api/admin/categories')
      ]);
      setCoupons(cRes.data || []);
      setCategories(catRes.data || []);
    } catch (err) {
      notify(err.response?.data?.message || 'Không tải được danh sách khuyến mãi', 'error');
    }
  };

  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        starts_at: form.starts_at ? form.starts_at.replace('T', ' ') + ':00' : null,
        expires_at: form.expires_at ? form.expires_at.replace('T', ' ') + ':00' : null
      };
      if (editing) await adminPut(`/api/admin/coupons/${editing}`, payload);
      else await adminPost('/api/admin/coupons', payload);
      notify(editing ? 'Đã cập nhật chương trình khuyến mãi' : 'Đã tạo mã khuyến mãi');
      setEditing(null);
      setForm(emptyForm);
      setFormOpen(false);
      await load();
    } catch (err) {
      notify(err.response?.data?.message || 'Không lưu được mã khuyến mãi', 'error');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Xóa chương trình / mã giảm giá này?')) return;
    try {
      await adminDelete(`/api/admin/coupons/${id}`);
      notify('Đã xóa khuyến mãi');
      await load();
    } catch (err) {
      notify(err.response?.data?.message || 'Không xóa được khuyến mãi', 'error');
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-dashboard-heading">
        <div>
          <span className="admin-eyebrow">CHƯƠNG TRÌNH ƯU ĐÃI</span>
          <h1>Quản lý khuyến mãi</h1>
          <p>Tạo chương trình khuyến mãi, mã giảm giá theo % hoặc số tiền, điều kiện áp dụng và theo dõi hiệu quả.</p>
        </div>
      </div>

      <div className="admin-grid-2-sidebar promo-list-only">
        {formOpen && <div className="admin-modal-backdrop admin-form-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) { setFormOpen(false); setEditing(null); } }}>
        <form className="admin-modal admin-modal-wide promo-form-modal" onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="promo-form-title">
          <button type="button" className="admin-modal-close" aria-label="Đóng" onClick={() => { setFormOpen(false); setEditing(null); }}><X size={18} /></button>
          <div className="admin-modal-heading"><span className="admin-modal-icon"><Tag size={20} /></span><div><span className="admin-eyebrow">ƯU ĐÃI CỬA HÀNG</span><h3 id="promo-form-title">{editing ? 'Sửa chương trình khuyến mãi' : 'Tạo chương trình / mã giảm giá'}</h3></div></div>
          <label>Tên chương trình<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="VD: Tuần lễ sách hay" /></label>
          <label>Mã giảm giá *<input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="VD: SUMMER20" /></label>
          <div className="admin-form-grid">
            <label>Loại giảm
              <select value={form.discount_type} onChange={(e) => setForm({ ...form, discount_type: e.target.value })}>
                <option value="percent">Phần trăm (%)</option>
                <option value="fixed">Số tiền cố định (VNĐ)</option>
              </select>
            </label>
            <label>Giá trị giảm *<input type="number" min={1} required value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: e.target.value })} /></label>
            <label>Đơn tối thiểu<input type="number" min={0} value={form.minimum_order} onChange={(e) => setForm({ ...form, minimum_order: e.target.value })} /></label>
            <label>Giảm tối đa (tùy chọn)<input type="number" min={0} value={form.max_discount} onChange={(e) => setForm({ ...form, max_discount: e.target.value })} /></label>
            <label>Số lượt sử dụng<input type="number" min={1} value={form.usage_limit} onChange={(e) => setForm({ ...form, usage_limit: e.target.value })} placeholder="Không giới hạn" /></label>
            <label>Danh mục áp dụng
              <select value={form.applicable_category_id} onChange={(e) => setForm({ ...form, applicable_category_id: e.target.value })}>
                <option value="">Tất cả danh mục</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label>Bắt đầu<input type="datetime-local" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} /></label>
            <label>Kết thúc<input type="datetime-local" value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} /></label>
          </div>
          <label>Điều kiện / Mô tả<textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          <label className="admin-inline-check"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Đang kích hoạt</label>
          <div className="admin-modal-actions">
            <button type="button" onClick={() => { setEditing(null); setForm(emptyForm); setFormOpen(false); }}>Hủy</button>
            <button type="submit" className="admin-primary-btn"><Plus size={14} /> {editing ? 'Cập nhật' : 'Tạo khuyến mãi'}</button>
          </div>
        </form>
        </div>}

        <section className="admin-panel">
          <div className="admin-list-head"><h3>Danh sách &amp; Hiệu quả chương trình</h3><button type="button" className="admin-primary-btn" onClick={() => { setEditing(null); setForm(emptyForm); setFormOpen(true); }}><Plus size={15} /> Tạo khuyến mãi</button></div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Mã / Tên</th><th>Mức giảm &amp; Điều kiện</th><th>Thời gian</th><th>Lượt dùng</th><th>Hiệu quả</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
              <tbody>
                {coupons.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.code}</strong><br /><small className="admin-muted">{c.name || '—'}</small></td>
                    <td>
                      {c.discount_type === 'percent' ? `${c.discount_value}%` : currency(c.discount_value)}
                      <br /><small className="admin-muted">Đơn ≥ {currency(c.minimum_order)} {c.category_name ? `· ${c.category_name}` : ''}</small>
                    </td>
                    <td><small>{formatDateTime(c.starts_at)}<br />→ {formatDateTime(c.expires_at)}</small></td>
                    <td>{c.used_count || 0} / {c.usage_limit || '∞'}</td>
                    <td><strong>{c.order_count || 0} đơn</strong><br /><small className="admin-muted">Giảm: {currency(c.total_discount_given)} · DT: {currency(c.total_revenue)}</small></td>
                    <td><span className={`admin-badge ${c.is_active ? 'ok' : 'danger'}`}>{c.is_active ? 'Hoạt động' : 'Tắt'}</span></td>
                    <td>
                      <div className="admin-row-actions">
                        <button type="button" onClick={() => {
                          setEditing(c.id);
                          setForm({
                            code: c.code,
                            name: c.name || '',
                            description: c.description || '',
                            discount_type: c.discount_type,
                            discount_value: c.discount_value,
                            minimum_order: c.minimum_order || 0,
                            max_discount: c.max_discount || '',
                            applicable_category_id: c.applicable_category_id || '',
                            usage_limit: c.usage_limit || '',
                            starts_at: toLocalDatetime(c.starts_at),
                            expires_at: toLocalDatetime(c.expires_at),
                            is_active: Boolean(c.is_active)
                          });
                          setFormOpen(true);
                        }}><Pencil size={14} /></button>
                        <button type="button" onClick={() => remove(c.id)}><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
