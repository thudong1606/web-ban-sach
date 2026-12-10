import { useEffect, useState } from 'react';
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart2,
  Boxes,
  Headphones,
  LayoutDashboard,
  LogOut,
  MessageSquareWarning,
  Package,
  ShoppingCart,
  UserCheck
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { adminGet } from '../utils/adminApi';

const hasAny = (perms, keys) => perms.includes('*') || keys.some((k) => perms.includes(k));

const staffTitle = (pathname) => {
  if (pathname.includes('/staff/orders')) return 'Xử lý đơn hàng';
  if (pathname.includes('/staff/products')) return 'Quản lý sản phẩm';
  if (pathname.includes('/staff/inventory')) return 'Quản lý kho';
  if (pathname.includes('/staff/support')) return 'Chăm sóc khách hàng';
  if (pathname.includes('/staff/reviews')) return 'Quản lý đánh giá';
  if (pathname.includes('/staff/performance')) return 'Báo cáo công việc';
  return 'Dashboard nhân viên';
};

export default function StaffLayout() {
  const { user, logout } = useStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [livePerms, setLivePerms] = useState(user?.permissions || []);

  useEffect(() => {
    if (!user || !['staff', 'admin'].includes(user.role)) return;
    adminGet('/api/staff/dashboard')
      .then((res) => {
        if (Array.isArray(res.data?.permissions)) setLivePerms(res.data.permissions);
      })
      .catch(() => {});
  }, [user?.id]);

  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (user.role !== 'staff') return <Navigate to="/" replace />;

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span><UserCheck size={21} /></span>
          <div><strong>Pinkly Staff</strong><small>VẬN HÀNH CỬA HÀNG</small></div>
        </div>
        <div className="admin-sidebar-label">NGHIỆP VỤ ĐƯỢC CẤP QUYỀN</div>
        <nav className="admin-side-nav">
          <NavLink to="/staff" end className={({ isActive }) => `admin-side-link${isActive ? ' active' : ''}`}><LayoutDashboard size={17} /><span>Dashboard nhân viên</span></NavLink>
          {hasAny(livePerms, ['orders.view', 'orders.manage']) && (
            <NavLink to="/staff/orders" className={({ isActive }) => `admin-side-link${isActive ? ' active' : ''}`}><ShoppingCart size={17} /><span>Xử lý đơn hàng</span></NavLink>
          )}
          {hasAny(livePerms, ['products.view', 'products.create', 'products.edit', 'products.images', 'products.price', 'products.manage']) && (
            <NavLink to="/staff/products" className={({ isActive }) => `admin-side-link${isActive ? ' active' : ''}`}><Package size={17} /><span>Sản phẩm</span></NavLink>
          )}
          {hasAny(livePerms, ['inventory.view', 'inventory.alerts', 'inventory.manage']) && (
            <NavLink to="/staff/inventory" className={({ isActive }) => `admin-side-link${isActive ? ' active' : ''}`}><Boxes size={17} /><span>Quản lý kho</span></NavLink>
          )}
          {hasAny(livePerms, ['support.manage']) && (
            <NavLink to="/staff/support" className={({ isActive }) => `admin-side-link${isActive ? ' active' : ''}`}><Headphones size={17} /><span>Chăm sóc khách hàng</span></NavLink>
          )}
          {hasAny(livePerms, ['reviews.view', 'reviews.reply', 'reviews.moderate']) && (
            <NavLink to="/staff/reviews" className={({ isActive }) => `admin-side-link${isActive ? ' active' : ''}`}><MessageSquareWarning size={17} /><span>Đánh giá sản phẩm</span></NavLink>
          )}
          <div className="admin-sidebar-label">CÁ NHÂN</div>
          <NavLink to="/staff/performance" className={({ isActive }) => `admin-side-link${isActive ? ' active' : ''}`}><BarChart2 size={17} /><span>Báo cáo công việc</span></NavLink>
        </nav>
        <div className="admin-sidebar-bottom">
          <div className="admin-sidebar-user">
            <b>{user.name?.[0]?.toUpperCase() || 'S'}</b>
            <span><strong>{user.name}</strong><small>Nhân viên</small></span>
          </div>
          <button type="button" onClick={() => { logout(); navigate('/login', { replace: true }); }}><LogOut size={16} /> Đăng xuất</button>
        </div>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar">
          <strong>{staffTitle(location.pathname)}</strong>
          <span>Pinkly Book Store · Staff</span>
        </header>
        <div className="admin-main-content"><Outlet context={{ permissions: livePerms }} /></div>
      </main>
    </div>
  );
}
