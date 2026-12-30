const assert = require('node:assert/strict');
const test = require('node:test');
const User = require('./User');
const { comparePassword, hashPassword } = require('../utils/password');

test('User normalizes email, defaults to staff, and omits password from JSON', () => {
  const user = new User({
    name: '  Stock Pilot  ',
    email: '  ADMIN@EXAMPLE.COM ',
    password: 'not-a-real-password',
  });

  assert.equal(user.name, 'Stock Pilot');
  assert.equal(user.email, 'admin@example.com');
  assert.equal(user.role, 'staff');
  assert.equal(Object.hasOwn(user.toJSON(), 'password'), false);
});

test('password hashes can be verified without exposing the original value', async () => {
  const password = 'correct horse battery staple';
  const hash = await hashPassword(password);

  assert.notEqual(hash, password);
  assert.equal(await comparePassword(password, hash), true);
  assert.equal(await comparePassword('incorrect password', hash), false);
});
