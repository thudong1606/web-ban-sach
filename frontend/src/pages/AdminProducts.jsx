import { useEffect, useState } from 'react';
import axios from 'axios';
import { Plus, Pencil, Ban, Search, ChevronDown, ChevronUp, X, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Link, Navigate } from 'react-router-dom';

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
  is_featured: false,
  is_new: true,
  is_bestseller: false,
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
        attributes: item.attributes || [],
        variants: item.variants || [],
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
      let productId = editing;
      if (editing) {
        await axios.put(`/api/products/${editing}`, payload, { headers });
      } else {
        const response = await axios.post('/api/products', payload, { headers });
        productId = response.data.id;
      }
      if (productId) {
        await axios.put(`/api/products/${productId}/images`, { images: form.images }, { headers });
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
          <section className="admin-product-form compact">
            <div className="admin-form-head">
              <h3>{editing ? `Cập nhật: ${form.name}` : 'Thêm sản phẩm mới'}</h3>
              <button type="button" className="admin-collapse-btn" onClick={closeForm}>
                <X size={15} /> Thu gọn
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
                      <label>URL hình ảnh (mỗi dòng 1 link)</label>
                      <textarea
                        value={(form.images || [])
                          .map((image) => (typeof image === 'string' ? image : image.image_url))
                          .join('\n')}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            images: e.target.value
                              .split('\n')
                              .filter(Boolean)
                              .map((url, index) => ({ image_url: url, is_primary: index === 0 }))
                          })
                        }
                        placeholder="https://..."
                      />
                    </div>
                  </div>

                  <div className="admin-check-grid inline">
                    <label>
                      <input
                        type="checkbox"
                        checked={form.is_featured}
                        onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                      />{' '}
                      Nổi bật
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={form.is_new}
                        onChange={(e) => setForm({ ...form, is_new: e.target.checked })}
                      />{' '}
                      Sản phẩm mới
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={form.is_bestseller}
                        onChange={(e) => setForm({ ...form, is_bestseller: e.target.checked })}
                      />{' '}
                      Bán chạy
                    </label>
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
              <Link to="/admin/ai-training" className="btn btn-outline btn-sm">
                <Sparkles size={15} /> Training AI
              </Link>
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
                  <th>Trạng thái</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div className="admin-product-cell">
                        <img
                          src={
                            product.image_url ||
                            'https://images.unsplash.com/photo-1516979187457-637abb4f9353?w=180'
                          }
                          alt=""
                        />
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
