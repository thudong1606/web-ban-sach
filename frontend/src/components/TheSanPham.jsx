import { Heart, Plus, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useStore } from '../context/NguCanhCuaHang';

export const formatPrice = (value) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value || 0);

export default function ProductCard({ product, index = 0 }) {
  const { addToCart, favorites, toggleFavorite } = useStore();
  const liked = favorites.some((item) => item.id === product.id);
  const outOfStock = product.stock !== undefined && Number(product.stock) <= 0;
  const discount =
    product.original_price && product.original_price > product.price
      ? Math.round((1 - product.price / product.original_price) * 100)
      : 0;

  return (
    <motion.article
      className="product-card"
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: Math.min(index * 0.05, 0.3) }}
    >
      <div className="product-image-wrap">
        {outOfStock ? (
          <span className="product-badge sold-out">Hết hàng</span>
        ) : (
          discount > 0 && <span className="product-badge">-{discount}%</span>
        )}

        <button
          type="button"
          className={`favorite-btn ${liked ? 'active' : ''}`}
          onClick={() => toggleFavorite(product)}
          aria-label="Yêu thích"
        >
          <Heart size={18} fill={liked ? 'currentColor' : 'none'} />
        </button>

        <Link to={`/product/${product.slug}`}>
          {(product.image || product.image_url) ? <img
            src={product.image || product.image_url}
            alt={product.name}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.remove();
            }}
          /> : <span className="product-image-empty">Chưa có ảnh</span>}
        </Link>
      </div>

      <div className="product-info">
        <div className="product-category">
          {product.category_name || product.brand || ''}
        </div>
        <div className="product-name">
          <Link to={`/product/${product.slug}`} title={product.name}>
            {product.name}
          </Link>
        </div>
        <div className="rating">
          <Star size={14} />
          <b>{Number(product.rating ?? 5).toFixed(1)}</b>
          <span>({product.review_count ?? product.reviews ?? 0} đánh giá)</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#6b6d7c', marginTop: 2 }}>
          <span>Đã bán {product.sold_count ?? product.da_ban ?? 0}</span>
          <span>{outOfStock ? 'Hết hàng' : `Còn ${product.stock ?? product.ton_kho ?? 0}`}</span>
        </div>
        <div className="price-row">
          <div className="price-block">
            <strong>{formatPrice(product.price)}</strong>
            {product.original_price > product.price && (
              <del>{formatPrice(product.original_price)}</del>
            )}
          </div>
          <button
            type="button"
            className="add-btn"
            disabled={outOfStock}
            onClick={() => addToCart(product)}
            aria-label="Thêm vào giỏ"
            title={outOfStock ? 'Sản phẩm tạm hết hàng' : 'Thêm vào giỏ hàng'}
          >
            <Plus size={20} />
          </button>
        </div>
      </div>
    </motion.article>
  );
}
