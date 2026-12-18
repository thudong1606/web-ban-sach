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
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const { addToCart, toggleFavorite, favorites } = useStore();
  const navigate = useNavigate();

  useEffect(() => {
    setProduct(null);
    setLoading(true);
    setNotFound(false);
    setQuantity(1);
    setActiveImage(0);
    axios
      .get(`/api/products/${slug}`)
      .then((r) => {
        setProduct(r.data);
        axios.get(`/api/reviews/product/${r.data.id}`).then(({ data }) => setReviews(Array.isArray(data) ? data : [])).catch(() => setReviews([]));
        axios.get('/api/products', { params: { category: r.data.category_slug, limit: 5 } }).then(({ data }) => setRelated((data.data || []).filter((item) => item.id !== r.data.id).slice(0, 4))).catch(() => setRelated([]));
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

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
          </div>
        </div>
      </section>

      <div className="detail-mobile-actions"><button className="btn btn-outline" disabled={outOfStock} onClick={() => addToCart(product, quantity)}>Thêm vào giỏ</button><button className="btn btn-primary" disabled={outOfStock} onClick={buyNow}>Mua ngay</button></div>
    </>
  );
}
