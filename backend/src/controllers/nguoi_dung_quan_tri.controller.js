const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const db = require('../config/ket_noi_co_so_du_lieu');
const User = require('../models/NguoiDung');
const AVAILABLE_PERMISSIONS = [
  { key: 'orders.view', label: 'Đơn hàng: Xem & xử lý đơn được phân công' },
  { key: 'orders.manage', label: 'Đơn hàng: Quản lý toàn bộ đơn hàng' },
  { key: 'orders.shipping', label: 'Đơn hàng: Cập nhật trạng thái giao hàng' },
  { key: 'products.view', label: 'Sản phẩm: Xem danh sách & chi tiết' },
  { key: 'products.create', label: 'Sản phẩm: Thêm sản phẩm mới' },
  { key: 'products.edit', label: 'Sản phẩm: Sửa thông tin sản phẩm' },
  { key: 'products.images', label: 'Sản phẩm: Cập nhật hình ảnh' },
  { key: 'products.price', label: 'Sản phẩm: Cập nhật giá bán / KM' },
  { key: 'products.manage', label: 'Sản phẩm: Toàn quyền (trừ xóa)' },
  { key: 'reviews.view', label: 'Đánh giá: Xem & tiếp nhận báo cáo' },
  { key: 'reviews.reply', label: 'Đánh giá: Phản hồi đánh giá khách hàng' }
];

async function listAccounts(req, res, next) {
  try {
    const q = String(req.query.q || '').trim();
    const role = String(req.query.role || '').trim();
    const status = String(req.query.status || '').trim();
    const where = [];
    const params = [];

    if (q) {
      where.push('(u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like, like);
    }
    if (role && ['admin', 'staff', 'customer'].includes(role)) {
      where.push('u.role = ?');
      params.push(role);
    }
    if (status && ['active', 'locked', 'suspended'].includes(status)) {
      where.push('u.account_status = ?');
      params.push(status);
    }

    const sql = `SELECT u.id, u.name, u.email, u.phone, u.address, u.role, u.is_active,
      u.account_status, u.work_status, u.staff_title, u.must_change_password, u.last_login_at, u.created_at,
      (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS order_count,
      (SELECT COALESCE(SUM(o.total), 0) FROM orders o WHERE o.user_id = u.id AND o.status <> 'cancelled') AS total_spent
      FROM users u
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY u.created_at DESC`;
    const [rows] = await db.execute(sql, params);
    res.json(rows);
  } catch (error) { next(error); }
}

async function accountDetail(req, res, next) {
  try {
    const id = Number(req.params.id);
    const [users] = await User.findById(id);
    if (!users.length) return res.status(404).json({ message: 'Không tìm thấy tài khoản.' });
    const [[permissions], [loginLogs], [orderStats]] = await Promise.all([
      User.permissions(id),
      db.execute('SELECT * FROM login_logs WHERE user_id=? ORDER BY created_at DESC LIMIT 20', [id]),
      db.execute("SELECT COUNT(*) total_orders, COALESCE(SUM(CASE WHEN status<>'cancelled' THEN total ELSE 0 END),0) total_spent FROM orders WHERE user_id=?", [id])
    ]);
    res.json({
      ...users[0],
      permissions: permissions.map((p) => p.permission_key),
      loginLogs,
      orderStats: orderStats[0]
    });
  } catch (error) { next(error); }
}

async function createAccount(req, res, next) {
  try {
    const { name, email, password, phone, address, role = 'staff', staff_title = null, permissions = [] } = req.body;
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 100 || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || typeof password !== 'string' || password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password) || !Array.isArray(permissions) || permissions.length > 100 || permissions.some((item) => typeof item !== 'string')) {
      return res.status(400).json({ success: false, code: 'INVALID_ACCOUNT_BODY', message: 'Thong tin tai khoan hoac danh sach quyen khong hop le.' });
    }
    if ((phone != null && (typeof phone !== 'string' || phone.length > 20)) || (address != null && (typeof address !== 'string' || address.length > 2000)) || (staff_title != null && (typeof staff_title !== 'string' || staff_title.length > 100))) return res.status(400).json({ success: false, code: 'INVALID_ACCOUNT_BODY', message: 'Thong tin lien he hoac chuc danh khong hop le.' });
    const normalizedEmail = email.trim().toLowerCase();
    const [exists] = await User.emailExists(normalizedEmail);
    if (exists.length) return res.status(409).json({ success: false, code: 'EMAIL_ALREADY_EXISTS', message: 'Email da duoc su dung.' });
    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await User.create({ name: name.trim(), email: normalizedEmail, passwordHash, phone: phone || null, address: address || null, role: ['admin', 'staff', 'customer'].includes(role) ? role : 'staff', staffTitle: staff_title || null });
    const validKeys = new Set(AVAILABLE_PERMISSIONS.map((item) => item.key));
    for (const permission of [...new Set(permissions.filter((item) => validKeys.has(item)))]) await db.execute('INSERT IGNORE INTO user_permissions (user_id, permission_key) VALUES (?, ?)', [result.insertId, permission]);
    return res.status(201).json({ success: true, id: result.insertId, message: 'Da tao tai khoan.' });
  } catch (error) { next(error); }
}

async function updateAccount(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { name, phone, address, role, is_active, account_status, work_status, staff_title } = req.body;
    if (!Number.isSafeInteger(id) || id < 1 || typeof name !== 'string' || !name.trim() || name.trim().length > 100 || (phone != null && (typeof phone !== 'string' || phone.length > 20)) || (address != null && (typeof address !== 'string' || address.length > 2000)) || (staff_title != null && (typeof staff_title !== 'string' || staff_title.length > 100)) || (is_active !== undefined && typeof is_active !== 'boolean') || (role !== undefined && !['admin', 'staff', 'customer'].includes(role)) || (account_status !== undefined && !['active', 'locked', 'suspended'].includes(account_status)) || (work_status !== undefined && !['working', 'on_leave', 'inactive'].includes(work_status))) return res.status(400).json({ success: false, code: 'INVALID_ACCOUNT_BODY', message: 'Thong tin cap nhat tai khoan khong hop le.' });
    const status = account_status || (is_active === false ? 'locked' : 'active');
    const [result] = await db.execute('UPDATE users SET name=?, phone=?, address=?, role=COALESCE(?, role), is_active=?, account_status=?, work_status=COALESCE(?, work_status), staff_title=? WHERE id=?', [name.trim(), phone || null, address || null, role || null, status === 'active', status, work_status || null, staff_title || null, id]);
    if (!result.affectedRows) return res.status(404).json({ success: false, code: 'ACCOUNT_NOT_FOUND', message: 'Khong tim thay tai khoan.' });
    return res.json({ success: true, message: 'Da cap nhat tai khoan.' });
  } catch (error) { next(error); }
}

async function updateAccountStatus(req, res, next) {
  try {
    const id = Number(req.params.id);
    const status = ['active', 'locked', 'suspended'].includes(req.body.status) ? req.body.status : 'locked';
    const isActive = status === 'active';
    await db.execute('UPDATE users SET account_status=?, is_active=? WHERE id=?', [status, isActive, id]);    res.json({ message: isActive ? 'Đã mở khóa tài khoản.' : 'Đã khóa tài khoản.' });
  } catch (error) { next(error); }
}

async function resetPassword(req, res, next) {
  try {
    const id = Number(req.params.id);
    const [users] = await User.findById(id);
    if (!users.length) return res.status(404).json({ message: 'Không tìm thấy tài khoản.' });
    // Generate secure temporary password: 12 chars with letters + digits
    const tempPassword = `Pk${crypto.randomBytes(5).toString('hex')}9!`;
    const passwordHash = await bcrypt.hash(tempPassword, 10);
    await db.execute('UPDATE users SET password_hash=?, must_change_password=TRUE WHERE id=?', [passwordHash, id]);    res.json({
      message: 'Đã đặt lại mật khẩu tạm thời an toàn. Người dùng sẽ được yêu cầu đổi mật khẩu khi đăng nhập.',
      temporaryPassword: tempPassword
    });
  } catch (error) { next(error); }
}

async function listStaff(req, res, next) {
  try {
    const [rows] = await db.query(
      `SELECT u.id, u.name, u.email, u.phone, u.address, u.role, u.is_active, u.account_status,
        u.work_status, u.staff_title, u.last_login_at, u.created_at,
        (SELECT COUNT(*) FROM orders o WHERE o.assigned_staff_id = u.id) AS assigned_orders
       FROM users u
       WHERE u.role IN ('staff', 'admin')
       ORDER BY u.role ASC, u.created_at DESC`
    );
    const [perms] = await db.query('SELECT user_id, permission_key FROM user_permissions');
    const permMap = new Map();
    for (const p of perms) {
      if (!permMap.has(p.user_id)) permMap.set(p.user_id, []);
      permMap.get(p.user_id).push(p.permission_key);
    }
    res.json({
      availablePermissions: AVAILABLE_PERMISSIONS,
      staff: rows.map((row) => ({ ...row, permissions: permMap.get(row.id) || [] }))
    });
  } catch (error) { next(error); }
}

async function updateStaffPermissions(req, res, next) {
  try {
    const id = Number(req.params.id), permissions = req.body.permissions;
    if (!Number.isSafeInteger(id) || id < 1 || !Array.isArray(permissions) || permissions.length > 100 || permissions.some((item) => typeof item !== 'string')) return res.status(400).json({ success: false, code: 'INVALID_PERMISSIONS_BODY', message: 'permissions phai la mang toi da 100 ma quyen dang chuoi.' });
    const validKeys = new Set(AVAILABLE_PERMISSIONS.map((item) => item.key));
    const cleanPerms = [...new Set(permissions.filter((key) => validKeys.has(key)))];
    await db.execute('DELETE FROM user_permissions WHERE user_id=?', [id]);
    for (const key of cleanPerms) await db.execute('INSERT INTO user_permissions (user_id, permission_key) VALUES (?, ?)', [id, key]);
    return res.json({ success: true, message: 'Da cap nhat phan quyen nhan vien.', permissions: cleanPerms });
  } catch (error) { next(error); }
}

async function updateWorkStatus(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { work_status, staff_title } = req.body;
    if (!['working', 'on_leave', 'inactive'].includes(work_status)) {
      return res.status(400).json({ message: 'Trạng thái làm việc không hợp lệ.' });
    }
    await db.execute('UPDATE users SET work_status=?, staff_title=COALESCE(?, staff_title) WHERE id=?', [work_status, staff_title || null, id]);    res.json({ message: 'Đã cập nhật trạng thái làm việc.' });
  } catch (error) { next(error); }
}

async function staffOrderHistory(req, res, next) {
  try {
    const id = Number(req.params.id);
    const [handledOrders] = await Promise.all([
      db.execute(
        `SELECT h.id, h.order_id, h.from_status, h.to_status, h.note, h.created_at, o.total, o.shipping_name
         FROM order_status_history h
         JOIN orders o ON o.id = h.order_id
         WHERE h.changed_by = ? OR o.assigned_staff_id = ?
         ORDER BY h.created_at DESC
         LIMIT 40`,
        [id, id]
      )
    ]);
    res.json({ handledOrders });
  } catch (error) { next(error); }
}

module.exports = {
  listAccounts,
  accountDetail,
  createAccount,
  updateAccount,
  updateAccountStatus,
  resetPassword,
  listStaff,
  updateStaffPermissions,
  updateWorkStatus,
  staffOrderHistory
};
