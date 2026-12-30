const assert = require('node:assert/strict');
const test = require('node:test');
const { validateAuthInput } = require('./authRoutes');

function validate(operation, body) {
  const req = { body };
  let error;
  let nextCalled = false;
  validateAuthInput(operation)(req, {}, (nextError) => {
    error = nextError;
    nextCalled = true;
  });
  return { error, nextCalled, body: req.body };
}

test('login validation normalizes email and requires a password', () => {
  const valid = validate('login', {
    email: '  ADMIN@EXAMPLE.COM ',
    password: 'password',
    ignored: true,
  });
  assert.equal(valid.error, undefined);
  assert.deepEqual(valid.body, {
    email: 'admin@example.com',
    password: 'password',
  });

  assert.equal(validate('login', { email: 'invalid', password: 'password' }).error.statusCode, 400);
  assert.equal(validate('login', { email: 'user@example.com' }).error.statusCode, 400);
});

test('registration validation constrains fields and rejects overlong bcrypt inputs', () => {
  const valid = validate('register', {
    name: '  Stock Admin ',
    email: ' ADMIN@EXAMPLE.COM ',
    password: 'correct horse battery staple',
  });
  assert.equal(valid.error, undefined);
  assert.deepEqual(valid.body, {
    name: 'Stock Admin',
    email: 'admin@example.com',
    password: 'correct horse battery staple',
  });

  assert.equal(
    validate('register', {
      name: 'Admin',
      email: 'admin@example.com',
      password: 'é'.repeat(37),
    }).error.statusCode,
    400,
  );
  assert.equal(
    validate('register', {
      name: 'Admin',
      email: 'admin@example.com',
      password: 'valid-password',
      role: 'owner',
    }).error.statusCode,
    400,
  );
});
