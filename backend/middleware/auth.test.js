const assert = require('node:assert/strict');
const test = require('node:test');
const jwt = require('jsonwebtoken');
const { authenticateToken, authorizeRoles } = require('./auth');

const SECRET = 'this-is-a-test-secret-with-at-least-32-characters';

function invoke(middleware, req) {
  let error;
  let nextCalled = false;
  middleware(req, {}, (nextError) => {
    error = nextError;
    nextCalled = true;
  });
  return { error, nextCalled };
}

test('authenticateToken rejects missing and invalid bearer tokens', () => {
  process.env.JWT_SECRET = SECRET;

  const missing = invoke(authenticateToken, { headers: {} });
  assert.equal(missing.error.statusCode, 401);

  const invalid = invoke(authenticateToken, {
    headers: { authorization: 'Bearer malformed' },
  });
  assert.equal(invalid.error.statusCode, 401);
});

test('authenticateToken verifies the token and attaches a minimal user identity', () => {
  process.env.JWT_SECRET = SECRET;
  const token = jwt.sign({ role: 'staff' }, SECRET, {
    subject: 'user-123',
    expiresIn: '1h',
    algorithm: 'HS256',
  });
  const req = { headers: { authorization: `Bearer ${token}` } };
  const result = invoke(authenticateToken, req);

  assert.equal(result.error, undefined);
  assert.equal(result.nextCalled, true);
  assert.deepEqual(req.user, { id: 'user-123', role: 'staff' });
});

test('authorizeRoles allows matching roles and rejects insufficient roles', () => {
  const allowed = invoke(authorizeRoles('admin'), { user: { role: 'admin' } });
  const denied = invoke(authorizeRoles('admin'), { user: { role: 'staff' } });

  assert.equal(allowed.error, undefined);
  assert.equal(denied.error.statusCode, 403);
});
