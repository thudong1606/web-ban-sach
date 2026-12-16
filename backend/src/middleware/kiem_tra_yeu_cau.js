const { HTTP_STATUS, error } = require('./http');

const methodsWithBody = new Set(['POST', 'PUT', 'PATCH']);

function validateRequestBody(req, res, next) {
  if (!methodsWithBody.has(req.method)) return next();

  if (req.body === undefined || req.body === null) {
    req.body = {};
    return next();
  }

  if (typeof req.body !== 'object' || Array.isArray(req.body)) {
    return error(res, HTTP_STATUS.BAD_REQUEST, 'Phần thân request phải là một đối tượng JSON.', 'INVALID_REQUEST_BODY');
  }

  return next();
}

module.exports = { validateRequestBody };
