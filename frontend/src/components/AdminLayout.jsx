import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bot,
  Boxes,
  FileText,
  FolderTree,
  LayoutDashboard,
  LogOut,
  MessageSquareWarning,
  Package,
  ShieldCheck,
  ShoppingCart,
  Tag,
  Users
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

const pageTitle = (pathname) => {
  if (pathname.includes('/admin/accounts')) return 'Tài khoản & Nhân viên';
  if (pathname.includes('/admin/products')) return 'Quản lý sản phẩm';
  if (pathname.includes('/admin/catalog')) return 'Danh mục & Thương hiệu';
  if (pathname.includes('/admin/orders')) return 'Quản lý đơn hàng';
  if (pathname.includes('/admin/inventory')) return 'Quản lý kho';
  if (pathname.includes('/admin/promotions')) return 'Quản lý khuyến mãi';
  if (pathname.includes('/admin/reviews')) return 'Quản lý đánh giá';
  if (pathname.includes('/admin/content')) return 'Nội dung website';
  if (pathname.includes('/admin/reports')) return 'Báo cáo & Thống kê';
  if (pathname.includes('/admin/ai-training')) return 'Trợ lý AI';
  return 'Dashboard quản trị';
};

export default function AdminLayout() {
  const { user, logout } = useStore();
  const location = useLocation();
  const navigate = useNavigate();

  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'staff') return <Navigate to="/staff" replace />;
  if (user.role !== 'admin') return <Navigate to="/login" replace />;

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span><ShieldCheck size={21} /></span>
          <div><strong>Pinkly Admin</strong><small>QUẢN TRỊ HỆ THỐNG</small></div>
        </div>
        <div className="admin-sidebar-label">QUẢN TRỊ CHÍNH</div>
        <nav className="admin-side-nav">
          <NavLink to="/admin" end className={({ isActive }) => `admin-side-link${isActive ? ' active' : ''}`}><LayoutDashboard size={17} /><span>Dashboard</span></NavLink>
          {user.role === 'admin' && (
            <NavLink to="/admin/accounts" className={({ isActive }) => `admin-side-link${isActive ? ' active' : ''}`}><Users size={17} /><span>Tài khoản &amp; Nhân viên</span></NavLink>
          )}
          <NavLink to="/admin/products" className={({ isActive }) => `admin-side-link${isActive ? ' active' : ''}`}><Package size={17} /><span>Sản phẩm</span></NavLink>
          <NavLink to="/admin/catalog" className={({ isActive }) => `admin-side-link${isActive ? ' active' : ''}`}><FolderTree size={17} /><span>Danh mục &amp; Thương hiệu</span></NavLink>
          <NavLink to="/admin/orders" className={({ isActive }) => `admin-side-link${isActive ? ' active' : ''}`}><ShoppingCart size={17} /><span>Đơn hàng</span></NavLink>
          <NavLink to="/admin/inventory" className={({ isActive }) => `admin-side-link${isActive ? ' active' : ''}`}><Boxes size={17} /><span>Quản lý kho</span></NavLink>
          <NavLink to="/admin/promotions" className={({ isActive }) => `admin-side-link${isActive ? ' active' : ''}`}><Tag size={17} /><span>Khuyến mãi</span></NavLink>
          <NavLink to="/admin/reviews" className={({ isActive }) => `admin-side-link${isActive ? ' active' : ''}`}><MessageSquareWarning size={17} /><span>Đánh giá</span></NavLink>
          <NavLink to="/admin/content" className={({ isActive }) => `admin-side-link${isActive ? ' active' : ''}`}><FileText size={17} /><span>Nội dung website</span></NavLink>
          <NavLink to="/admin/reports" className={({ isActive }) => `admin-side-link${isActive ? ' active' : ''}`}><BarChart3 size={17} /><span>Báo cáo &amp; Thống kê</span></NavLink>
          <div className="admin-sidebar-label">CÔNG CỤ</div>
          <NavLink to="/admin/ai-training" className={({ isActive }) => `admin-side-link${isActive ? ' active' : ''}`}><Bot size={17} /><span>Trợ lý AI</span></NavLink>
        </nav>
        <div className="admin-sidebar-bottom">
          <div className="admin-sidebar-user">
            <b>{user.name?.[0]?.toUpperCase() || 'A'}</b>
            <span><strong>{user.name}</strong><small>{user.role === 'admin' ? 'Quản trị viên' : 'Nhân viên'}</small></span>
          </div>
          <button type="button" onClick={() => { logout(); navigate('/login', { replace: true }); }}><LogOut size={16} /> Đăng xuất</button>
        </div>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar">
          <strong>{pageTitle(location.pathname)}</strong>
          <span>Pinkly Book Store · Admin</span>
        </header>
        <div className="admin-main-content"><Outlet /></div>
      </main>
    </div>
  );
}
