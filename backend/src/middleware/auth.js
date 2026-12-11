const jwt = require('jsonwebtoken');
const jwtSecret = require('../config/jwtSecret');
const { HTTP_STATUS, error } = require('./http');

function auth(...allowedRoles) {
  return (req, res, next) => {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) return error(res, HTTP_STATUS.UNAUTHORIZED, 'Vui lòng đăng nhập.', 'UNAUTHENTICATED');
    try {
      const payload = jwt.verify(header.slice(7), jwtSecret);
      if (payload.is_active === false) return error(res, HTTP_STATUS.FORBIDDEN, 'Tài khoản đã bị khóa.', 'ACCOUNT_LOCKED');
      if (allowedRoles.length && !allowedRoles.includes(payload.role)) {
        return error(res, HTTP_STATUS.FORBIDDEN, 'Bạn không có quyền truy cập chức năng này.', 'FORBIDDEN_ROLE', { requiredRoles: allowedRoles, currentRole: payload.role });
      }
      req.user = payload;
      next();
    } catch {
      return error(res, HTTP_STATUS.UNAUTHORIZED, 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.', 'INVALID_OR_EXPIRED_TOKEN');
    }
  };
}

module.exports = auth;
