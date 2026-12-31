const cors = require('cors');

function createCorsMiddleware(allowedOrigins) {
  const allowed = new Set(allowedOrigins);
  return cors({
    origin(origin, callback) {
      callback(null, !origin || allowed.has(origin));
    },
  });
}

module.exports = { createCorsMiddleware };
