import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag, BookOpen, Tag, X } from 'lucide-react';
import { useStore } from '../context/NguCanhCuaHang';
import { formatPrice } from '../components/TheSanPham';
import axios from 'axios';
import { useEffect, useState } from 'react';

const FREE_SHIP_THRESHOLD = 300000;

export default function Cart() {
  const { cart, updateQuantity, removeFromCart, subtotal, notify, user } = useStore();
  const navigate = useNavigate();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [coupons, setCoupons] = useState([]);
  const [selectedCoupon, setSelectedCoupon] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [addressConfirmed, setAddressConfirmed] = useState(false);

  const [shipping, setShipping] = useState({
    shippingName: user?.name || '',
    shippingPhone: user?.phone || '',
    shippingAddress: user?.address || '',
    note: '',
    paymentMethod: 'cod',
    couponCode: ''
  });

  useEffect(() => {
    axios.get('/api/coupons/available').then((res) => setCoupons(res.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!user || !token) return;
    axios.get('/api/addresses', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        const list = res.data || [];
        setAddresses(list);
        const def = list.find((a) => a.mac_dinh || a.is_default) || list[0];
        if (def) {
          setShipping((prev) => ({
            ...prev,
            shippingName: def.ten_nguoi_nhan || def.recipient_name || prev.shippingName,
            shippingPhone: def.so_dien_thoai || def.phone || prev.shippingPhone,
            shippingAddress: def.dia_chi || def.address_line || prev.shippingAddress
          }));
          setAddressConfirmed(true);
        }
      })
      .catch(() => {});
  }, [user]);

  const shippingFee = subtotal >= FREE_SHIP_THRESHOLD || subtotal === 0 ? 0 : 30000;
  const remaining = Math.max(0, FREE_SHIP_THRESHOLD - subtotal);
  const progress = Math.min(100, Math.round((subtotal / FREE_SHIP_THRESHOLD) * 100));

  const discountAmount = (() => {
    if (!selectedCoupon) return 0;
    const minOrder = Number(selectedCoupon.don_toi_thieu || 0);
    if (subtotal < minOrder) return 0;
    const val = Number(selectedCoupon.gia_tri_giam || 0);
    const raw = selectedCoupon.loai_giam === 'percent' ? (subtotal * val) / 100 : val;
    return Math.min(Math.round(raw), subtotal);
  })();

  const finalTotal = Math.max(0, subtotal - discountAmount + shippingFee);

  const applyCoupon = (coupon) => {
    if (!coupon) {
      setSelectedCoupon(null);
      setShipping((prev) => ({ ...prev, couponCode: '' }));
      return;
    }
    const minOrder = Number(coupon.don_toi_thieu || 0);
    if (subtotal < minOrder) {
      notify(`Đơn tối thiểu ${formatPrice(minOrder)} mới dùng được mã ${coupon.ma_code}`, 'error');
      return;
    }
    setSelectedCoupon(coupon);
    setShipping((prev) => ({ ...prev, couponCode: coupon.ma_code }));
    notify(`Đã áp dụng mã ${coupon.ma_code}`);
  };

  const handleProceedCheckout = () => {
    if (!user) {
      notify('Vui lòng đăng nhập để thanh toán', 'error');
      navigate('/login');
      return;
    }
    setShipping((current) => ({
      ...current,
      shippingName: current.shippingName || user.name || '',
      shippingPhone: current.shippingPhone || user.phone || '',
      shippingAddress: current.shippingAddress || user.address || ''
    }));
    setCheckoutOpen(true);
  };

  const confirmAddressModal = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post('/api/addresses', {
        recipientName: shipping.shippingName,
        phone: shipping.shippingPhone,
        addressLine: shipping.shippingAddress,
        isDefault: true
      }, { headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
      setAddressConfirmed(true);
      setAddressModalOpen(false);
      setCheckoutOpen(true);
      notify('Đã xác nhận địa chỉ giao hàng');
    } catch {
      setAddressConfirmed(true);
      setAddressModalOpen(false);
      setCheckoutOpen(true);
    }
  };

  const submitOrder = async (event) => {
    event.preventDefault();
    setCheckoutError('');
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const { note, ...orderData } = shipping;
      const { data } = await axios.post('/api/orders', orderData, {
        headers: { Authorization: `Bearer ${token}` }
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
              {(item.image || item.image_url) ? <img src={item.image || item.image_url} alt={item.name} onError={(e) => e.currentTarget.remove()} /> : <div className="cart-image-empty"><BookOpen size={22} /><small>Chưa có ảnh</small></div>}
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
                <button type="button" aria-label="Giảm số lượng" onClick={() => updateQuantity(item.id, item.quantity - 1)}>
                  <Minus size={16} />
                </button>
                <span>{item.quantity}</span>
                <button type="button" aria-label="Tăng số lượng" onClick={() => updateQuantity(item.id, item.quantity + 1)}>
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

          {coupons.length > 0 && (
            <div style={{ margin: '12px 0', display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Tag size={14} /> Chọn mã giảm giá
              </label>
              <select
                value={selectedCoupon?.ma_code || ''}
                onChange={(e) => {
                  const code = e.target.value;
                  const found = coupons.find((c) => c.ma_code === code) || null;
                  applyCoupon(found);
                }}
              >
                <option value="">— Không dùng mã giảm giá —</option>
                {coupons.map((c) => (
                  <option key={c.ma} value={c.ma_code}>
                    {c.ma_code} · Giảm {c.loai_giam === 'percent' ? `${c.gia_tri_giam}%` : formatPrice(c.gia_tri_giam)} (Đơn ≥ {formatPrice(c.don_toi_thieu || 0)})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="summary-row">
            <span>Tạm tính</span>
            <strong>{formatPrice(subtotal)}</strong>
          </div>
          {discountAmount > 0 && (
            <div className="summary-row" style={{ color: '#2f855a' }}>
              <span>Giảm giá ({selectedCoupon?.ma_code})</span>
              <strong>-{formatPrice(discountAmount)}</strong>
            </div>
          )}
          <div className="summary-row">
            <span>Vận chuyển</span>
            <span>{shippingFee ? formatPrice(shippingFee) : 'Miễn phí'}</span>
          </div>
          <hr />
          <div className="summary-row">
            <strong>Tổng cộng</strong>
            <strong style={{ color: 'var(--navy)', fontSize: 20 }}>
              {formatPrice(finalTotal)}
            </strong>
          </div>

          <button type="button" className="btn btn-primary" onClick={handleProceedCheckout}>
            Tiến hành thanh toán
          </button>

          {checkoutOpen && (
            <form className="checkout-form" onSubmit={submitOrder}>
              <h3>Thông tin giao hàng</h3>
              {checkoutError && <div className="account-error">{checkoutError}</div>}
              <div className="field"><label>Người nhận</label><input required value={shipping.shippingName} onChange={(event) => setShipping({ ...shipping, shippingName: event.target.value })} /></div>
              <div className="field"><label>Số điện thoại</label><input required type="tel" value={shipping.shippingPhone} onChange={(event) => setShipping({ ...shipping, shippingPhone: event.target.value })} /></div>
              <div className="field"><label>Địa chỉ giao hàng</label><textarea required value={shipping.shippingAddress} onChange={(event) => setShipping({ ...shipping, shippingAddress: event.target.value })} /></div>
              <div className="field">
                <label>Mã giảm giá</label>
                <input
                  value={shipping.couponCode}
                  onChange={(event) => {
                    const code = event.target.value.toUpperCase();
                    setShipping({ ...shipping, couponCode: code });
                    const found = coupons.find((c) => c.ma_code === code) || null;
                    setSelectedCoupon(found);
                  }}
                  placeholder="Nhập hoặc chọn ở trên"
                />
              </div>
              <div className="field"><label>Phương thức thanh toán</label><select value={shipping.paymentMethod} onChange={(event) => setShipping({ ...shipping, paymentMethod: event.target.value })}><option value="cod">Thanh toán khi nhận hàng</option><option value="bank_transfer">Chuyển khoản (xác nhận thủ công)</option></select></div>
              <div className="field"><label>Ghi chú</label><textarea value={shipping.note} onChange={(event) => setShipping({ ...shipping, note: event.target.value })} /></div>
              <div className="checkout-total">
                Tổng thanh toán: <strong>{formatPrice(finalTotal)}</strong>
                {discountAmount > 0 && <small> (Đã trừ {formatPrice(discountAmount)} từ mã {selectedCoupon?.ma_code})</small>}
              </div>
              <div className="checkout-actions">
                <button type="button" className="btn btn-outline" onClick={() => setCheckoutOpen(false)}>Quay lại</button>
                <button className="btn btn-primary" disabled={loading}>{loading ? 'Đang tạo đơn…' : 'Xác nhận đặt hàng'}</button>
              </div>
            </form>
          )}
        </aside>
      </div>

      {addressModalOpen && (
        <div className="login-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setAddressModalOpen(false); }}>
          <form className="login-modal-card" onSubmit={confirmAddressModal} role="dialog" aria-modal="true">
            <button type="button" className="login-modal-close" aria-label="Đóng" onClick={() => setAddressModalOpen(false)}><X size={20} /></button>
            <span className="eyebrow">SỔ ĐỊA CHỈ</span>
            <h2>Xác nhận địa chỉ giao hàng</h2>
            <p style={{ fontSize: 13, color: '#6b6d7c', margin: 0 }}>Bạn chưa có địa chỉ mặc định. Vui lòng nhập địa chỉ nhận hàng để tiếp tục đặt đơn.</p>
            <div className="field"><label>Người nhận *</label><input required value={shipping.shippingName} onChange={(e) => setShipping({ ...shipping, shippingName: e.target.value })} /></div>
            <div className="field"><label>Số điện thoại *</label><input required type="tel" value={shipping.shippingPhone} onChange={(e) => setShipping({ ...shipping, shippingPhone: e.target.value })} /></div>
            <div className="field"><label>Địa chỉ chi tiết *</label><textarea required rows={3} value={shipping.shippingAddress} onChange={(e) => setShipping({ ...shipping, shippingAddress: e.target.value })} placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố" /></div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Lưu &amp; Tiếp tục thanh toán</button>
          </form>
        </div>
      )}
    </>
  );
}
