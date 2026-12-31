const assert = require('node:assert/strict');
const test = require('node:test');
const express = require('express');
const { createCorsMiddleware } = require('./cors');

test('CORS middleware allows configured origins and omits headers for others', async () => {
  const app = express();
  app.use(createCorsMiddleware(['https://stockpilot.example']));
  app.get('/health', (_req, res) => res.status(200).end());

  const server = app.listen(0);
  try {
    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
    const { port } = server.address();

    const allowedResponse = await fetch(`http://127.0.0.1:${port}/health`, {
      headers: { Origin: 'https://stockpilot.example' },
    });
    assert.equal(allowedResponse.headers.get('access-control-allow-origin'), 'https://stockpilot.example');

    const deniedResponse = await fetch(`http://127.0.0.1:${port}/health`, {
      headers: { Origin: 'https://other.example' },
    });
    assert.equal(deniedResponse.headers.get('access-control-allow-origin'), null);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});
