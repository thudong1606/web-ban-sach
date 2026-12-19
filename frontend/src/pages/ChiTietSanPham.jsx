import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Heart, ShoppingBag, Minus, Plus, Star, Truck, ShieldCheck, RotateCcw } from 'lucide-react';
import { useStore } from '../context/NguCanhCuaHang';
import { formatPrice } from '../components/TheSanPham';
import ProductCard from '../components/TheSanPham';

export default function ProductDetail() {
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [reviews, setReviews] = useState([]);
  const [related, setRelated] = useState([]);
  const [reviewFilter, setReviewFilter] = useState(0);
  const [eligibleOrders, setEligibleOrders] = useState([]);
  const [reviewOrderId, setReviewOrderId] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [eligibilityChecked, setEligibilityChecked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const { addToCart, toggleFavorite, favorites, user, notify } = useStore();
  const navigate = useNavigate();

  useEffect(() => {
    setProduct(null);
    setLoading(true);
    setNotFound(false);
    setQuantity(1);
    setActiveImage(0);
    setEligibilityChecked(false);
    setEligibleOrders([]);
    axios
      .get(`/api/products/${slug}`)
      .then((r) => {
        setProduct(r.data);
        axios.get(`/api/reviews/product/${r.data.id}`).then(({ data }) => setReviews(Array.isArray(data) ? data : [])).catch(() => setReviews([]));
        axios.get('/api/products', { params: { category: r.data.category_slug, limit: 5 } }).then(({ data }) => setRelated((data.data || []).filter((item) => item.id !== r.data.id).slice(0, 4))).catch(() => setRelated([]));
        if (user?.role === 'customer') {
          axios.get(`/api/reviews/eligible-orders/${r.data.id}`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })
            .then(({ data }) => {
              const orders = Array.isArray(data) ? data : [];
              setEligibleOrders(orders);
              setReviewOrderId(orders[0]?.id ? String(orders[0].id) : '');
            })
            .catch(() => setEligibleOrders([]))
            .finally(() => setEligibilityChecked(true));
        } else {
          setEligibilityChecked(true);
        }
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug, user?.id, user?.role]);

  if (loading) return <div className="loading">Đang tải chi tiết sản phẩm...</div>;
  if (!product) return <div className="empty-state"><div><h1>{notFound ? 'Không tìm thấy sách' : 'Chưa có dữ liệu sách'}</h1><p>Thông tin sách chưa có trong cơ sở dữ liệu.</p><Link className="btn btn-primary" to="/shop">Xem cửa hàng</Link></div></div>;

  const liked = favorites.some((i) => i.id === product.id);
  const stock = product.stock == null ? 99 : Number(product.stock);
  const outOfStock = stock <= 0;
  const discount =
    product.original_price && product.original_price > product.price
      ? Math.round((1 - product.price / product.original_price) * 100)
      : 0;

  const gallery =
    product.images?.length > 0
      ? product.images.map((item) => item.image_url || item).filter(Boolean)
      : [product.image || product.image_url].filter(Boolean);
  const currentImage = gallery[activeImage];
  const averageRating = reviews.length ? reviews.reduce((sum, review) => sum + Number(review.rating), 0) / reviews.length : Number(product.rating || 0);
  const buyNow = async () => {
    if (outOfStock) return;
    const added = await addToCart(product, quantity);
    if (!added) return;
    navigate('/cart');
  };

  const submitReview = async (event) => {
    event.preventDefault();
    setReviewError('');
    if (!reviewOrderId) {
      setReviewError('Chọn đơn hàng đã hoàn tất để gửi đánh giá.');
      return;
    }
    setReviewSubmitting(true);
    try {
      await axios.post('/api/reviews', {
        product_id: product.id,
        order_id: Number(reviewOrderId),
        rating: reviewRating,
        comment: reviewComment.trim() || null
      }, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
      setReviewComment('');
      notify('Đã gửi đánh giá sách.');
      const [{ data: updatedReviews }, { data: updatedOrders }] = await Promise.all([
        axios.get(`/api/reviews/product/${product.id}`),
        axios.get(`/api/reviews/eligible-orders/${product.id}`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })
      ]);
      setReviews(Array.isArray(updatedReviews) ? updatedReviews : []);
      const nextOrders = Array.isArray(updatedOrders) ? updatedOrders : [];
      setEligibleOrders(nextOrders);
      setReviewOrderId(nextOrders[0]?.id ? String(nextOrders[0].id) : '');
    } catch (error) {
      setReviewError(error.response?.data?.message || 'Không gửi được đánh giá. Vui lòng thử lại.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <>
      <div className="page-banner">
        <div className="container">
          <div className="breadcrumb">
            <Link to="/">Trang chủ</Link>
            <span>/</span>
            <Link to="/shop">Cửa hàng</Link>
            <span>/</span>
            <span>{product.category_name || 'Sách'}</span>
          </div>
        </div>
      </div>

      <div className="container detail-layout">
        <div className="detail-gallery">
          {currentImage ? <img
            className="detail-image"
            src={currentImage}
            alt={product.name}
            onError={(e) => e.currentTarget.remove()}
          /> : <div className="detail-image detail-image-empty">Chưa có ảnh bìa</div>}
          {gallery.length > 1 && (
            <div className="detail-thumbs">
              {gallery.map((imgUrl, index) => (
                <button
                  key={`${imgUrl}-${index}`}
                  type="button"
                  className={`detail-thumb ${activeImage === index ? 'active' : ''}`}
                  onClick={() => setActiveImage(index)}
                >
                  <img src={imgUrl} alt={`${product.name} ${index + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="detail-info">
          <span className="eyebrow">
            {product.brand || product.category_name || 'Tác phẩm nổi bật'}
          </span>
          <h1>{product.name}</h1>

          <div className="rating">
            <Star size={16} />
            <b>{averageRating ? averageRating.toFixed(1) : 'Chưa có'}</b>
            <span>({reviews.length} đánh giá)</span>
          </div>

          <div className="detail-price-wrap">
            <div className="detail-price">
              {formatPrice(product.price)}
              {product.original_price > product.price && (
                <del>{formatPrice(product.original_price)}</del>
              )}
            </div>
            {discount > 0 && <span className="detail-discount-tag">Tiết kiệm {discount}%</span>}
          </div>

          <div className={`detail-stock ${outOfStock ? 'out' : 'in'}`}>
            {outOfStock ? 'Tạm hết hàng' : `Còn hàng (${stock} cuốn)`}
          </div>
          <div className="detail-sold-count">Đã bán <strong>{Number(product.sold_count || 0)}</strong> cuốn</div>

          <p className="detail-desc">
            {product.description || 'Đang cập nhật nội dung sách.'}
          </p>

          <div className="detail-actions">
            <div className="qty">
              <button
                type="button"
                aria-label="Giảm số lượng"
                onClick={() => setQuantity((v) => Math.max(1, v - 1))}
              >
                <Minus size={16} />
              </button>
              <span>{quantity}</span>
              <button
                type="button"
                aria-label="Tăng số lượng"
                disabled={outOfStock || quantity >= stock}
                onClick={() => setQuantity((v) => Math.min(stock, v + 1))}
              >
                <Plus size={16} />
              </button>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              disabled={outOfStock}
              onClick={() => addToCart(product, quantity)}
            >
              <ShoppingBag size={18} />
              {outOfStock ? 'Hết hàng' : 'Thêm vào giỏ'}
            </button>

            <button type="button" className="btn btn-outline" disabled={outOfStock} onClick={buyNow}>Mua ngay</button>

            <button
              type="button"
              className={`favorite-btn ${liked ? 'active' : ''}`}
              style={{ position: 'relative', top: 0, right: 0 }}
              aria-label="Yêu thích"
              onClick={() => toggleFavorite(product)}
            >
              <Heart fill={liked ? 'currentColor' : 'none'} size={18} />
            </button>
          </div>

          <div className="detail-meta-box">
            <div className="detail-meta-row">
              <Truck size={17} />
              <span>Miễn phí giao hàng toàn quốc cho đơn từ 300.000đ</span>
            </div>
            <div className="detail-meta-row">
              <RotateCcw size={17} />
              <span>Hỗ trợ đổi trả trong 7 ngày nếu sách lỗi in ấn</span>
            </div>
            <div className="detail-meta-row">
              <ShieldCheck size={17} />
              <span>Sách chính hãng 100%, đóng gói chống sốc cẩn thận</span>
            </div>
          </div>
        </div>
      </div>

      <section className="section product-extra-section">
        <div className="container">
          <div className="product-spec-card">
            <h2>Thông tin sách</h2>
            <p>{product.description || 'Thông tin giới thiệu sách đang được cập nhật.'}</p>
            <dl>
              {[["Nhà xuất bản", product.brand], ["Mã sách", product.sku], ["Danh mục", product.category_name], ["Tình trạng", outOfStock ? 'Hết hàng' : 'Còn hàng']].filter(([, value]) => value).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>
          </div>

          {related.length > 0 && <div className="section-head related-head"><div><span className="eyebrow">Có thể bạn sẽ thích</span><h2>Sách cùng danh mục</h2></div><Link className="view-all" to="/shop">Xem thêm</Link></div>}
          {related.length > 0 && <div className="product-grid">{related.map((item, index) => <ProductCard key={item.id} product={item} index={index} />)}</div>}

          <div className="product-reviews">
            <div className="section-head"><div><span className="eyebrow">Ý kiến độc giả</span><h2>Đánh giá sách</h2></div><select aria-label="Lọc đánh giá theo số sao" value={reviewFilter} onChange={(event) => setReviewFilter(Number(event.target.value))}><option value="0">Tất cả số sao</option>{[5,4,3,2,1].map((star) => <option key={star} value={star}>{star} sao</option>)}</select></div>
            {reviews.filter((review) => !reviewFilter || Number(review.rating) === reviewFilter).length ? reviews.filter((review) => !reviewFilter || Number(review.rating) === reviewFilter).map((review) => <article className="review-card" key={review.id}><strong>{review.user_name || 'Độc giả'}</strong><span className="review-stars">{'★'.repeat(Number(review.rating))}{'☆'.repeat(5 - Number(review.rating))}</span><p>{review.comment || 'Độc giả đã gửi đánh giá.'}</p><small>{new Date(review.created_at).toLocaleDateString('vi-VN')}</small></article>) : <p className="empty-inline">Chưa có đánh giá phù hợp.</p>}
            {user?.role === 'customer' ? (
              <form className="review-submit-card" onSubmit={submitReview}>
                <div><span className="eyebrow">CHIA SẺ CẢM NHẬN</span><h3>Viết đánh giá của bạn</h3><p>Chỉ khách đã mua và nhận sách mới có thể đánh giá.</p></div>
                {eligibilityChecked && eligibleOrders.length > 0 ? <>
                  {eligibleOrders.length > 1 && <label className="review-order-select">Đơn hàng đã hoàn tất
                    <select value={reviewOrderId} onChange={(event) => setReviewOrderId(event.target.value)}>
                      {eligibleOrders.map((order) => <option key={order.id} value={order.id}>Đơn #{order.id} · {new Date(order.created_at).toLocaleDateString('vi-VN')}</option>)}
                    </select>
                  </label>}
                  <fieldset className="review-rating-picker"><legend>Chọn số sao *</legend><div>
                    {[1, 2, 3, 4, 5].map((star) => <button key={star} type="button" className={reviewRating >= star ? 'selected' : ''} aria-pressed={reviewRating === star} aria-label={`${star} sao`} onClick={() => setReviewRating(star)}><span>{star}</span><Star size={19} fill={reviewRating >= star ? 'currentColor' : 'none'} /></button>)}
                  </div><small>{reviewRating} / 5 sao</small></fieldset>
                  <label className="review-comment-field">Nhận xét (không bắt buộc)<textarea rows={4} maxLength={5000} value={reviewComment} onChange={(event) => setReviewComment(event.target.value)} placeholder="Chất lượng sách, nội dung hoặc trải nghiệm của bạn..." /></label>
                  {reviewError && <p className="review-submit-error" role="alert">{reviewError}</p>}
                  <button type="submit" className="btn btn-primary" disabled={reviewSubmitting}>{reviewSubmitting ? 'Đang gửi…' : 'Gửi đánh giá'}</button>
                </> : <p className="review-eligibility-note">{eligibilityChecked ? 'Bạn cần có đơn hàng đã giao thành công chứa cuốn sách này để đánh giá.' : 'Đang kiểm tra đơn hàng của bạn…'}</p>}
              </form>
            ) : !user ? <div className="review-login-prompt"><span>Muốn chia sẻ cảm nhận về cuốn sách?</span><Link className="btn btn-outline btn-sm" to="/login">Đăng nhập để đánh giá</Link></div> : null}
          </div>
        </div>
      </section>

      <div className="detail-mobile-actions"><button className="btn btn-outline" disabled={outOfStock} onClick={() => addToCart(product, quantity)}>Thêm vào giỏ</button><button className="btn btn-primary" disabled={outOfStock} onClick={buyNow}>Mua ngay</button></div>
    </>
  );
}
