const User = require('../models/NguoiDung');
const { HTTP_STATUS, error } = require('./http');

async function loadPermissions(req, res, next) {
  try {
    if (req.user?.role === 'admin') {
      req.userPermissions = new Set(['*']);
      return next();
    }
    const [rows] = await User.permissions(req.user.id);
    req.userPermissions = new Set(rows.map((r) => r.permission_key));
    return next();
  } catch (err) {
    return next(err);
  }
}

function hasAnyPermission(permSet, keys) {
  if (!permSet) return false;
  if (permSet.has('*')) return true;
  return keys.some((k) => permSet.has(k));
}

function requirePermission(...keys) {
  return async (req, res, next) => {
    try {
      if (!req.user) return error(res, HTTP_STATUS.UNAUTHORIZED, 'Vui lòng đăng nhập.', 'UNAUTHENTICATED');
      if (req.user.role === 'admin') {
        req.userPermissions = new Set(['*']);
        return next();
      }
      if (req.user.role !== 'staff') {
        return error(res, HTTP_STATUS.FORBIDDEN, 'Bạn không có quyền truy cập chức năng này.', 'FORBIDDEN_ROLE');
      }
      if (!req.userPermissions) {
        const [rows] = await User.permissions(req.user.id);
        req.userPermissions = new Set(rows.map((r) => r.permission_key));
      }
      if (keys.length && !hasAnyPermission(req.userPermissions, keys)) {
        return error(res, HTTP_STATUS.FORBIDDEN, 'Bạn chưa được Admin cấp quyền cho chức năng này.', 'FORBIDDEN_PERMISSION', {
          requiredPermissions: keys
        });
      }
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

module.exports = { loadPermissions, hasAnyPermission, requirePermission };
