const assert = require('node:assert/strict');
const test = require('node:test');
const { app, startServer } = require('./server');

test('Express app exports for serverless use and serves health without a listener startup', async () => {
  assert.equal(typeof app, 'function');
  assert.equal(typeof startServer, 'function');

  const server = app.listen(0);
  try {
    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });

    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok' });
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});
