const jwt = require('jsonwebtoken');
const { getJwtSecret } = require('../config/env');

const USER_ROLES = new Set(['admin', 'staff']);

function authError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function authenticateToken(req, _res, next) {
  const authorization = req.headers.authorization;
  const [scheme, token, extra] = authorization?.trim().split(/\s+/) ?? [];

  if (scheme?.toLowerCase() !== 'bearer' || !token || extra) {
    return next(authError(401, 'Authentication required'));
  }

  const secret = getJwtSecret();
  let payload;
  try {
    payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
  } catch {
    return next(authError(401, 'Invalid or expired token'));
  }

  if (
    typeof payload !== 'object'
    || typeof payload.sub !== 'string'
    || !USER_ROLES.has(payload.role)
  ) {
    return next(authError(401, 'Invalid or expired token'));
  }

  req.user = { id: payload.sub, role: payload.role };
  return next();
}

function authorizeRoles(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(authError(401, 'Authentication required'));
    }

    if (!roles.includes(req.user.role)) {
      return next(authError(403, 'Insufficient permissions'));
    }

    return next();
  };
}

module.exports = { authenticateToken, authorizeRoles };
