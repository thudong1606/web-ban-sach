import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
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
import AdminSecurity from './pages/BaoMatQuanTri';
import AdminLayout from './components/BoCucQuanTri';
import StaffLayout from './components/BoCucNhanVien';
import StaffDashboard from './pages/BangDieuKhienNhanVien';
import StaffOrders from './pages/DonHangNhanVien';
import StaffProducts from './pages/SanPhamNhanVien';
import StaffReviews from './pages/DanhGiaNhanVien';
import TraCuuDonHang from './pages/TraCuuDonHang';
import { QuenMatKhau, DatLaiMatKhau } from './pages/QuenMatKhau';
import KetQuaThanhToan from './pages/KetQuaThanhToan';
import { useStore } from './context/NguCanhCuaHang';

function StorefrontLayout() {
  const { user } = useStore();
  const location = useLocation();
  if (user?.role === 'admin') return <Navigate to="/admin" replace />;
  if (user?.role === 'staff') return <Navigate to="/staff" replace />;
  return <Layout><Outlet />{location.pathname === '/login' && <Login />}</Layout>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminDashboard />} />
        <Route path="security" element={<AdminSecurity />} />
        <Route path="accounts" element={<AdminAccounts />} />
        <Route path="products" element={<AdminProducts />} />
        <Route path="catalog" element={<AdminCatalog />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="promotions" element={<AdminPromotions />} />
        <Route path="reviews" element={<AdminReviews />} />
        <Route path="reports" element={<AdminReports />} />
      </Route>
      <Route path="/quan-tri" element={<AdminLayout />}>
        <Route index element={<AdminDashboard />} />
        <Route path="bao-cao" element={<AdminReports />} />
        <Route path="tai-khoan" element={<AdminAccounts />} />
        <Route path="khuyen-mai" element={<AdminPromotions />} />
        <Route path="sach" element={<AdminProducts />} />
        <Route path="danh-muc" element={<AdminCatalog />} />
        <Route path="don-hang" element={<AdminOrders />} />
        <Route path="danh-gia" element={<AdminReviews />} />
        <Route path="bao-mat" element={<AdminSecurity />} />
      </Route>
      <Route path="/staff" element={<StaffLayout />}>
        <Route index element={<StaffDashboard />} />
        <Route path="orders" element={<StaffOrders />} />
        <Route path="products" element={<StaffProducts />} />
        <Route path="reviews" element={<StaffReviews />} />
      </Route>
      <Route path="/ban-hang" element={<StaffLayout />}>
        <Route index element={<StaffDashboard />} />
        <Route path="don-hang" element={<StaffOrders />} />
        <Route path="sach" element={<StaffProducts />} />
        <Route path="danh-gia" element={<StaffReviews />} />
      </Route>
      <Route element={<StorefrontLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/sach" element={<Shop />} />
        <Route path="/product/:slug" element={<ProductDetail />} />
        <Route path="/sach/:slug" element={<ProductDetail />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/gio-hang" element={<Cart />} />
        <Route path="/favorites" element={<Favorites />} />
        <Route path="/yeu-thich" element={<Favorites />} />
        <Route path="/login" element={<Home />} />
        <Route path="/register" element={<Register />} />
        <Route path="/quen-mat-khau" element={<QuenMatKhau />} />
        <Route path="/dat-lai-mat-khau" element={<DatLaiMatKhau />} />
        <Route path="/account" element={<Account />} />
        <Route path="/tai-khoan" element={<Account />} />
        <Route path="/tai-khoan/dia-chi" element={<Account />} />
        <Route path="/don-hang" element={<Account />} />
        <Route path="/tra-cuu" element={<TraCuuDonHang />} />
        <Route path="/thanh-toan/ket-qua" element={<KetQuaThanhToan />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
