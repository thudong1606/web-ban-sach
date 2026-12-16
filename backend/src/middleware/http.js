const HTTP_STATUS = Object.freeze({
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  LOCKED: 423,
  NOT_FOUND: 404,
  METHOD_NOT_ALLOWED: 405,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503
});

class HttpError extends Error {
  constructor(status, message, code = null, details = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function success(res, data = null, message = 'Thành công.', status = HTTP_STATUS.OK) {
  return res.status(status).json({
    success: true,
    statusCode: status,
    message,
    data
  });
}

function error(res, status, message, code = null, details = null) {
  return res.status(status).json({
    success: false,
    statusCode: status,
    message,
    ...(code ? { code } : {}),
    ...(details ? { details } : {})
  });
}

module.exports = { HTTP_STATUS, HttpError, success, error };
