import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  Heart,
  ShoppingBag,
  UserRound,
  Menu,
  ChevronDown,
  ChevronRight,
  MapPin,
  Phone,
  Mail,
  BookOpen,
  LogOut,
  Settings,
  Package,
  X,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { useStore } from '../context/NguCanhCuaHang';

export default function Layout({ children }) {
  const [keyword, setKeyword] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [searchHistory, setSearchHistory] = useState(() => {
    try { return JSON.parse(localStorage.getItem('thudong-search-history') || '[]').slice(0, 5); } catch { return []; }
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [categories, setCategories] = useState([]);
  const [accountMenu, setAccountMenu] = useState(false);
  const [categoryMenu, setCategoryMenu] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const accountRef = useRef(null);
  const categoryRef = useRef(null);
  const searchRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { cartCount, favorites, user, logout, toast } = useStore();

  useEffect(() => {
    window.scrollTo(0, 0);
    setAccountMenu(false);
    setCategoryMenu(false);
    setMobileMenu(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleOutside = (event) => {
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setAccountMenu(false);
      }
      if (categoryRef.current && !categoryRef.current.contains(event.target)) {
        setCategoryMenu(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target)) setSearchOpen(false);
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') {
        setAccountMenu(false);
        setCategoryMenu(false);
        setMobileMenu(false);
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  useEffect(() => {
    const query = keyword.trim();
    if (query.length < 2) { setSuggestions([]); return undefined; }
    const timer = window.setTimeout(() => {
      axios.get('/api/products', { params: { search: query, limit: 5 } })
        .then(({ data }) => setSuggestions(Array.isArray(data?.data) ? data.data : []))
        .catch(() => setSuggestions([]));
    }, 220);
    return () => window.clearTimeout(timer);
  }, [keyword]);

  useEffect(() => {
    axios.get('/api/categories').then(({ data }) => setCategories(Array.isArray(data) ? data : [])).catch(() => setCategories([]));
  }, []);

  const rememberSearch = (value) => {
    const term = value.trim();
    if (!term) return;
    const next = [term, ...searchHistory.filter((item) => item.toLowerCase() !== term.toLowerCase())].slice(0, 5);
    setSearchHistory(next);
    localStorage.setItem('thudong-search-history', JSON.stringify(next));
  };

  const submitSearch = (event) => {
    event.preventDefault();
    const trimmed = keyword.trim();
    rememberSearch(trimmed);
    setSearchOpen(false);
    navigate(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : '/shop');
  };

  const isNavActive = (path, sortValue = '') => {
    const params = new URLSearchParams(location.search);
    if (path === '/') return location.pathname === '/';
    if (path === '/shop' && sortValue) {
      return location.pathname === '/shop' && params.get('sort') === sortValue;
    }
    if (path === '/shop') {
      return location.pathname === '/shop' && !params.get('sort');
    }
    return location.pathname === path;
  };

  return (
    <>
      <header className="header">
        <div className="container header-main">
          <button
            type="button"
            className="menu-btn"
            aria-label="Mở menu"
            onClick={() => setMobileMenu(true)}
          >
            <Menu size={20} />
          </button>

          <Link className="brand" to="/">
            <span className="brand-mark">
              <BookOpen />
            </span>
            <span className="brand-text">
              <strong>ThuDong Bookstore</strong>
              <span>BOOK STORE</span>
            </span>
          </Link>

          <form className="search" onSubmit={submitSearch} ref={searchRef}>
            <input
              value={keyword}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => { setKeyword(e.target.value); setSearchOpen(true); }}
              placeholder="Tìm tên sách, tác giả, chủ đề..."
              aria-label="Tìm kiếm sách"
            />
            <button type="submit" aria-label="Tìm kiếm">
              <Search size={18} />
            </button>
            {searchOpen && (suggestions.length > 0 || (!keyword.trim() && searchHistory.length > 0)) && (
              <div className="search-suggestions" role="listbox" aria-label="Gợi ý tìm kiếm">
                {keyword.trim() ? suggestions.map((item) => (
                  <Link key={item.id} to={`/product/${item.slug}`} onClick={() => { rememberSearch(keyword); setSearchOpen(false); }}>
                    <img src={item.image || item.image_url || ''} alt="" />
                    <span><strong>{item.name}</strong><small>{new Intl.NumberFormat('vi-VN').format(item.price)} ₫</small></span>
                  </Link>
                )) : searchHistory.map((term) => (
                  <button key={term} type="button" onClick={() => { setKeyword(term); setSearchOpen(false); navigate(`/shop?q=${encodeURIComponent(term)}`); }}>
                    <Search size={15} /> {term}
                  </button>
                ))}
                {!keyword.trim() && <button className="search-history-clear" type="button" onClick={() => { setSearchHistory([]); localStorage.removeItem('thudong-search-history'); }}>Xóa lịch sử</button>}
              </div>
            )}
          </form>

          <div className="header-actions">
            <Link className="icon-link" to="/favorites" title="Yêu thích" aria-label="Sách yêu thích">
              <Heart size={20} />
              {favorites.length > 0 && (
                <span className="cart-count heart-badge">{favorites.length}</span>
              )}
            </Link>

            <div className="account-menu-wrap" ref={accountRef}>
              {user ? (
                <>
                  <button
                    className="account-trigger"
                    type="button"
                    onClick={() => setAccountMenu((open) => !open)}
                    aria-expanded={accountMenu}
                  >
                    <span className="account-avatar">
                      {user.name?.charAt(0)?.toUpperCase() || 'U'}
                    </span>
                    <span className="account-trigger-name">{user.name?.split(' ')[0]}</span>
                    <ChevronDown size={14} />
                  </button>
                  {accountMenu && (
                    <div className="account-dropdown">
                      <div className="account-dropdown-user">
                        <strong>{user.name}</strong>
                        <span>{user.email}</span>
                        <small>{user.role?.toUpperCase()}</small>
                      </div>
                      <Link to="/account">
                        <Settings size={16} /> Tài khoản của tôi
                      </Link>
                      <Link to="/account">
                        <Package size={16} /> Đơn hàng của tôi
                      </Link>
                      {(user.role === 'admin' || user.permissions?.includes('products.read')) && <Link to="/admin/products"><Package size={16} /> Products</Link>}
                      {user.role === 'admin' && <Link to="/admin/users"><Settings size={16} /> Users &amp; permissions</Link>}
                      <button
                        type="button"
                        className="logout-link"
                        onClick={() => {
                          setAccountMenu(false);
                          logout();
                          navigate('/');
                        }}
                      >
                        <LogOut size={16} /> Đăng xuất
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <Link className="login-trigger" to="/login">
                  <UserRound size={18} />
                  <span>Đăng nhập</span>
                </Link>
              )}
            </div>

            <Link className="icon-link" to="/cart" title="Giỏ hàng" aria-label="Giỏ hàng">
              <ShoppingBag size={20} />
              {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
            </Link>
          </div>
        </div>

        <div className="nav-row">
          <div className="container">
            <div className="category-wrap" ref={categoryRef}>
              <button
                type="button"
                className="category-trigger"
                aria-expanded={categoryMenu}
                onClick={() => setCategoryMenu((open) => !open)}
              >
                <Menu size={18} />
                Danh mục
                <ChevronDown size={15} />
              </button>
              {categoryMenu && (
                <div className="category-dropdown">
                  <Link to="/shop">
                    <span>Tất cả sách</span>
                    <ChevronRight size={15} />
                  </Link>
                  {categories.map((category) => (
                    <Link
                      key={category.slug}
                      to={`/shop?q=${encodeURIComponent(category.name)}`}
                    >
                      <span>{category.name}</span>
                      <ChevronRight size={15} />
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <nav className="main-nav">
              <Link className={isNavActive('/') ? 'active' : ''} to="/">
                Trang chủ
              </Link>
              <Link className={isNavActive('/shop') ? 'active' : ''} to="/shop">
                Cửa hàng
              </Link>
              <Link className={isNavActive('/shop', 'new') ? 'active' : ''} to="/shop?sort=new">
                Sách mới
              </Link>
              <Link className={isNavActive('/shop', 'sale') ? 'active' : ''} to="/shop?sort=sale">
                Khuyến mãi
              </Link>
              <Link className={isNavActive('/about') ? 'active' : ''} to="/about">
                Giới thiệu
              </Link>
              <Link className={isNavActive('/contact') ? 'active' : ''} to="/contact">
                Liên hệ
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {mobileMenu && (
        <>
          <div className="mobile-drawer-backdrop" onClick={() => setMobileMenu(false)} />
          <aside className="mobile-drawer" aria-label="Menu điều hướng">
            <div className="mobile-drawer-head">
              <Link className="brand" to="/">
                <span className="brand-mark">
                  <BookOpen />
                </span>
                <span className="brand-text">
                  <strong>ThuDong Bookstore</strong>
                  <span>BOOK STORE</span>
                </span>
              </Link>
              <button
                type="button"
                className="icon-link"
                aria-label="Đóng menu"
                onClick={() => setMobileMenu(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="mobile-drawer-links">
              <Link className={isNavActive('/') ? 'active' : ''} to="/">
                Trang chủ
              </Link>
              <Link className={isNavActive('/shop') ? 'active' : ''} to="/shop">
                Cửa hàng
              </Link>
              <Link className={isNavActive('/shop', 'new') ? 'active' : ''} to="/shop?sort=new">
                Sách mới
              </Link>
              <Link className={isNavActive('/shop', 'sale') ? 'active' : ''} to="/shop?sort=sale">
                Khuyến mãi
              </Link>
              <Link className={isNavActive('/about') ? 'active' : ''} to="/about">
                Giới thiệu
              </Link>
              <Link className={isNavActive('/contact') ? 'active' : ''} to="/contact">
                Liên hệ
              </Link>
            </div>

            <div className="mobile-drawer-section">
              <h4>Danh mục sách</h4>
              <div className="mobile-drawer-links">
                {categories.map((category) => (
                  <Link
                    key={category.slug}
                    to={`/shop?q=${encodeURIComponent(category.name)}`}
                  >
                    {category.name}
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </>
      )}

      <main>{children}</main>

      <nav className="mobile-nav" aria-label="Điều hướng nhanh">
        <Link className={location.pathname === '/' ? 'active' : ''} to="/">
          <BookOpen size={20} />
          Trang chủ
        </Link>
        <Link className={location.pathname === '/shop' ? 'active' : ''} to="/shop">
          <Search size={20} />
          Cửa hàng
        </Link>
        <Link className={location.pathname === '/favorites' ? 'active' : ''} to="/favorites">
          <Heart size={20} />
          {favorites.length > 0 && <span className="mobile-nav-badge">{favorites.length}</span>}
          Yêu thích
        </Link>
        <Link className={location.pathname === '/cart' ? 'active' : ''} to="/cart">
          <ShoppingBag size={20} />
          {cartCount > 0 && <span className="mobile-nav-badge">{cartCount}</span>}
          Giỏ hàng
        </Link>
        <Link
          className={['/account', '/login', '/register'].includes(location.pathname) ? 'active' : ''}
          to={user ? '/account' : '/login'}
        >
          <UserRound size={20} />
          Tài khoản
        </Link>
      </nav>

      <footer className="footer">
        <div className="container footer-main">
          <div>
            <Link className="brand" to="/">
              <span className="brand-mark">
                <BookOpen />
              </span>
              <span className="brand-text">
                <strong>ThuDong Bookstore</strong>
                <span>BOOK STORE</span>
              </span>
            </Link>
            <p>
              Không gian tri thức dành cho mọi độc giả, với những tựa sách được tuyển chọn kỹ
              lưỡng và dịch vụ tận tâm.
            </p>
            <div className="socials">
              <a href="#facebook" onClick={(e) => e.preventDefault()} aria-label="Facebook">
                FB
              </a>
              <a href="#instagram" onClick={(e) => e.preventDefault()} aria-label="Instagram">
                IG
              </a>
              <a href="#youtube" onClick={(e) => e.preventDefault()} aria-label="YouTube">
                YT
              </a>
            </div>
          </div>

          <div>
            <h4>Về ThuDong Bookstore</h4>
            <Link to="/about">Giới thiệu</Link>
            <Link to="/contact">Liên hệ</Link>
            <Link to="/shop">Tủ sách nổi bật</Link>
            <Link to="/shop?sort=sale">Ưu đãi thành viên</Link>
          </div>

          <div>
            <h4>Chính sách</h4>
            <Link to="/about">Chính sách vận chuyển</Link>
            <Link to="/about">Đổi trả trong 7 ngày</Link>
            <Link to="/about">Bảo mật thanh toán</Link>
            <Link to="/contact">Hỗ trợ khách hàng</Link>
          </div>

          <div>
            <h4>Liên hệ</h4>
            <div className="footer-contact-item">
              <MapPin size={15} />
              <span>Hạ Bằng, Hà Nội</span>
            </div>
            <div className="footer-contact-item">
              <Phone size={15} />
              <a href="tel:0877885659">0877885659</a>
            </div>
            <div className="footer-contact-item">
              <Mail size={15} />
              <a href="mailto:linhanhoang6@gmail.com">linhanhoang6@gmail.com</a>
            </div>
          </div>
        </div>

        <div className="container footer-bottom">
          <span>© 2026 ThuDong Bookstore</span>
          <span>Visa · Mastercard · COD</span>
        </div>
      </footer>


      {toast && (
        <div className={`toast ${toast.type === 'error' ? 'error' : ''}`} role="status">
          {toast.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <span>{toast.message}</span>
        </div>
      )}
    </>
  );
}
