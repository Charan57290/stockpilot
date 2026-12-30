const assert = require('node:assert/strict');
const test = require('node:test');
const { buildTransactionFilter } = require('./transactionController');

test('transaction filters validate movement type, product ID, and ISO dates', () => {
  const filter = buildTransactionFilter({
    productId: '64b000000000000000000001',
    type: 'out',
    startDate: '2026-01-01',
    endDate: '2026-01-31T23:59:59Z',
  });

  assert.equal(filter.type, 'out');
  assert.equal(filter.product, '64b000000000000000000001');
  assert.equal(filter.transactionDate.$gte.toISOString(), '2026-01-01T00:00:00.000Z');
  assert.equal(filter.transactionDate.$lte.toISOString(), '2026-01-31T23:59:59.000Z');
});

test('transaction filters reject invalid IDs, dates, and reversed date ranges', () => {
  assert.throws(() => buildTransactionFilter({ productId: 'invalid' }), /valid identifier/);
  assert.throws(() => buildTransactionFilter({ startDate: '2026-02-31' }), /valid date/);
  assert.throws(() => buildTransactionFilter({
    startDate: '2026-02-02',
    endDate: '2026-02-01',
  }), /earlier than or equal/);
});
