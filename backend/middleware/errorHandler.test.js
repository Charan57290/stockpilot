const assert = require('node:assert/strict');
const test = require('node:test');
const {
  errorHandler,
  getErrorResponse,
  notFoundHandler,
} = require('./errorHandler');

test('errorHandler normalizes duplicate keys and validation errors', () => {
  assert.deepEqual(
    getErrorResponse({ code: 11000, message: 'raw database detail' }),
    { status: 409, message: 'A record with this value already exists' },
  );
  assert.deepEqual(
    getErrorResponse({ name: 'ValidationError', message: 'Email is required' }),
    { status: 400, message: 'Email is required' },
  );
  assert.deepEqual(
    getErrorResponse({ type: 'entity.parse.failed' }),
    { status: 400, message: 'Invalid JSON request body' },
  );
  assert.deepEqual(
    getErrorResponse({ type: 'entity.too.large', status: 413, message: 'large payload' }),
    { status: 413, message: 'Request body is too large' },
  );
});

test('errorHandler hides internal error details in production', () => {
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';

  try {
    assert.deepEqual(
      getErrorResponse(new Error('database password leaked')),
      { status: 500, message: 'Internal server error' },
    );
  } finally {
    if (previousNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previousNodeEnv;
    }
  }
});

test('notFoundHandler forwards a 404 to the centralized handler', () => {
  let forwardedError;
  notFoundHandler(
    { method: 'GET', originalUrl: '/unknown' },
    {},
    (error) => { forwardedError = error; },
  );

  assert.equal(forwardedError.statusCode, 404);
  assert.match(forwardedError.message, /GET \/unknown/);
});

test('errorHandler delegates when response headers have already been sent', () => {
  let forwardedError;
  const error = new Error('late failure');
  errorHandler(error, {}, { headersSent: true }, (nextError) => {
    forwardedError = nextError;
  });

  assert.equal(forwardedError, error);
});
