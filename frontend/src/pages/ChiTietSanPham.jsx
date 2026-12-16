import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useParams } from 'react-router-dom';
import { Heart, ShoppingBag, Minus, Plus, Star, Truck, ShieldCheck, RotateCcw } from 'lucide-react';
import { useStore } from '../context/NguCanhCuaHang';
import { fallbackProducts } from '../data';
import { formatPrice } from '../components/TheSanPham';

const FALLBACK_IMAGE = fallbackProducts[0].image;

export default function ProductDetail() {
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const { addToCart, toggleFavorite, favorites } = useStore();

  useEffect(() => {
    setProduct(null);
    setQuantity(1);
    setActiveImage(0);
    axios
      .get(`/api/products/${slug}`)
      .then((r) => setProduct(r.data))
      .catch(() =>
        setProduct(fallbackProducts.find((p) => p.slug === slug) || fallbackProducts[0])
      );
  }, [slug]);

  if (!product) return <div className="loading">Đang tải chi tiết sản phẩm...</div>;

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
      : [product.image || product.image_url || FALLBACK_IMAGE];
  const currentImage = gallery[activeImage] || FALLBACK_IMAGE;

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
          <img
            className="detail-image"
            src={currentImage}
            alt={product.name}
            onError={(e) => {
              e.currentTarget.src = FALLBACK_IMAGE;
            }}
          />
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
            <b>{Number(product.rating || 4.8).toFixed(1)}</b>
            <span>({product.reviews || 64} đánh giá)</span>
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
            {product.description ||
              'Một cuốn sách giàu cảm hứng, được tuyển chọn để đồng hành cùng hành trình đọc và phát triển bản thân của bạn.'}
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
              <span>Miễn phí giao hàng toàn quốc cho đơn từ 500.000đ</span>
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
    </>
  );
}
