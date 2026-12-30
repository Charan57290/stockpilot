const assert = require('node:assert/strict');
const test = require('node:test');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const StockTransaction = require('../models/StockTransaction');
const { deleteProduct } = require('./productController');

test('product deletion checks stock history and deletes inside a MongoDB session', async () => {
  const previousStartSession = mongoose.startSession;
  const previousFindById = Product.findById;
  const previousDeleteOne = Product.deleteOne;
  const previousTransactionExists = StockTransaction.exists;
  const session = {
    ended: false,
    async withTransaction(callback) { await callback(); },
    async endSession() { this.ended = true; },
  };
  let deleteOptions;
  mongoose.startSession = async () => session;
  Product.findById = () => ({ session: async () => ({ _id: 'product-id', quantity: 0 }) });
  Product.deleteOne = async (_filter, options) => { deleteOptions = options; };
  StockTransaction.exists = () => ({ session: async () => null });

  try {
    const response = {
      statusCode: undefined,
      status(code) { this.statusCode = code; return this; },
      end() { return this; },
    };
    await deleteProduct({ params: { id: 'product-id' } }, response);

    assert.equal(deleteOptions.session, session);
    assert.equal(response.statusCode, 204);
    assert.equal(session.ended, true);
  } finally {
    mongoose.startSession = previousStartSession;
    Product.findById = previousFindById;
    Product.deleteOne = previousDeleteOne;
    StockTransaction.exists = previousTransactionExists;
  }
});
