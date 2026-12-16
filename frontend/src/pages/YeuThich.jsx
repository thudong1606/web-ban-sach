import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/NguCanhCuaHang';
import ProductCard from '../components/TheSanPham';

export default function Favorites() {
  const { favorites } = useStore();
  return (
    <>
      <div className="page-banner">
        <div className="container">
          <div className="breadcrumb">
            <Link to="/">Trang chủ</Link>
            <span>/</span>
            <span>Yêu thích</span>
          </div>
          <h1>Sách yêu thích</h1>
        </div>
      </div>

      <div className="container" style={{ paddingBottom: 28 }}>
        {favorites.length ? (
          <div className="product-grid">
            {favorites.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div>
              <Heart size={64} />
              <h1>Chưa có sách yêu thích</h1>
              <p>Lưu những cuốn sách bạn muốn đọc sau.</p>
              <Link className="btn btn-primary" to="/shop">
                Khám phá sách
              </Link>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
