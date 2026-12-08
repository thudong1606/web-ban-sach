import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Link, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { fallbackProducts, categories } from '../data';

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState(fallbackProducts);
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
    axios
      .get('/api/products?limit=100')
      .then((r) => {
        if (r.data?.data?.length) setProducts(r.data.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    let rows = [...products];
    if (keyword) {
      const q = keyword.toLowerCase();
      rows = rows.filter((p) =>
        `${p.name} ${p.brand || ''} ${p.category_name || ''}`.toLowerCase().includes(q)
      );
    }
    if (category) {
      rows = rows.filter((p) =>
        (p.category_name || '').toLowerCase().includes(category.toLowerCase())
      );
    }
    if (minPrice !== '') {
      rows = rows.filter((p) => Number(p.price) >= Number(minPrice));
    }
    if (maxPrice !== '') {
      rows = rows.filter((p) => Number(p.price) <= Number(maxPrice));
    }
    if (sort === 'priceAsc') rows.sort((a, b) => a.price - b.price);
    if (sort === 'priceDesc') rows.sort((a, b) => b.price - a.price);
    if (sort === 'sale') {
      rows.sort(
        (a, b) =>
          ((b.original_price || b.price) - b.price) -
          ((a.original_price || a.price) - a.price)
      );
    }
    if (sort === 'new') {
      rows.sort((a, b) => Number(Boolean(b.is_new)) - Number(Boolean(a.is_new)) || b.id - a.id);
    }
    return rows;
  }, [products, keyword, category, minPrice, maxPrice, sort]);

  const hasFilters = Boolean(category || minPrice || maxPrice || keyword);

  const resetFilters = () => {
    setCategory('');
    setMinPrice('');
    setMaxPrice('');
    setSort('');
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
                  Hiển thị <strong>{filtered.length}</strong> sản phẩm
                </span>
              </div>

              <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sắp xếp">
                <option value="">Sắp xếp mặc định</option>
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
          </div>
        </div>
      </div>
    </>
  );
}
