import { useEffect, useState } from 'react';
import axios from 'axios';
import { Plus, Pencil, Ban, Search, ChevronDown, ChevronUp, X } from 'lucide-react';
import { useStore } from '../context/NguCanhCuaHang';
import { Link, Navigate } from 'react-router-dom';
import { docAnhTuTep } from '../utils/docAnh';

const empty = {
  name: '',
  sku: '',
  slug: '',
  brand: '',
  category_id: '',
  description: '',
  price: '',
  original_price: '',
  promo_price: '',
  stock: 0,
  is_active: true,
  attributes: [],
  variants: [],
  images: []
};

export default function AdminProducts() {
  const { user, notify } = useStore();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false);

  if (!user || !['admin', 'staff'].includes(user.role)) return <Navigate to="/" />;
  const headers = { Authorization: `Bearer ${localStorage.getItem('token')}` };

  const load = async () => {
    setLoading(true);
    try {
      const [productResponse, filterResponse] = await Promise.all([
        axios.get('/api/products/admin/list', { headers }),
        axios.get('/api/products/filters')
      ]);
      setProducts(productResponse.data.data || []);
      setCategories(filterResponse.data.categories || []);
    } catch (error) {
      notify(error.response?.data?.message || 'Không thể tải danh sách sản phẩm', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(empty);
    setShowAdvanced(false);
    setFormOpen(true);
  };

  const closeForm = () => {
    setEditing(null);
    setForm(empty);
    setFormOpen(false);
  };

  const openEdit = async (product) => {
    try {
      const response = await axios.get(`/api/products/admin/${product.id}`, { headers });
      const item = response.data;
      setEditing(item.id);
      setForm({
        ...item,
        price: item.price,
        original_price: item.original_price || '',
        promo_price: item.promo_price || '',
        stock: item.stock,
        images: item.images || []
      });
      setShowAdvanced(true);
      setFormOpen(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      notify(error.response?.data?.message || 'Không thể tải sản phẩm', 'error');
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    try {
      const payload = {
        ...form,
        category_id: form.category_id ? Number(form.category_id) : null,
        price: Number(form.price),
        original_price: form.original_price === '' ? null : Number(form.original_price),
        promo_price: form.promo_price === '' ? null : Number(form.promo_price),
        stock: Number(form.stock)
      };
      if (editing) {
        await axios.put(`/api/products/${editing}`, payload, { headers });
      } else {
        await axios.post('/api/products', payload, { headers });
      }
      notify(editing ? 'Cập nhật sản phẩm thành công' : 'Thêm sản phẩm thành công');
      closeForm();
      await load();
    } catch (error) {
      notify(error.response?.data?.message || 'Không thể lưu sản phẩm', 'error');
    }
  };

  const deactivate = async (product) => {
    if (!window.confirm(`Ngừng bán "${product.name}"?`)) return;
    try {
      await axios.delete(`/api/products/${product.id}`, { headers });
      notify('Đã cập nhật trạng thái sản phẩm');
      await load();
    } catch (error) {
      notify(error.response?.data?.message || 'Không thể ngừng kinh doanh', 'error');
    }
  };

  const filtered = products.filter((product) =>
    `${product.name} ${product.sku || ''} ${product.brand || ''}`
      .toLowerCase()
      .includes(keyword.toLowerCase())
  );

  return (
    <>
      <div className="page-banner">
        <div className="container">
          <div className="breadcrumb">
            <Link to="/">Trang chủ</Link>
            <span>/</span>
            <span>Quản trị</span>
            <span>/</span>
            <span>Sản phẩm</span>
          </div>
          <h1>Quản lý sản phẩm</h1>
        </div>
      </div>

      <div className="container admin-products-stack">
        {formOpen && (
          <div className="admin-modal-backdrop admin-form-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeForm(); }}>
          <section className="admin-modal admin-modal-wide admin-product-form compact" role="dialog" aria-modal="true" aria-labelledby="admin-product-form-title">
            <div className="admin-form-head">
              <div><span className="admin-eyebrow">QUẢN LÝ KHO SÁCH</span><h3 id="admin-product-form-title">{editing ? `Cập nhật: ${form.name}` : 'Thêm sản phẩm mới'}</h3></div>
              <button type="button" className="admin-modal-close" aria-label="Đóng biểu mẫu" onClick={closeForm}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={submit}>
              <div className="admin-compact-grid">
                <div className="field">
                  <label>Tên sản phẩm *</label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Nhập tên sách"
                    required
                  />
                </div>
                <div className="field">
                  <label>SKU *</label>
                  <input
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                    placeholder="VD: SKU000010"
                    required
                  />
                </div>
                <div className="field">
                  <label>Danh mục</label>
                  <select
                    value={form.category_id || ''}
                    onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                  >
                    <option value="">Chọn danh mục</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>NXB / Thương hiệu</label>
                  <input
                    value={form.brand || ''}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    placeholder="Nhã Nam, Kim Đồng..."
                  />
                </div>
              </div>

              <div className="admin-compact-grid">
                <div className="field">
                  <label>Giá bán *</label>
                  <input
                    type="number"
                    min="1"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="89000"
                    required
                  />
                </div>
                <div className="field">
                  <label>Giá niêm yết</label>
                  <input
                    type="number"
                    min="0"
                    value={form.original_price}
                    onChange={(e) => setForm({ ...form, original_price: e.target.value })}
                    placeholder="110000"
                  />
                </div>
                <div className="field">
                  <label>Giá khuyến mãi</label>
                  <input
                    type="number"
                    min="0"
                    value={form.promo_price}
                    onChange={(e) => setForm({ ...form, promo_price: e.target.value })}
                    placeholder="Tuỳ chọn"
                  />
                </div>
                <div className="field">
                  <label>Tồn kho</label>
                  <input
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  />
                </div>
              </div>

              {showAdvanced && (
                <div className="admin-advanced-box">
                  <div className="admin-compact-grid three">
                    <div className="field">
                      <label>Slug</label>
                      <input
                        value={form.slug}
                        onChange={(e) => setForm({ ...form, slug: e.target.value })}
                        placeholder="Tự tạo nếu để trống"
                      />
                    </div>
                    <div className="field">
                      <label>Mô tả ngắn</label>
                      <textarea
                        value={form.description || ''}
                        onChange={(e) => setForm({ ...form, description: e.target.value })}
                        placeholder="Giới thiệu nội dung sách..."
                      />
                    </div>
                    <div className="field">
                      <label>Chọn ảnh sản phẩm (tối đa 8 ảnh, mỗi ảnh tối đa 2 MB)</label>
                      <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple onChange={async (event) => {
                        try { setForm({ ...form, images: await docAnhTuTep(event.target.files) }); }
                        catch (error) { notify(error.message, 'error'); }
                        event.target.value = '';
                      }} />
                      {(form.images || []).length > 0 && <div className="product-image-previews">{form.images.map((image, index) => <img key={`${image}-${index}`} src={typeof image === 'string' ? image : image.image_url} alt={`Ảnh sản phẩm ${index + 1}`} />)}</div>}
                    </div>
                  </div>

                  <div className="admin-check-grid inline">
                    <label>
                      <input
                        type="checkbox"
                        checked={form.is_active}
                        onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                      />{' '}
                      Đang kinh doanh
                    </label>
                  </div>
                </div>
              )}

              <div className="admin-form-actions">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowAdvanced((open) => !open)}
                >
                  {showAdvanced ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  {showAdvanced ? 'Ẩn tùy chọn nâng cao' : 'Slug, mô tả, ảnh & nhãn'}
                </button>
                <div className="admin-form-submit-group">
                  <button type="button" className="btn btn-outline btn-sm" onClick={closeForm}>
                    Hủy
                  </button>
                  <button className="btn btn-primary btn-sm" disabled={loading}>
                    <Plus size={15} /> {editing ? 'Lưu thay đổi' : 'Lưu sản phẩm'}
                  </button>
                </div>
              </div>
            </form>
          </section>
          </div>
        )}

        <section className="admin-product-list">
          <div className="admin-list-head">
            <div>
              <strong>{filtered.length}</strong> sản phẩm
            </div>
            <div className="admin-list-tools">
              <label className="admin-search">
                <Search size={16} />
                <input
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Tên, SKU, thương hiệu"
                />
              </label>
              {!formOpen && (
                <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                  <Plus size={16} /> Thêm sản phẩm
                </button>
              )}
            </div>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Sản phẩm</th>
                  <th>SKU</th>
                  <th>Giá</th>
                  <th>Tồn kho</th>
                  <th>Đã bán</th>
                  <th>Trạng thái</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div className="admin-product-cell">
                        {product.image_url && <img src={product.image_url} alt={product.name} onError={(event) => event.currentTarget.remove()} />}
                        <div>
                          <strong>{product.name}</strong>
                          <small>{product.category_name || 'Chưa phân loại'}</small>
                        </div>
                      </div>
                    </td>
                    <td>{product.sku || '-'}</td>
                    <td>
                      {new Intl.NumberFormat('vi-VN', {
                        style: 'currency',
                        currency: 'VND'
                      }).format(product.price)}
                    </td>
                    <td>
                      <span className={product.stock < 10 ? 'stock-low' : 'stock-ok'}>
                        {product.stock}
                      </span>
                    </td>
                    <td><strong className="admin-sold-cell">{Number(product.sold_count || 0)}</strong></td>
                    <td>
                      <span className={product.is_active ? 'status-active' : 'status-inactive'}>
                        {product.is_active ? 'Đang bán' : 'Ngừng bán'}
                      </span>
                    </td>
                    <td>
                      <div className="admin-row-actions">
                        <button type="button" title="Sửa" onClick={() => openEdit(product)}>
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          title="Ngừng kinh doanh"
                          onClick={() => deactivate(product)}
                        >
                          <Ban size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
