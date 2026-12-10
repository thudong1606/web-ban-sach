import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../components/ProductCard';
import axios from 'axios';
import { useState } from 'react';

const FREE_SHIP_THRESHOLD = 500000;
const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=300&q=80';

export default function Cart() {
  const { cart, updateQuantity, removeFromCart, subtotal, notify, user } = useStore();
  const navigate = useNavigate();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [shipping, setShipping] = useState({ shippingName: user?.name || '', shippingPhone: user?.phone || '', shippingAddress: user?.address || '', note: '', paymentMethod: 'cod', couponCode: '' });
  const shippingFee = subtotal >= FREE_SHIP_THRESHOLD || subtotal === 0 ? 0 : 30000;
  const remaining = Math.max(0, FREE_SHIP_THRESHOLD - subtotal);
  const progress = Math.min(100, Math.round((subtotal / FREE_SHIP_THRESHOLD) * 100));

  const submitOrder = async (event) => {
    event.preventDefault();
    setCheckoutError('');
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const idempotencyKey = window.crypto?.randomUUID?.() || `pinkly-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const { data } = await axios.post('/api/orders', shipping, {
        headers: { Authorization: `Bearer ${token}`, 'Idempotency-Key': idempotencyKey }
      });
      notify(`Đặt hàng thành công • #${data.id}`);
      setCheckoutOpen(false);
      navigate('/account', { state: { tab: 'orders', orderId: data.id } });
    } catch (error) {
      setCheckoutError(error.response?.data?.message || 'Không thể tạo đơn hàng. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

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
              <span>{shippingFee ? formatPrice(shippingFee) : 'Miễn phí'}</span>
          </div>
          <hr />
          <div className="summary-row">
            <strong>Tổng cộng</strong>
            <strong style={{ color: 'var(--navy)', fontSize: 20 }}>
              {formatPrice(subtotal + shippingFee)}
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
                setShipping((current) => ({ ...current, shippingName: current.shippingName || user.name || '', shippingPhone: current.shippingPhone || user.phone || '', shippingAddress: current.shippingAddress || user.address || '' }));
                setCheckoutOpen(true);
              }
            }}
          >
            Tiến hành thanh toán
          </button>
          {checkoutOpen && (
            <form className="checkout-form" onSubmit={submitOrder}>
              <h3>Thông tin giao hàng</h3>
              {checkoutError && <div className="account-error">{checkoutError}</div>}
              <div className="field"><label>Người nhận</label><input required value={shipping.shippingName} onChange={(event) => setShipping({ ...shipping, shippingName: event.target.value })} /></div>
              <div className="field"><label>Số điện thoại</label><input required type="tel" value={shipping.shippingPhone} onChange={(event) => setShipping({ ...shipping, shippingPhone: event.target.value })} /></div>
              <div className="field"><label>Địa chỉ giao hàng</label><textarea required value={shipping.shippingAddress} onChange={(event) => setShipping({ ...shipping, shippingAddress: event.target.value })} /></div>
              <div className="field"><label>Mã giảm giá</label><input value={shipping.couponCode} onChange={(event) => setShipping({ ...shipping, couponCode: event.target.value.toUpperCase() })} placeholder="Không bắt buộc" /></div>
              <div className="field"><label>Phương thức thanh toán</label><select value={shipping.paymentMethod} onChange={(event) => setShipping({ ...shipping, paymentMethod: event.target.value })}><option value="cod">Thanh toán khi nhận hàng</option><option value="bank_transfer">Chuyển khoản (xác nhận thủ công)</option></select></div>
              <div className="field"><label>Ghi chú</label><textarea value={shipping.note} onChange={(event) => setShipping({ ...shipping, note: event.target.value })} /></div>
              <div className="checkout-total">Tổng thanh toán: <strong>{formatPrice(subtotal + shippingFee)}</strong><small> Mã giảm giá (nếu có) sẽ được tính tại máy chủ.</small></div>
              <div className="checkout-actions"><button type="button" className="btn btn-outline" onClick={() => setCheckoutOpen(false)}>Quay lại</button><button className="btn btn-primary" disabled={loading}>{loading ? 'Đang tạo đơn…' : 'Xác nhận đặt hàng'}</button></div>
            </form>
          )}
        </aside>
      </div>
    </>
  );
}
