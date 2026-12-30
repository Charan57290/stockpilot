const assert = require('node:assert/strict');
const test = require('node:test');
const jwt = require('jsonwebtoken');
const { once } = require('node:events');
const { app } = require('../server');

const SECRET = 'inventory-route-tests-use-a-secret-over-32-bytes';

function tokenFor(role) {
  return jwt.sign({ role }, SECRET, { subject: `${role}-user`, expiresIn: '1h' });
}

test('inventory routes enforce roles and reject invalid requests before database access', async (t) => {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = SECRET;
  const server = app.listen(0);
  await once(server, 'listening');
  t.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  });

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const staffHeaders = {
    authorization: `Bearer ${tokenFor('staff')}`,
    'content-type': 'application/json',
  };

  const anonymousRead = await fetch(`${baseUrl}/api/products`);
  assert.equal(anonymousRead.status, 401);

  const staffCatalogWrite = await fetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: staffHeaders,
    body: JSON.stringify({
      sku: 'ITEM-1',
      name: 'Item',
      category: '64b000000000000000000001',
      price: 5,
    }),
  });
  assert.equal(staffCatalogWrite.status, 403);

  const invalidStockMovement = await fetch(`${baseUrl}/api/transactions/stock-in`, {
    method: 'POST',
    headers: staffHeaders,
    body: JSON.stringify({ productId: 'not-an-id', quantity: 0 }),
  });
  assert.equal(invalidStockMovement.status, 400);

  const directQuantityChange = await fetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${tokenFor('admin')}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sku: 'ITEM-1',
      name: 'Item',
      category: '64b000000000000000000001',
      price: 5,
      quantity: 20,
    }),
  });
  assert.equal(directQuantityChange.status, 400);

  const repeatedSearch = await fetch(`${baseUrl}/api/products?search=one&search=two`, {
    headers: { authorization: `Bearer ${tokenFor('staff')}` },
  });
  assert.equal(repeatedSearch.status, 400);
});
