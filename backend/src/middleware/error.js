const { HTTP_STATUS, error } = require('./http');

function notFound(req, res) {
  return error(res, HTTP_STATUS.NOT_FOUND, 'API hoặc tài nguyên không tồn tại.', 'NOT_FOUND', {
    method: req.method,
    path: req.originalUrl
  });
}

function methodNotAllowed(req, res) {
  return error(res, HTTP_STATUS.METHOD_NOT_ALLOWED, 'Phương thức HTTP không được hỗ trợ.', 'METHOD_NOT_ALLOWED', {
    method: req.method,
    path: req.originalUrl
  });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = err.status || HTTP_STATUS.INTERNAL_SERVER_ERROR;
  let code = err.code || null;

  if (err.code === 'ER_DUP_ENTRY') {
    status = HTTP_STATUS.CONFLICT;
    code = 'DUPLICATE_RESOURCE';
  }
  if (err.code === 'ECONNREFUSED' || err.code === 'PROTOCOL_CONNECTION_LOST') {
    status = HTTP_STATUS.SERVICE_UNAVAILABLE;
    code = 'DATABASE_UNAVAILABLE';
  }

  if (status >= 500) console.error(err);

  return error(
    res,
    status,
    err.message || 'Đã xảy ra lỗi máy chủ.',
    code || (status === 400 ? 'BAD_REQUEST' : status === 401 ? 'UNAUTHORIZED' : status === 403 ? 'FORBIDDEN' : status === 404 ? 'NOT_FOUND' : 'INTERNAL_ERROR'),
    process.env.NODE_ENV === 'development' && status >= 500 ? { stack: err.stack } : null
  );
}

module.exports = { notFound, methodNotAllowed, errorHandler };
