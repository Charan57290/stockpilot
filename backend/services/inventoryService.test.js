const assert = require('node:assert/strict');
const test = require('node:test');
const { MAX_PRODUCT_QUANTITY } = require('../constants/inventoryLimits');
const { createInventoryService } = require('./inventoryService');

function createFakeInventory(initialQuantity = 5, { productExists = true, failTransaction = false } = {}) {
  let quantity = initialQuantity;
  const createdTransactions = [];
  const session = {
    ended: false,
    async withTransaction(callback) {
      const startingQuantity = quantity;
      const transactionCount = createdTransactions.length;
      try {
        await callback();
      } catch (error) {
        quantity = startingQuantity;
        createdTransactions.length = transactionCount;
        throw error;
      }
    },
    async endSession() {
      this.ended = true;
    },
  };
  const ProductModel = {
    async findOneAndUpdate(filter, update, options) {
      assert.equal(options.session, session);
      assert.equal(options.returnDocument, 'after');
      if (!productExists) return null;
      if (
        filter.quantity?.$gte !== undefined
        && quantity < filter.quantity.$gte
      ) return null;
      if (
        filter.quantity?.$lte !== undefined
        && quantity > filter.quantity.$lte
      ) return null;
      quantity += update.$inc.quantity;
      return {
        _id: filter._id,
        name: 'Widget',
        quantity,
        lowStockThreshold: 3,
      };
    },
    exists() {
      return { session: async () => (productExists ? { _id: 'product-id' } : null) };
    },
  };
  const StockTransactionModel = {
    async create(documents, options) {
      assert.equal(options.session, session);
      if (failTransaction) throw new Error('Transaction write failed');
      createdTransactions.push(documents[0]);
      return [{ ...documents[0], _id: 'transaction-id' }];
    },
  };
  const service = createInventoryService({
    ProductModel,
    StockTransactionModel,
    startSession: async () => session,
  });

  return {
    createdTransactions,
    get quantity() { return quantity; },
    service,
    session,
  };
}

test('stock movements update quantity and record history in the same session', async () => {
  const inventory = createFakeInventory(5);
  const result = await inventory.service.applyStockMovement({
    productId: 'product-id',
    userId: 'user-id',
    type: 'out',
    quantity: 2,
    notes: 'Sale',
  });

  assert.equal(inventory.quantity, 3);
  assert.equal(inventory.createdTransactions.length, 1);
  assert.equal(inventory.createdTransactions[0].type, 'out');
  assert.equal(result.isLowStock, true);
  assert.equal(inventory.session.ended, true);
});

test('stock-out rejects insufficient stock and does not create a transaction', async () => {
  const inventory = createFakeInventory(1);

  await assert.rejects(
    inventory.service.applyStockMovement({
      productId: 'product-id',
      userId: 'user-id',
      type: 'out',
      quantity: 2,
    }),
    (error) => error.statusCode === 409,
  );

  assert.equal(inventory.quantity, 1);
  assert.equal(inventory.createdTransactions.length, 0);
  assert.equal(inventory.session.ended, true);
});

test('stock movements fail for missing products and roll back if history creation fails', async () => {
  const missingProduct = createFakeInventory(0, { productExists: false });
  await assert.rejects(
    missingProduct.service.applyStockMovement({
      productId: 'missing-id',
      userId: 'user-id',
      type: 'in',
      quantity: 1,
    }),
    (error) => error.statusCode === 404,
  );

  const failedHistory = createFakeInventory(5, { failTransaction: true });
  await assert.rejects(
    failedHistory.service.applyStockMovement({
      productId: 'product-id',
      userId: 'user-id',
      type: 'in',
      quantity: 2,
    }),
    /Transaction write failed/,
  );
  assert.equal(failedHistory.quantity, 5);
  assert.equal(failedHistory.createdTransactions.length, 0);
});

test('stock-in increments quantity and invalid movements are rejected', async () => {
  const inventory = createFakeInventory(1);
  const result = await inventory.service.applyStockMovement({
    productId: 'product-id',
    userId: 'user-id',
    type: 'in',
    quantity: 4,
  });

  assert.equal(inventory.quantity, 5);
  assert.equal(result.isLowStock, false);
  await assert.rejects(
    inventory.service.applyStockMovement({
      productId: 'product-id',
      userId: 'user-id',
      type: 'out',
      quantity: 0,
    }),
    (error) => error.statusCode === 400,
  );
});

test('stock-in cannot exceed the supported product quantity', async () => {
  const inventory = createFakeInventory(MAX_PRODUCT_QUANTITY);
  await assert.rejects(
    inventory.service.applyStockMovement({
      productId: 'product-id',
      userId: 'user-id',
      type: 'in',
      quantity: 1,
    }),
    (error) => error.statusCode === 409,
  );
  assert.equal(inventory.quantity, MAX_PRODUCT_QUANTITY);
  assert.equal(inventory.createdTransactions.length, 0);
});
