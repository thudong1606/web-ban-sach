import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Tag,
  Check,
  Truck,
  ShieldCheck,
  Gift,
  RotateCcw,
  Feather,
  ChartNoAxesColumn,
  Leaf,
  Palette,
  Globe2,
  Brain
} from 'lucide-react';
import ProductCard from '../components/TheSanPham';
import { BookOpen } from 'lucide-react';

const HERO_SLIDES = [
  {
    kicker: 'Tuyển tập mùa mới',
    title: 'Mở ra thế giới',
    highlight: 'trong từng cuốn sách',
    description:
      'Những cuốn sách hay, được tuyển chọn riêng cho hành trình khám phá, học hỏi và cảm hứng của bạn.',
    image:
      'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=1800&q=90',
    alt: 'Không gian đọc sách ThuDong Bookstore',
    primaryText: 'Mua ngay',
    primaryTo: '/shop',
    secondaryText: 'Khám phá ThuDong Bookstore',
    secondaryTo: '/about'
  },
  {
    kicker: 'Sách kỹ năng & tư duy',
    title: 'Nuôi dưỡng thói quen',
    highlight: 'tốt đẹp mỗi ngày',
    description:
      'Tuyển chọn những tựa sách tâm lý, phát triển bản thân và kinh tế được hàng nghìn độc giả yêu thích.',
    image:
      'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1800&q=90',
    alt: 'Tủ sách kỹ năng và văn học',
    primaryText: 'Xem sách mới',
    primaryTo: '/shop?sort=new',
    secondaryText: 'Xem tất cả',
    secondaryTo: '/shop'
  },
  {
    kicker: 'Ưu đãi tháng hồng',
    title: 'Sách hay giá dịu',
    highlight: 'giảm đến 30%',
    description:
      'Miễn phí vận chuyển toàn quốc cho đơn từ 300.000đ cùng nhiều quà tặng bookmark độc quyền từ ThuDong Bookstore.',
    image:
      'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=1800&q=90',
    alt: 'Ưu đãi sách tại ThuDong Bookstore',
    primaryText: 'Săn ưu đãi ngay',
    primaryTo: '/shop?sort=sale',
    secondaryText: 'Liên hệ tư vấn',
    secondaryTo: '/contact'
  }
];

export default function Home() {
  const [products, setProducts] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [categories, setCategories] = useState([]);
  const [slide, setSlide] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(2 * 3600 + 14 * 60 + 38);

  const [coupons, setCoupons] = useState([]);
  const [savedCodes, setSavedCodes] = useState(() => JSON.parse(localStorage.getItem('thudong-saved-vouchers') || '[]'));
  const saveVoucher = (code) => {
    if (savedCodes.includes(code)) return;
    const next = [...savedCodes, code];
    setSavedCodes(next);
    localStorage.setItem('thudong-saved-vouchers', JSON.stringify(next));
  };
  useEffect(() => {
    axios
      .get('/api/products?limit=8')
      .then((res) => {
        setProducts(Array.isArray(res.data?.data) ? res.data.data : []);
      })
      .catch(() => {});
    axios.get('/api/products?limit=8&sort=popular').then((res) => setBestSellers(res.data?.data || [])).catch(() => {});
    axios.get('/api/products?limit=8&sort=new').then((res) => setNewArrivals(res.data?.data || [])).catch(() => {});
    axios.get('/api/categories').then(({ data }) => setCategories(Array.isArray(data) ? data : [])).catch(() => {});
    axios.get('/api/coupons/available').then((res) => setCoupons(res.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlide((value) => (value + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const countdownTimer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 2 * 3600 + 14 * 60 + 38));
    }, 1000);
    return () => clearInterval(countdownTimer);
  }, []);

  const flashProducts = useMemo(() => {
    const discounted = products.filter(
      (item) => item.original_price && item.original_price > item.price
    );
    if (discounted.length >= 4) return discounted.slice(0, 4);
    if (products.length > 4) return products.slice(4, 8);
    return products.slice(0, 4);
  }, [products]);

  const hours = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');

  const icons = [Feather, ChartNoAxesColumn, Leaf, Palette, Globe2, Brain];
  const currentSlide = HERO_SLIDES[slide];

  return (
    <>
      <section className="hero">
        <div className="container">
          <div className="hero-shell">
            <div className="hero-slide">
              <img src={currentSlide.image} alt={currentSlide.alt} />
              <div className="hero-overlay" />
            </div>

            <div className="hero-copy">
              <span className="hero-kicker">{currentSlide.kicker}</span>
              <h1>
                {currentSlide.title}
                <br />
                <em>{currentSlide.highlight}</em>
              </h1>
              <p>{currentSlide.description}</p>
              <div className="hero-actions">
                <Link className="btn btn-primary" to={currentSlide.primaryTo}>
                  {currentSlide.primaryText} <ArrowRight size={17} />
                </Link>
                <Link className="btn btn-light" to={currentSlide.secondaryTo}>
                  {currentSlide.secondaryText}
                </Link>
              </div>
            </div>

            <button
              type="button"
              className="hero-arrow prev"
              aria-label="Slide trước"
              onClick={() =>
                setSlide((value) => (value - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
              }
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              className="hero-arrow next"
              aria-label="Slide tiếp theo"
              onClick={() => setSlide((value) => (value + 1) % HERO_SLIDES.length)}
            >
              <ChevronRight size={20} />
            </button>

            <div className="hero-dots">
              {HERO_SLIDES.map((item, dot) => (
                <button
                  key={item.kicker}
                  type="button"
                  aria-label={`Chuyển đến slide ${dot + 1}`}
                  className={`hero-dot ${slide === dot ? 'active' : ''}`}
                  onClick={() => setSlide(dot)}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="container" style={{ marginTop: 22 }}>
        {coupons.length > 0 && (
          <div style={{ background: '#fff', border: '1px solid #ececf3', borderRadius: 14, padding: '18px 20px', display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: 18, display: 'flex', alignItems: 'center', gap: 8 }}><Tag size={18} color="#bd3470" /> Kho Voucher ưu đãi</h2>
              <Link to="/gio-hang" style={{ fontSize: 13, fontWeight: 700, color: '#bd3470', textDecoration: 'none' }}>Dùng ngay tại giỏ hàng →</Link>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 10 }}>
              {coupons.map((c) => {
                const isSaved = savedCodes.includes(c.ma_code);
                return (
                  <div key={c.ma} style={{ border: '1px dashed #e2a4bf', borderRadius: 10, padding: 12, background: '#fff9fb', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    <div>
                      <strong style={{ color: '#bd3470', fontSize: 14 }}>{c.ma_code}</strong>
                      <div style={{ fontSize: 12, color: '#333', fontWeight: 600 }}>
                        Giảm {c.loai_giam === 'percent' ? `${c.gia_tri_giam}%` : `${Number(c.gia_tri_giam).toLocaleString('vi-VN')}đ`}
                      </div>
                      <small style={{ fontSize: 11, color: '#777' }}>Đơn từ {Number(c.don_toi_thieu || 0).toLocaleString('vi-VN')}đ</small>
                    </div>
                    <button
                      type="button"
                      className={isSaved ? 'btn btn-outline' : 'btn btn-primary'}
                      style={{ padding: '6px 12px', fontSize: 12, whiteSpace: 'nowrap' }}
                      disabled={isSaved}
                      onClick={() => saveVoucher(c.ma_code)}
                    >
                      {isSaved ? <><Check size={13} /> Đã lưu</> : 'Lưu mã'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <div className="container benefits">
        <div className="benefit">
          <div className="benefit-icon">
            <Truck size={20} />
          </div>
          <div>
            <strong>Miễn phí vận chuyển</strong>
            <span>Cho đơn từ 300.000đ</span>
          </div>
        </div>
        <div className="benefit">
          <div className="benefit-icon">
            <RotateCcw size={20} />
          </div>
          <div>
            <strong>Đổi trả dễ dàng</strong>
            <span>Trong vòng 7 ngày</span>
          </div>
        </div>
        <div className="benefit">
          <div className="benefit-icon">
            <ShieldCheck size={20} />
          </div>
          <div>
            <strong>Thanh toán an tâm</strong>
            <span>Bảo mật 100%</span>
          </div>
        </div>
        <div className="benefit">
          <div className="benefit-icon">
            <Gift size={20} />
          </div>
          <div>
            <strong>Ưu đãi độc quyền</strong>
            <span>Quà tặng thành viên</span>
          </div>
        </div>
      </div>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Khám phá theo chủ đề</span>
              <h2>Danh mục nổi bật</h2>
            </div>
            <Link className="view-all" to="/shop">
              Xem tất cả <ArrowRight size={16} />
            </Link>
          </div>
          <div className="category-grid">
            {categories.map((category, index) => {
              const Icon = icons[index] || Feather;
              return (
                <Link
                  className="category-card"
                  key={category.slug}
                  to={`/shop?q=${encodeURIComponent(category.name)}`}
                >
                  {category.image_url ? <img src={category.image_url} alt={category.name} loading="lazy" /> : <span className="category-placeholder"><BookOpen size={28} /></span>}
                  <div>
                    <strong>{category.name}</strong>
                    <Icon size={18} />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Sách được yêu thích</span>
              <h2>Sản phẩm nổi bật</h2>
            </div>
            <Link className="view-all" to="/shop">
              Xem cửa hàng <ArrowRight size={16} />
            </Link>
          </div>
          {products.length ? <div className="product-grid">
            {products.slice(0, 8).map((product, index) => (
              <ProductCard key={product.id || index} product={product} index={index} />
            ))}
          </div> : <p className="empty-inline">Chưa có sách trong cửa hàng.</p>}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head"><div><span className="eyebrow">Độc giả lựa chọn</span><h2>Sách bán chạy</h2></div><Link className="view-all" to="/shop?sort=popular">Xem tất cả <ArrowRight size={16} /></Link></div>
          {bestSellers.length ? <div className="product-grid">{bestSellers.slice(0, 4).map((product, index) => <ProductCard key={product.id || index} product={product} index={index} />)}</div> : <p className="empty-inline">Chưa có dữ liệu sách bán chạy.</p>}
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head"><div><span className="eyebrow">Vừa lên kệ</span><h2>Sách mới về</h2></div><Link className="view-all" to="/shop?sort=new">Xem tất cả <ArrowRight size={16} /></Link></div>
          {newArrivals.length ? <div className="product-grid">{newArrivals.slice(0, 4).map((product, index) => <ProductCard key={product.id || index} product={product} index={index} />)}</div> : <p className="empty-inline">Chưa có sách mới.</p>}
        </div>
      </section>

      <section className="section">
        <div className="container flash-shell">
          <div className="flash-head">
            <div>
              <span className="eyebrow" style={{ color: '#ffd7e6' }}>
                Ưu đãi trong tuần
              </span>
              <h2>Flash Sale ThuDong Bookstore</h2>
            </div>
            <div className="countdown" aria-label="Thời gian còn lại">
              <div className="countdown-box">
                <strong>{hours}</strong>
                <small>Giờ</small>
              </div>
              <div className="countdown-box">
                <strong>{minutes}</strong>
                <small>Phút</small>
              </div>
              <div className="countdown-box">
                <strong>{seconds}</strong>
                <small>Giây</small>
              </div>
            </div>
          </div>
          {flashProducts.length ? <div className="product-grid">
            {flashProducts.map((product, index) => (
              <ProductCard key={product.id || index} product={product} index={index} />
            ))}
          </div> : <p className="empty-inline">Hiện chưa có sách khuyến mãi.</p>}
        </div>
      </section>

      <section className="section">
        <div className="container promo-grid">
          <article className="promo-card">
            <img
              src="https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1000&q=85"
              alt="Ưu đãi tháng mới"
            />
            <div className="promo-copy">
              <span>Ưu đãi thành viên</span>
              <h3>Sách hay – Giá tốt</h3>
              <p>Giảm đến 30% cho thành viên ThuDong Bookstore trong tháng này.</p>
              <Link className="btn btn-light" to="/shop?sort=sale">
                Khám phá ngay
              </Link>
            </div>
          </article>
          <article className="promo-card">
            <img
              src="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1000&q=85"
              alt="Câu lạc bộ đọc sách"
            />
            <div className="promo-copy">
              <span>Cộng đồng đọc</span>
              <h3>Tìm người đồng hành</h3>
              <p>Tham gia câu lạc bộ sách ThuDong Bookstore mỗi tuần.</p>
              <Link className="btn btn-light" to="/about">
                Tìm hiểu thêm
              </Link>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
