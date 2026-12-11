const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const db = require('../config/ket_noi_co_so_du_lieu');
const User = require('../models/User');
const { logActivity } = require('../utils/activityLogger');

const AVAILABLE_PERMISSIONS = [
  { key: 'orders.view', label: 'Đơn hàng: Xem & xử lý đơn được phân công' },
  { key: 'orders.manage', label: 'Đơn hàng: Quản lý toàn bộ đơn hàng' },
  { key: 'orders.shipping', label: 'Đơn hàng: Cập nhật trạng thái giao hàng' },
  { key: 'orders.refund_approve', label: 'Đơn hàng: Phê duyệt hoàn tiền (đặc biệt)' },
  { key: 'products.view', label: 'Sản phẩm: Xem danh sách & chi tiết' },
  { key: 'products.create', label: 'Sản phẩm: Thêm sản phẩm mới' },
  { key: 'products.edit', label: 'Sản phẩm: Sửa thông tin sản phẩm' },
  { key: 'products.images', label: 'Sản phẩm: Cập nhật hình ảnh' },
  { key: 'products.price', label: 'Sản phẩm: Cập nhật giá bán / KM' },
  { key: 'products.manage', label: 'Sản phẩm: Toàn quyền (trừ xóa)' },
  { key: 'inventory.view', label: 'Kho: Xem tồn kho & lịch sử nhập xuất' },
  { key: 'inventory.alerts', label: 'Kho: Xem cảnh báo sắp hết hàng' },
  { key: 'inventory.manage', label: 'Kho: Lập phiếu nhập/xuất & kiểm kê' },
  { key: 'support.manage', label: 'CSKH: Tra cứu đơn, hỗ trợ & phản hồi' },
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
    const [[permissions], [loginLogs], [activityLogs], [orderStats]] = await Promise.all([
      User.permissions(id),
      db.execute('SELECT * FROM login_logs WHERE user_id=? ORDER BY created_at DESC LIMIT 20', [id]),
      db.execute('SELECT * FROM activity_logs WHERE user_id=? ORDER BY created_at DESC LIMIT 30', [id]),
      db.execute("SELECT COUNT(*) total_orders, COALESCE(SUM(CASE WHEN status<>'cancelled' THEN total ELSE 0 END),0) total_spent FROM orders WHERE user_id=?", [id])
    ]);
    res.json({
      ...users[0],
      permissions: permissions.map((p) => p.permission_key),
      loginLogs,
      activityLogs,
      orderStats: orderStats[0]
    });
  } catch (error) { next(error); }
}

async function createAccount(req, res, next) {
  try {
    const { name, email, password, phone, address, role = 'staff', staff_title = null, permissions = [] } = req.body;
    if (!name?.trim() || !email?.trim() || !password || password.length < 8) {
      return res.status(400).json({ message: 'Tên, email và mật khẩu tối thiểu 8 ký tự là bắt buộc.' });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const [exists] = await User.emailExists(normalizedEmail);
    if (exists.length) return res.status(409).json({ message: 'Email đã được sử dụng.' });

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      phone,
      address,
      role: ['admin', 'staff', 'customer'].includes(role) ? role : 'staff',
      staffTitle: staff_title || null
    });
    if (Array.isArray(permissions) && permissions.length) {
      for (const perm of permissions) {
        await db.execute('INSERT IGNORE INTO user_permissions (user_id, permission_key) VALUES (?, ?)', [result.insertId, perm]);
      }
    }
    await logActivity(req.user.id, 'CREATE_ACCOUNT', 'user', result.insertId, `${normalizedEmail} (${role})`);
    res.status(201).json({ id: result.insertId, message: 'Tạo tài khoản thành công.' });
  } catch (error) { next(error); }
}

async function updateAccount(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { name, phone, address, role, is_active, account_status, work_status, staff_title } = req.body;
    const status = ['active', 'locked', 'suspended'].includes(account_status)
      ? account_status
      : (is_active === false ? 'locked' : 'active');
    const activeBool = status === 'active';

    await db.execute(
      `UPDATE users SET name=?, phone=?, address=?, role=COALESCE(?, role), is_active=?, account_status=?,
       work_status=COALESCE(?, work_status), staff_title=? WHERE id=?`,
      [
        name,
        phone || null,
        address || null,
        ['admin', 'staff', 'customer'].includes(role) ? role : null,
        activeBool,
        status,
        ['working', 'on_leave', 'inactive'].includes(work_status) ? work_status : null,
        staff_title ?? null,
        id
      ]
    );
    await logActivity(req.user.id, 'UPDATE_ACCOUNT', 'user', id, `Cập nhật thông tin / trạng thái: ${status}`);
    res.json({ message: 'Cập nhật tài khoản thành công.' });
  } catch (error) { next(error); }
}

async function updateAccountStatus(req, res, next) {
  try {
    const id = Number(req.params.id);
    const status = ['active', 'locked', 'suspended'].includes(req.body.status) ? req.body.status : 'locked';
    const isActive = status === 'active';
    await db.execute('UPDATE users SET account_status=?, is_active=? WHERE id=?', [status, isActive, id]);
    await logActivity(req.user.id, isActive ? 'UNLOCK_ACCOUNT' : 'LOCK_ACCOUNT', 'user', id, `Trạng thái: ${status}`);
    res.json({ message: isActive ? 'Đã mở khóa tài khoản.' : 'Đã khóa tài khoản.' });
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
    await db.execute('UPDATE users SET password_hash=?, must_change_password=TRUE WHERE id=?', [passwordHash, id]);
    await logActivity(req.user.id, 'RESET_PASSWORD', 'user', id, `Đặt lại mật khẩu an toàn cho ${users[0].email}`);
    res.json({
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
    const id = Number(req.params.id);
    const permissions = Array.isArray(req.body.permissions) ? req.body.permissions : [];
    const validKeys = new Set(AVAILABLE_PERMISSIONS.map((p) => p.key));
    const cleanPerms = [...new Set(permissions.filter((k) => validKeys.has(k)))];

    await db.execute('DELETE FROM user_permissions WHERE user_id=?', [id]);
    for (const key of cleanPerms) {
      await db.execute('INSERT INTO user_permissions (user_id, permission_key) VALUES (?, ?)', [id, key]);
    }
    await logActivity(req.user.id, 'UPDATE_STAFF_PERMISSIONS', 'user', id, `Quyền: ${cleanPerms.join(', ') || 'Không có'}`);
    res.json({ message: 'Đã cập nhật phân quyền nhân viên.', permissions: cleanPerms });
  } catch (error) { next(error); }
}

async function updateWorkStatus(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { work_status, staff_title } = req.body;
    if (!['working', 'on_leave', 'inactive'].includes(work_status)) {
      return res.status(400).json({ message: 'Trạng thái làm việc không hợp lệ.' });
    }
    await db.execute('UPDATE users SET work_status=?, staff_title=COALESCE(?, staff_title) WHERE id=?', [work_status, staff_title || null, id]);
    await logActivity(req.user.id, 'UPDATE_WORK_STATUS', 'user', id, `Trạng thái làm việc: ${work_status}`);
    res.json({ message: 'Đã cập nhật trạng thái làm việc.' });
  } catch (error) { next(error); }
}

async function staffActivity(req, res, next) {
  try {
    const id = Number(req.params.id);
    const [[activities], [handledOrders]] = await Promise.all([
      db.execute('SELECT * FROM activity_logs WHERE user_id=? ORDER BY created_at DESC LIMIT 40', [id]),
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
    res.json({ activities, handledOrders });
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
  staffActivity
};
