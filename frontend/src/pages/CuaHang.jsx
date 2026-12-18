import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import ProductCard from '../components/TheSanPham';

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [brand, setBrand] = useState('');
  const [inStock, setInStock] = useState(false);
  const [page, setPage] = useState(Number(params.get('page') || 1));
  const [pagination, setPagination] = useState({ total: 0, limit: 12 });
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState(params.get('sort') || '');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const keyword = params.get('q') || '';
  const urlSort = params.get('sort') || '';

  useEffect(() => {
    setSort(urlSort);
  }, [urlSort]);

  useEffect(() => {
    axios.get('/api/products/filters').then(({ data }) => setBrands(data.brands || [])).catch(() => {});
    axios.get('/api/categories').then(({ data }) => setCategories(Array.isArray(data) ? data : [])).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const categorySlug = categories.find((item) => item.name === category)?.slug || '';
    axios.get('/api/products', { params: {
      search: keyword, category: categorySlug, brand, minPrice, maxPrice,
      inStock, sort: ({ priceAsc: 'price_asc', priceDesc: 'price_desc', new: 'new', sale: 'sale', popular: 'popular' })[sort] || '',
      page, limit: 12
    } }).then(({ data }) => {
      if (Array.isArray(data?.data)) setProducts(data.data);
      if (data?.pagination) setPagination(data.pagination);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [keyword, category, brand, minPrice, maxPrice, inStock, sort, page]);

  useEffect(() => { setPage(1); }, [keyword, category, brand, minPrice, maxPrice, inStock, sort]);

  const filtered = products;

  const hasFilters = Boolean(category || brand || minPrice || maxPrice || inStock || keyword);

  const resetFilters = () => {
    setCategory('');
    setMinPrice('');
    setMaxPrice('');
    setBrand('');
    setInStock(false);
    setSort('');
    setPage(1);
    setParams({});
  };

  return (
    <>
      <div className="page-banner">
        <div className="container">
          <div className="breadcrumb">
            <Link to="/">Trang chủ</Link>
            <span>/</span>
            <span>Cửa hàng</span>
          </div>
          <h1>{keyword ? `Tìm kiếm: ${keyword}` : 'Tất cả sản phẩm'}</h1>
        </div>
      </div>

      <div className="container">
        <div className="shop-layout">
          <aside className={`filter-panel ${mobileFilterOpen ? 'open' : ''}`}>
            <div className="filter-panel-head">
              <h3>Bộ lọc</h3>
              {hasFilters && (
                <button type="button" className="filter-reset" onClick={resetFilters}>
                  Xóa lọc
                </button>
              )}
            </div>

            <div className="filter-group">
              <strong>Danh mục</strong>
              <label>
                <input
                  type="checkbox"
                  checked={!category}
                  onChange={() => setCategory('')}
                />{' '}
                Tất cả
              </label>
              {categories.map((c) => (
                <label key={c.slug}>
                  <input
                    type="checkbox"
                    checked={category === c.name}
                    onChange={() => setCategory(category === c.name ? '' : c.name)}
                  />{' '}
                  {c.name}
                </label>
              ))}
            </div>

            <div className="filter-group">
              <strong>Nhà xuất bản / thương hiệu</strong>
              <select value={brand} onChange={(event) => setBrand(event.target.value)} aria-label="Lọc theo nhà xuất bản">
                <option value="">Tất cả nhà xuất bản</option>
                {brands.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </div>

            <div className="filter-group">
              <strong>Khoảng giá (VNĐ)</strong>
              <label>
                <input
                  type="number"
                  min="0"
                  placeholder="Giá thấp nhất"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                />
              </label>
              <label>
                <input
                  type="number"
                  min="0"
                  placeholder="Giá cao nhất"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                />
              </label>
            </div>
            <div className="filter-group">
              <label><input type="checkbox" checked={inStock} onChange={(event) => setInStock(event.target.checked)} /> Chỉ hiện sách còn hàng</label>
            </div>
          </aside>

          <div>
            <div className="shop-toolbar">
              <div className="shop-toolbar-left">
                <button
                  type="button"
                  className="mobile-filter-btn"
                  onClick={() => setMobileFilterOpen((open) => !open)}
                >
                  <SlidersHorizontal size={16} />
                  {mobileFilterOpen ? 'Ẩn bộ lọc' : 'Bộ lọc'}
                </button>
                <span>
                  Hiển thị <strong>{filtered.length}</strong> / {pagination.total} sản phẩm
                </span>
              </div>

              <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sắp xếp">
                <option value="">Sắp xếp mặc định</option>
                <option value="popular">Phổ biến, bán chạy</option>
                <option value="new">Sách mới nhất</option>
                <option value="priceAsc">Giá tăng dần</option>
                <option value="priceDesc">Giá giảm dần</option>
                <option value="sale">Khuyến mãi tốt nhất</option>
              </select>
            </div>

            {loading ? (
              <div className="loading">Đang tải sản phẩm...</div>
            ) : filtered.length ? (
              <div className="product-grid">
                {filtered.map((p, i) => (
                  <ProductCard key={p.id || i} product={p} index={i} />
                ))}
              </div>
            ) : (
              <div className="empty-inline">
                <h3>Không tìm thấy sản phẩm</h3>
                <p style={{ color: 'var(--muted)', marginBottom: 18 }}>
                  Thử từ khóa, khoảng giá hoặc danh mục khác.
                </p>
                <button type="button" className="btn btn-primary" onClick={resetFilters}>
                  Xem tất cả sách
                </button>
              </div>
            )}
            {!loading && pagination.total > pagination.limit && <div className="shop-pagination" aria-label="Phân trang">
              <button type="button" disabled={page <= 1} onClick={() => { const next = page - 1; setPage(next); setParams((current) => { current.set('page', String(next)); return current; }); }}>Trước</button>
              <span>Trang {page} / {Math.max(1, Math.ceil(pagination.total / pagination.limit))}</span>
              <button type="button" disabled={page >= Math.ceil(pagination.total / pagination.limit)} onClick={() => { const next = page + 1; setPage(next); setParams((current) => { current.set('page', String(next)); return current; }); }}>Sau</button>
            </div>}
          </div>
        </div>
      </div>
    </>
  );
}
