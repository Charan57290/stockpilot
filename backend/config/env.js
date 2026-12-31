const path = require('node:path');

require('dotenv').config({
  path: path.resolve(__dirname, '../../.env'),
});

function getCorsOrigins(env = process.env) {
  const configuredOrigins = env.CORS_ORIGIN
    ?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean) ?? [];
  return configuredOrigins.map((origin) => {
    let parsedOrigin;
    try {
      parsedOrigin = new URL(origin);
    } catch {
      throw new Error('CORS_ORIGIN must contain valid HTTP or HTTPS origins');
    }

    if (
      !['http:', 'https:'].includes(parsedOrigin.protocol)
      || parsedOrigin.origin !== origin
    ) {
      throw new Error('CORS_ORIGIN must contain valid HTTP or HTTPS origins');
    }

    return parsedOrigin.origin;
  });
}

function getJwtSecret(env = process.env) {
  const jwtSecret = env.JWT_SECRET?.trim();
  if (!jwtSecret || jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long');
  }

  return jwtSecret;
}

function getDefaultLowStockThreshold(env = process.env) {
  const threshold = env.LOW_STOCK_THRESHOLD === undefined
    ? 10
    : Number(env.LOW_STOCK_THRESHOLD);
  if (!Number.isInteger(threshold) || threshold < 0) {
    throw new Error('LOW_STOCK_THRESHOLD must be a non-negative integer');
  }
  return threshold;
}

function loadConfig(env = process.env) {
  const mongoUri = env.MONGODB_URI?.trim();
  if (!mongoUri) {
    throw new Error('MONGODB_URI is required');
  }

  const port = env.PORT === undefined ? 5000 : Number(env.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }

  return {
    mongoUri,
    jwtSecret: getJwtSecret(env),
    port,
    corsOrigins: getCorsOrigins(env),
    lowStockThreshold: getDefaultLowStockThreshold(env),
  };
}

module.exports = {
  getCorsOrigins,
  getDefaultLowStockThreshold,
  getJwtSecret,
  loadConfig,
};
