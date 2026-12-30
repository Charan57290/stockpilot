const assert = require('node:assert/strict');
const test = require('node:test');
const {
  validateCategoryBody,
  validateMovementBody,
  validateProductBody,
  validateSupplierBody,
} = require('./inventory');

const CATEGORY_ID = '64b000000000000000000001';

test('product validation normalizes SKU and rejects direct quantity changes', () => {
  assert.deepEqual(
    validateProductBody({
      sku: ' item-01 ',
      name: ' Item ',
      category: CATEGORY_ID,
      price: 12,
    }),
    {
      sku: 'ITEM-01',
      name: 'Item',
      category: CATEGORY_ID,
      price: 12,
    },
  );
  assert.throws(
    () => validateProductBody({
      sku: 'ITEM-01',
      name: 'Item',
      category: CATEGORY_ID,
      price: 12,
      quantity: 100,
    }),
    /Unknown field: quantity/,
  );
});

test('category, supplier, and stock movement validators reject invalid values', () => {
  assert.throws(() => validateCategoryBody({ name: 'x' }), /name must be/);
  assert.throws(
    () => validateSupplierBody({ name: 'Supplier', email: 'invalid' }),
    /valid email/,
  );
  assert.throws(
    () => validateMovementBody({ productId: CATEGORY_ID, quantity: 0 }),
    /quantity/,
  );
  assert.throws(
    () => validateMovementBody({ productId: CATEGORY_ID, quantity: 1e308 }),
    /no greater than/,
  );
});
