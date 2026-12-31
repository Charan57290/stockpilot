const assert = require('node:assert/strict');
const test = require('node:test');
const { getCorsOrigins, loadConfig } = require('./env');

test('loadConfig validates required settings and parses configured values', () => {
  const config = loadConfig({
    MONGODB_URI: 'mongodb://localhost:27017/stockpilot',
    JWT_SECRET: 'a'.repeat(32),
    PORT: '8080',
    LOW_STOCK_THRESHOLD: '5',
  });

  assert.deepEqual(config, {
    mongoUri: 'mongodb://localhost:27017/stockpilot',
    jwtSecret: 'a'.repeat(32),
    port: 8080,
    corsOrigins: [],
    lowStockThreshold: 5,
  });
});

test('loadConfig parses a comma-separated CORS origin allowlist', () => {
  assert.deepEqual(
    getCorsOrigins({ CORS_ORIGIN: 'https://stockpilot.example, http://localhost:5173' }),
    ['https://stockpilot.example', 'http://localhost:5173'],
  );
});

test('loadConfig rejects malformed CORS origins', () => {
  assert.throws(
    () => getCorsOrigins({ CORS_ORIGIN: 'https://stockpilot.example/path' }),
    /CORS_ORIGIN must contain valid HTTP or HTTPS origins/,
  );
  assert.throws(
    () => getCorsOrigins({ CORS_ORIGIN: '*' }),
    /CORS_ORIGIN must contain valid HTTP or HTTPS origins/,
  );
});

test('loadConfig rejects a missing MongoDB URI', () => {
  assert.throws(
    () => loadConfig({ JWT_SECRET: 'a'.repeat(32) }),
    /MONGODB_URI is required/,
  );
});

test('loadConfig rejects weak secrets and invalid ports', () => {
  assert.throws(
    () => loadConfig({
      MONGODB_URI: 'mongodb://localhost/stockpilot',
      JWT_SECRET: 'short',
    }),
    /JWT_SECRET must be at least 32 characters long/,
  );
  assert.throws(
    () => loadConfig({
      MONGODB_URI: 'mongodb://localhost/stockpilot',
      JWT_SECRET: 'a'.repeat(32),
      PORT: '70000',
    }),
    /PORT must be an integer between 1 and 65535/,
  );
  assert.throws(
    () => loadConfig({
      MONGODB_URI: 'mongodb://localhost/stockpilot',
      JWT_SECRET: 'a'.repeat(32),
      LOW_STOCK_THRESHOLD: '-1',
    }),
    /LOW_STOCK_THRESHOLD must be a non-negative integer/,
  );
});
