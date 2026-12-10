import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Shop from './pages/Shop';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import { Login, Register } from './pages/Auth';
import Account from './pages/Account';
import Favorites from './pages/Favorites';
import { About, Contact } from './pages/Info';
import AdminProducts from './pages/AdminProducts';
import AdminAiTraining from './pages/AdminAiTraining';
import AdminDashboard from './pages/AdminDashboard';
import AdminAccounts from './pages/AdminAccounts';
import AdminCatalog from './pages/AdminCatalog';
import AdminOrders from './pages/AdminOrders';
import AdminInventory from './pages/AdminInventory';
import AdminPromotions from './pages/AdminPromotions';
import AdminReviews from './pages/AdminReviews';
import AdminContent from './pages/AdminContent';
import AdminReports from './pages/AdminReports';
import AdminLayout from './components/AdminLayout';
import StaffLayout from './components/StaffLayout';
import StaffDashboard from './pages/StaffDashboard';
import StaffOrders from './pages/StaffOrders';
import StaffProducts from './pages/StaffProducts';
import StaffInventory from './pages/StaffInventory';
import StaffSupport from './pages/StaffSupport';
import StaffReviews from './pages/StaffReviews';
import StaffPerformance from './pages/StaffPerformance';
import { useStore } from './context/StoreContext';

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
        <Route path="inventory" element={<AdminInventory />} />
        <Route path="promotions" element={<AdminPromotions />} />
        <Route path="reviews" element={<AdminReviews />} />
        <Route path="content" element={<AdminContent />} />
        <Route path="reports" element={<AdminReports />} />
        <Route path="ai-training" element={<AdminAiTraining />} />
      </Route>
      <Route path="/staff" element={<StaffLayout />}>
        <Route index element={<StaffDashboard />} />
        <Route path="orders" element={<StaffOrders />} />
        <Route path="products" element={<StaffProducts />} />
        <Route path="inventory" element={<StaffInventory />} />
        <Route path="support" element={<StaffSupport />} />
        <Route path="reviews" element={<StaffReviews />} />
        <Route path="performance" element={<StaffPerformance />} />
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
