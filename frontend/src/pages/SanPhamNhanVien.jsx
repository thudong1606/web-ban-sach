import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Eye, Pencil, Plus, Search, X } from 'lucide-react';
import { useStore } from '../context/NguCanhCuaHang';
import { adminGet, adminPost, adminPut, currency, slugify } from '../utils/apiQuanTri';
import { docAnhTuTep } from '../utils/docAnh';

export default function StaffProducts() {
  const { notify } = useStore();
  const { permissions = [] } = useOutletContext() || {};
  const canCreate = permissions.includes('*') || permissions.includes('products.create') || permissions.includes('products.manage');
  const canEditInfo = permissions.includes('*') || permissions.includes('products.edit') || permissions.includes('products.manage');
  const canEditPrice = permissions.includes('*') || permissions.includes('products.price') || permissions.includes('products.manage');
  const canEditImages = permissions.includes('*') || permissions.includes('products.images') || permissions.includes('products.manage');

  const [products, setProducts] = useState([]);
  const [q, setQ] = useState('');
  const [detail, setDetail] = useState(null);
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', slug: '', sku: '', brand: '', description: '', price: '', promo_price: '', stock: 0, images: [] });

  const load = async () => {
    try {
      const res = await adminGet('/api/staff/products', { q });
      setProducts(res.data || []);
    } catch (err) {
      notify(err.response?.data?.message || 'Không tải được sản phẩm', 'error');
    }
  };

  useEffect(() => { load(); }, [q]);

  const openEdit = async (p) => {
    try {
      const res = await adminGet(`/api/staff/products/${p.id}`);
      const item = res.data;
      setEditing(item.id);
      setCreating(false);
      setForm({
        name: item.name,
        slug: item.slug,
        sku: item.sku,
        brand: item.brand || '',
        description: item.description || '',
        price: item.price,
        promo_price: item.promo_price || '',
        stock: item.stock,
        images: item.images || []
      });
    } catch (err) {
      notify(err.response?.data?.message || 'Không tải được chi tiết sản phẩm', 'error');
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (creating) {
        await adminPost('/api/staff/products', { ...form, price: Number(form.price), promo_price: form.promo_price || null, stock: Number(form.stock || 0) });
        notify('Đã thêm sản phẩm mới');
      } else {
        await adminPut(`/api/staff/products/${editing}`, { ...form, images: form.images });
        notify('Đã cập nhật sản phẩm');
      }
      setEditing(null);
      setCreating(false);
      await load();
    } catch (err) {
      notify(err.response?.data?.message || 'Thao tác thất bại', 'error');
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-dashboard-heading">
        <div>
          <span className="admin-eyebrow">DANH MỤC SẢN PHẨM</span>
          <h1>Sản phẩm (Phân quyền Staff)</h1>
          <p>Xem danh sách, chi tiết và cập nhật thông tin/giá/hình ảnh theo quyền được Admin cấp (không xóa sản phẩm).</p>
        </div>
        {canCreate && (
          <button type="button" className="admin-primary-btn" onClick={() => { setCreating(true); setEditing(null); setForm({ name: '', slug: '', sku: '', brand: '', description: '', price: '', promo_price: '', stock: 0, images: [] }); }}>
            <Plus size={15} /> Thêm sản phẩm
          </button>
        )}
      </div>

      <section className="admin-panel">
        <div className="admin-toolbar">
          <div className="admin-search"><Search size={15} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tên sản phẩm hoặc SKU..." /></div>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>SKU</th><th>Sản phẩm</th><th>Danh mục</th><th>Giá bán</th><th>Tồn kho</th><th>Thao tác</th></tr></thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>{p.sku}</td>
                  <td><strong>{p.name}</strong><br /><small className="admin-muted">{p.brand || '—'}</small></td>
                  <td>{p.category_name || '—'}</td>
                  <td>{currency(p.promo_price || p.price)}</td>
                  <td>{p.stock}</td>
                  <td>
                    <div className="admin-row-actions">
                      <button type="button" onClick={() => setDetail(p)}><Eye size={14} /></button>
                      {(canEditInfo || canEditPrice || canEditImages) && <button type="button" onClick={() => openEdit(p)}><Pencil size={14} /></button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {detail && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal">
            <h3>Chi tiết sản phẩm: {detail.name}</h3>
            <p><strong>SKU:</strong> {detail.sku} · <strong>Thương hiệu:</strong> {detail.brand || '—'}</p>
            <p><strong>Giá bán:</strong> {currency(detail.price)} · <strong>Giá KM:</strong> {detail.promo_price ? currency(detail.promo_price) : '—'}</p>
            <p><strong>Tồn kho:</strong> {detail.stock}</p>
            <p>{detail.description || 'Không có mô tả.'}</p>
            {(form.images || []).length > 0 && <div className="product-image-previews">{form.images.map((image, index) => <img key={`${image}-${index}`} src={typeof image === 'string' ? image : image.image_url} alt={`Ảnh sản phẩm ${index + 1}`} />)}</div>}
            <div className="admin-modal-actions"><button type="button" className="admin-primary-btn" onClick={() => setDetail(null)}>Đóng</button></div>
          </div>
        </div>
      )}

      {(creating || editing) && (
        <div className="admin-modal-backdrop">
          <form className="admin-modal" onSubmit={submit}>
            <button type="button" className="admin-modal-close" aria-label="Đóng biểu mẫu" title="Đóng" onClick={() => { setEditing(null); setCreating(false); }}><X size={18} /></button>
            <h3>{creating ? 'Thêm sản phẩm mới' : 'Cập nhật sản phẩm'}</h3>
            {(creating || canEditInfo) && (
              <>
                <label>Tên sản phẩm *<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: creating ? slugify(e.target.value) : form.slug })} /></label>
                {creating && <label>Slug *<input required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} /></label>}
                {creating && <label>SKU *<input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></label>}
                <label>Thương hiệu<input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} /></label>
                <label>Mô tả<textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
              </>
            )}
            {(creating || canEditPrice) && (
              <div className="admin-form-grid">
                <label>Giá bán *<input type="number" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></label>
                <label>Giá khuyến mãi<input type="number" value={form.promo_price} onChange={(e) => setForm({ ...form, promo_price: e.target.value })} /></label>
              </div>
            )}
            {(creating || canEditImages) && (
              <label>Chọn ảnh sản phẩm (tối đa 8 ảnh, mỗi ảnh tối đa 2 MB)
                <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple onChange={async (event) => {
                  try { setForm({ ...form, images: await docAnhTuTep(event.target.files) }); }
                  catch (error) { notify(error.message, 'error'); }
                  event.target.value = '';
                }} />
              </label>
            )}
            <div className="admin-modal-actions">
              <button type="button" onClick={() => { setEditing(null); setCreating(false); }}>Hủy</button>
              <button type="submit" className="admin-primary-btn">Lưu</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
