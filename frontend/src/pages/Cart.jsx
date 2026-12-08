import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../components/ProductCard';

const FREE_SHIP_THRESHOLD = 500000;
const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=300&q=80';

export default function Cart() {
  const { cart, updateQuantity, removeFromCart, subtotal, notify, user } = useStore();
  const navigate = useNavigate();
  const shipping = subtotal >= FREE_SHIP_THRESHOLD || subtotal === 0 ? 0 : 30000;
  const remaining = Math.max(0, FREE_SHIP_THRESHOLD - subtotal);
  const progress = Math.min(100, Math.round((subtotal / FREE_SHIP_THRESHOLD) * 100));

  if (!cart.length) {
    return (
      <div className="empty-state">
        <div>
          <ShoppingBag size={64} />
          <h1>Giỏ hàng đang trống</h1>
          <p>Hãy chọn cho mình một cuốn sách yêu thích.</p>
          <Link className="btn btn-primary" to="/shop">
            Tiếp tục mua sắm
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="page-banner">
        <div className="container">
          <div className="breadcrumb">
            <Link to="/">Trang chủ</Link>
            <span>/</span>
            <span>Giỏ hàng</span>
          </div>
          <h1>Giỏ hàng của bạn</h1>
        </div>
      </div>

      <div className="container cart-layout">
        <div>
          {cart.map((item) => (
            <div className="cart-item" key={item.id}>
              <img
                src={item.image || item.image_url || FALLBACK_IMAGE}
                alt={item.name}
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_IMAGE;
                }}
              />
              <div>
                <Link
                  to={`/product/${item.slug}`}
                  style={{ color: 'var(--ink)', fontWeight: 700, textDecoration: 'none' }}
                >
                  {item.name}
                </Link>
                <div style={{ color: 'var(--navy)', fontWeight: 700, marginTop: 6 }}>
                  {formatPrice(item.price)}
                </div>
              </div>

              <div className="qty">
                <button
                  type="button"
                  aria-label="Giảm số lượng"
                  onClick={() => updateQuantity(item.id, item.quantity - 1)}
                >
                  <Minus size={16} />
                </button>
                <span>{item.quantity}</span>
                <button
                  type="button"
                  aria-label="Tăng số lượng"
                  onClick={() => updateQuantity(item.id, item.quantity + 1)}
                >
                  <Plus size={16} />
                </button>
              </div>

              <button
                type="button"
                className="favorite-btn"
                style={{ position: 'relative', top: 0, right: 0 }}
                onClick={() => removeFromCart(item.id)}
                aria-label="Xóa"
              >
                <Trash2 size={17} />
              </button>
            </div>
          ))}
        </div>

        <aside className="summary-card">
          <h3>Tóm tắt đơn hàng</h3>

          <div className="shipping-progress">
            {remaining === 0 ? (
              <span>Bạn đã đủ điều kiện <strong>miễn phí vận chuyển</strong>!</span>
            ) : (
              <span>
                Mua thêm <strong>{formatPrice(remaining)}</strong> để được miễn phí vận chuyển
              </span>
            )}
            <div className="shipping-progress-track">
              <div className="shipping-progress-bar" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <div className="summary-row">
            <span>Tạm tính</span>
            <strong>{formatPrice(subtotal)}</strong>
          </div>
          <div className="summary-row">
            <span>Vận chuyển</span>
            <span>{shipping ? formatPrice(shipping) : 'Miễn phí'}</span>
          </div>
          <hr />
          <div className="summary-row">
            <strong>Tổng cộng</strong>
            <strong style={{ color: 'var(--navy)', fontSize: 20 }}>
              {formatPrice(subtotal + shipping)}
            </strong>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              if (!user) {
                notify('Vui lòng đăng nhập để thanh toán', 'error');
                navigate('/login');
              } else {
                notify('Đơn hàng demo đã được xác nhận');
              }
            }}
          >
            Tiến hành thanh toán
          </button>
        </aside>
      </div>
    </>
  );
}
