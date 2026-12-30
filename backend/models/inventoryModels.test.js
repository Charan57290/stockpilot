const assert = require('node:assert/strict');
const test = require('node:test');
const mongoose = require('mongoose');
const Category = require('./Category');
const Product = require('./Product');
const StockTransaction = require('./StockTransaction');
const Supplier = require('./Supplier');

test('category names are normalized for case-insensitive uniqueness', async () => {
  const category = new Category({ name: '  Garden Tools  ' });
  await category.validate();

  assert.equal(category.name, 'Garden Tools');
  assert.equal(category.normalizedName, 'garden tools');
  assert.equal(category.toJSON().normalizedName, undefined);
});

test('products normalize SKU, reference category, and expose their low-stock status', async () => {
  const product = new Product({
    sku: ' tool-1 ',
    name: 'Garden Tool',
    category: new mongoose.Types.ObjectId(),
    price: 9.5,
  });
  await product.validate();

  assert.equal(product.sku, 'TOOL-1');
  assert.equal(product.quantity, 0);
  assert.equal(product.isLowStock, true);
});

test('inventory models reject invalid quantities and malformed supplier emails', async () => {
  const product = new Product({
    sku: 'TOOL-2',
    name: 'Garden Tool',
    category: new mongoose.Types.ObjectId(),
    price: 1,
    quantity: -1,
  });
  const transaction = new StockTransaction({
    product: new mongoose.Types.ObjectId(),
    user: new mongoose.Types.ObjectId(),
    type: 'out',
    quantity: 0,
  });
  const supplier = new Supplier({ name: 'Supplier', email: 'not-an-email' });

  await assert.rejects(product.validate(), /quantity/);
  await assert.rejects(transaction.validate(), /quantity/);
  await assert.rejects(supplier.validate(), /email/);
});
