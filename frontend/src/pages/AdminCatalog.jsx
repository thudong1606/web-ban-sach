import { useEffect, useState } from 'react';
import { FolderTree, Link2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { adminDelete, adminGet, adminPost, adminPut, slugify } from '../utils/adminApi';

export default function AdminCatalog() {
  const { notify } = useStore();
  const [tab, setTab] = useState('categories');
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [products, setProducts] = useState([]);

  const [catForm, setCatForm] = useState({ name: '', slug: '', description: '', parent_id: '', sort_order: 0, is_active: true });
  const [editingCat, setEditingCat] = useState(null);

  const [brandForm, setBrandForm] = useState({ name: '', slug: '', description: '', logo_url: '', sort_order: 0, is_active: true });
  const [editingBrand, setEditingBrand] = useState(null);

  const [assignCatId, setAssignCatId] = useState('');
  const [selectedProducts, setSelectedProducts] = useState([]);

  const load = async () => {
    try {
      const [catRes, brandRes, prodRes] = await Promise.all([
        adminGet('/api/admin/categories'),
        adminGet('/api/admin/brands'),
        adminGet('/api/products/admin/list')
      ]);
      setCategories(catRes.data || []);
      setBrands(brandRes.data || []);
      setProducts(prodRes.data?.data || []);
    } catch (err) {
      notify(err.response?.data?.message || 'Không tải được dữ liệu danh mục / thương hiệu', 'error');
    }
  };

  useEffect(() => { load(); }, []);

  const submitCategory = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...catForm, parent_id: catForm.parent_id ? Number(catForm.parent_id) : null, sort_order: Number(catForm.sort_order || 0) };
      if (editingCat) await adminPut(`/api/admin/categories/${editingCat}`, payload);
      else await adminPost('/api/admin/categories', payload);
      notify(editingCat ? 'Đã cập nhật danh mục' : 'Đã thêm danh mục');
      setEditingCat(null);
      setCatForm({ name: '', slug: '', description: '', parent_id: '', sort_order: 0, is_active: true });
      await load();
    } catch (err) {
      notify(err.response?.data?.message || 'Lỗi lưu danh mục', 'error');
    }
  };

  const deleteCategory = async (id) => {
    if (!window.confirm('Xóa danh mục này?')) return;
    try {
      await adminDelete(`/api/admin/categories/${id}`);
      notify('Đã xóa danh mục');
      await load();
    } catch (err) {
      notify(err.response?.data?.message || 'Không xóa được danh mục', 'error');
    }
  };

  const submitBrand = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...brandForm, sort_order: Number(brandForm.sort_order || 0) };
      if (editingBrand) await adminPut(`/api/admin/brands/${editingBrand}`, payload);
      else await adminPost('/api/admin/brands', payload);
      notify(editingBrand ? 'Đã cập nhật thương hiệu' : 'Đã thêm thương hiệu');
      setEditingBrand(null);
      setBrandForm({ name: '', slug: '', description: '', logo_url: '', sort_order: 0, is_active: true });
      await load();
    } catch (err) {
      notify(err.response?.data?.message || 'Lỗi lưu thương hiệu', 'error');
    }
  };

  const deleteBrand = async (id) => {
    if (!window.confirm('Xóa thương hiệu này?')) return;
    try {
      await adminDelete(`/api/admin/brands/${id}`);
      notify('Đã xóa thương hiệu');
      await load();
    } catch (err) {
      notify(err.response?.data?.message || 'Không xóa được thương hiệu', 'error');
    }
  };

  const submitAssign = async (e) => {
    e.preventDefault();
    if (!assignCatId || !selectedProducts.length) return notify('Vui lòng chọn danh mục và ít nhất 1 sản phẩm', 'error');
    try {
      await adminPut(`/api/admin/categories/${assignCatId}/products`, { productIds: selectedProducts });
      notify('Đã gắn sản phẩm vào danh mục');
      setSelectedProducts([]);
      await load();
    } catch (err) {
      notify(err.response?.data?.message || 'Không gắn được sản phẩm', 'error');
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-dashboard-heading">
        <div>
          <span className="admin-eyebrow">CẤU TRÚC SẢN PHẨM</span>
          <h1>Danh mục &amp; Thương hiệu</h1>
          <p>Quản lý danh mục cha/con, thương hiệu, thứ tự hiển thị và gắn sản phẩm vào danh mục.</p>
        </div>
        <div className="admin-pill-tabs">
          <button type="button" className={tab === 'categories' ? 'active' : ''} onClick={() => setTab('categories')}>Danh mục ({categories.length})</button>
          <button type="button" className={tab === 'brands' ? 'active' : ''} onClick={() => setTab('brands')}>Thương hiệu ({brands.length})</button>
          <button type="button" className={tab === 'assign' ? 'active' : ''} onClick={() => setTab('assign')}>Gắn sản phẩm</button>
        </div>
      </div>

      {tab === 'categories' && (
        <div className="admin-grid-2-sidebar">
          <form className="admin-panel" onSubmit={submitCategory}>
            <h3><FolderTree size={16} /> {editingCat ? 'Sửa danh mục' : 'Thêm danh mục'}</h3>
            <label>Tên danh mục *<input required value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value, slug: editingCat ? catForm.slug : slugify(e.target.value) })} /></label>
            <label>Slug *<input required value={catForm.slug} onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })} /></label>
            <label>Danh mục cha
              <select value={catForm.parent_id} onChange={(e) => setCatForm({ ...catForm, parent_id: e.target.value })}>
                <option value="">— Danh mục gốc —</option>
                {categories.filter((c) => c.id !== editingCat).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label>Thứ tự hiển thị<input type="number" value={catForm.sort_order} onChange={(e) => setCatForm({ ...catForm, sort_order: e.target.value })} /></label>
            <label>Mô tả<textarea rows={3} value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} /></label>
            <label className="admin-inline-check"><input type="checkbox" checked={catForm.is_active} onChange={(e) => setCatForm({ ...catForm, is_active: e.target.checked })} /> Hiển thị</label>
            <div className="admin-modal-actions">
              {editingCat && <button type="button" onClick={() => { setEditingCat(null); setCatForm({ name: '', slug: '', description: '', parent_id: '', sort_order: 0, is_active: true }); }}>Hủy</button>}
              <button type="submit" className="admin-primary-btn"><Plus size={14} /> {editingCat ? 'Cập nhật' : 'Thêm danh mục'}</button>
            </div>
          </form>

          <section className="admin-panel">
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Thứ tự</th><th>Danh mục</th><th>Danh mục cha</th><th>Sản phẩm</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
                <tbody>
                  {categories.map((cat) => (
                    <tr key={cat.id}>
                      <td>{cat.sort_order ?? 0}</td>
                      <td><strong>{cat.name}</strong><br /><small className="admin-muted">{cat.slug}</small></td>
                      <td>{cat.parent_name || '—'}</td>
                      <td>{cat.product_count ?? 0}</td>
                      <td><span className={`admin-badge ${cat.is_active !== 0 ? 'ok' : 'danger'}`}>{cat.is_active !== 0 ? 'Hiển thị' : 'Ẩn'}</span></td>
                      <td>
                        <div className="admin-row-actions">
                          <button type="button" onClick={() => { setEditingCat(cat.id); setCatForm({ name: cat.name, slug: cat.slug, description: cat.description || '', parent_id: cat.parent_id || '', sort_order: cat.sort_order || 0, is_active: cat.is_active !== 0 }); }}><Pencil size={14} /></button>
                          <button type="button" onClick={() => deleteCategory(cat.id)}><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'brands' && (
        <div className="admin-grid-2-sidebar">
          <form className="admin-panel" onSubmit={submitBrand}>
            <h3>{editingBrand ? 'Sửa thương hiệu' : 'Thêm thương hiệu / NXB'}</h3>
            <label>Tên thương hiệu *<input required value={brandForm.name} onChange={(e) => setBrandForm({ ...brandForm, name: e.target.value, slug: editingBrand ? brandForm.slug : slugify(e.target.value) })} /></label>
            <label>Slug *<input required value={brandForm.slug} onChange={(e) => setBrandForm({ ...brandForm, slug: e.target.value })} /></label>
            <label>Logo URL<input value={brandForm.logo_url} onChange={(e) => setBrandForm({ ...brandForm, logo_url: e.target.value })} /></label>
            <label>Thứ tự hiển thị<input type="number" value={brandForm.sort_order} onChange={(e) => setBrandForm({ ...brandForm, sort_order: e.target.value })} /></label>
            <label>Mô tả<textarea rows={3} value={brandForm.description} onChange={(e) => setBrandForm({ ...brandForm, description: e.target.value })} /></label>
            <label className="admin-inline-check"><input type="checkbox" checked={brandForm.is_active} onChange={(e) => setBrandForm({ ...brandForm, is_active: e.target.checked })} /> Hiển thị</label>
            <div className="admin-modal-actions">
              {editingBrand && <button type="button" onClick={() => { setEditingBrand(null); setBrandForm({ name: '', slug: '', description: '', logo_url: '', sort_order: 0, is_active: true }); }}>Hủy</button>}
              <button type="submit" className="admin-primary-btn"><Plus size={14} /> {editingBrand ? 'Cập nhật' : 'Thêm thương hiệu'}</button>
            </div>
          </form>

          <section className="admin-panel">
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Thứ tự</th><th>Thương hiệu</th><th>Sản phẩm</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
                <tbody>
                  {brands.map((b) => (
                    <tr key={b.id}>
                      <td>{b.sort_order ?? 0}</td>
                      <td><strong>{b.name}</strong><br /><small className="admin-muted">{b.slug}</small></td>
                      <td>{b.product_count ?? 0}</td>
                      <td><span className={`admin-badge ${b.is_active !== 0 ? 'ok' : 'danger'}`}>{b.is_active !== 0 ? 'Hiển thị' : 'Ẩn'}</span></td>
                      <td>
                        <div className="admin-row-actions">
                          <button type="button" onClick={() => { setEditingBrand(b.id); setBrandForm({ name: b.name, slug: b.slug, description: b.description || '', logo_url: b.logo_url || '', sort_order: b.sort_order || 0, is_active: b.is_active !== 0 }); }}><Pencil size={14} /></button>
                          <button type="button" onClick={() => deleteBrand(b.id)}><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'assign' && (
        <form className="admin-panel" onSubmit={submitAssign}>
          <h3><Link2 size={16} /> Gắn sản phẩm vào danh mục</h3>
          <div className="admin-toolbar">
            <select value={assignCatId} onChange={(e) => setAssignCatId(e.target.value)} required>
              <option value="">— Chọn danh mục đích —</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button type="submit" className="admin-primary-btn">Gắn {selectedProducts.length} sản phẩm đã chọn</button>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Chọn</th><th>SKU</th><th>Tên sản phẩm</th><th>Danh mục hiện tại</th></tr></thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedProducts.includes(p.id)}
                        onChange={(e) => setSelectedProducts(e.target.checked ? [...selectedProducts, p.id] : selectedProducts.filter((id) => id !== p.id))}
                      />
                    </td>
                    <td>{p.sku}</td>
                    <td><strong>{p.name}</strong></td>
                    <td>{p.category_name || 'Chưa phân loại'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </form>
      )}
    </div>
  );
}
