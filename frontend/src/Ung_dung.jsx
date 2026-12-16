import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import Layout from './components/BoCuc';
import Home from './pages/TrangChu';
import Shop from './pages/CuaHang';
import ProductDetail from './pages/ChiTietSanPham';
import Cart from './pages/GioHang';
import { Login, Register } from './pages/XacThuc';
import Account from './pages/TaiKhoan';
import Favorites from './pages/YeuThich';
import { About, Contact } from './pages/ThongTin';
import AdminProducts from './pages/SanPhamQuanTri';
import AdminDashboard from './pages/BangDieuKhienQuanTri';
import AdminAccounts from './pages/TaiKhoanQuanTri';
import AdminCatalog from './pages/DanhMucQuanTri';
import AdminOrders from './pages/DonHangQuanTri';
import AdminPromotions from './pages/KhuyenMaiQuanTri';
import AdminReviews from './pages/DanhGiaQuanTri';
import AdminReports from './pages/BaoCaoQuanTri';
import AdminLayout from './components/BoCucQuanTri';
import StaffLayout from './components/BoCucNhanVien';
import StaffDashboard from './pages/BangDieuKhienNhanVien';
import StaffOrders from './pages/DonHangNhanVien';
import StaffProducts from './pages/SanPhamNhanVien';
import StaffReviews from './pages/DanhGiaNhanVien';
import { useStore } from './context/NguCanhCuaHang';

function StorefrontLayout() {
  const { user } = useStore();
  if (user?.role === 'admin') return <Navigate to="/admin" replace />;
  if (user?.role === 'staff') return <Navigate to="/staff" replace />;
  return <Layout><Outlet /></Layout>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminDashboard />} />
        <Route path="accounts" element={<AdminAccounts />} />
        <Route path="products" element={<AdminProducts />} />
        <Route path="catalog" element={<AdminCatalog />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="promotions" element={<AdminPromotions />} />
        <Route path="reviews" element={<AdminReviews />} />
        <Route path="reports" element={<AdminReports />} />
      </Route>
      <Route path="/staff" element={<StaffLayout />}>
        <Route index element={<StaffDashboard />} />
        <Route path="orders" element={<StaffOrders />} />
        <Route path="products" element={<StaffProducts />} />
        <Route path="reviews" element={<StaffReviews />} />
      </Route>
      <Route element={<StorefrontLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/product/:slug" element={<ProductDetail />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/favorites" element={<Favorites />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/account" element={<Account />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
