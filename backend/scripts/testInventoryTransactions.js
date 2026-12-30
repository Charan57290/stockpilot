const assert = require('node:assert/strict');
const { randomBytes, randomUUID } = require('node:crypto');
const mongoose = require('mongoose');
const { connectDatabase } = require('../config/database');
const { loadConfig } = require('../config/env');

const TEST_DATABASE_NAME = 'stockpilot';

function getSafeErrorType(error) {
  const knownConfigurationErrors = {
    'MONGODB_URI is required': 'missing MONGODB_URI',
    'JWT_SECRET must be at least 32 characters long': 'invalid JWT_SECRET configuration',
    'PORT must be an integer between 1 and 65535': 'invalid PORT configuration',
    'LOW_STOCK_THRESHOLD must be a non-negative integer': 'invalid LOW_STOCK_THRESHOLD configuration',
    'Explicit test-record confirmation is required': 'missing confirmation flag',
    'Connected database does not match the test database': 'unexpected database name',
    'Injected transaction history failure': 'injected transaction-history failure',
  };
  if (knownConfigurationErrors[error?.message]) {
    return knownConfigurationErrors[error.message];
  }

  const knownTypes = [
    'MongoNetworkError',
    'MongoServerError',
    'MongoServerSelectionError',
  ];
  if (knownTypes.includes(error?.name)) {
    return error.name;
  }
  if (error?.name === 'AssertionError') {
    return 'assertion failure';
  }
  return 'operation error';
}

async function runIntegrationTest() {
  let stage = 'confirmation';
  let connected = false;
  let Product;
  let User;
  let Category;
  let StockTransaction;
  let createInventoryService;
  let categoryId;
  let userId;
  let productId;
  const transactionIds = [];

  try {
    if (!process.argv.includes('--confirm-test-records')) {
      throw new Error('Explicit test-record confirmation is required');
    }

    stage = 'configuration';
    const config = loadConfig();

    stage = 'model loading';
    mongoose.set('autoCreate', false);
    mongoose.set('autoIndex', false);
    ({ createInventoryService } = require('../services/inventoryService'));
    Product = require('../models/Product');
    User = require('../models/User');
    Category = require('../models/Category');
    StockTransaction = require('../models/StockTransaction');

    stage = 'connection';
    await connectDatabase(config.mongoUri);
    connected = true;
    if (mongoose.connection.name !== TEST_DATABASE_NAME) {
      throw new Error('Connected database does not match the test database');
    }
    console.log(`Connected database: ${TEST_DATABASE_NAME}`);

    const suffix = randomUUID().replaceAll('-', '');
    stage = 'temporary test data creation';
    const category = await Category.create({
      name: `Txn Test ${suffix.slice(0, 16)}`,
      description: 'Temporary inventory transaction integration test data',
    });
    categoryId = category._id;

    const user = await User.create({
      name: 'Transaction Integration Test',
      email: `txn-test-${suffix}@example.invalid`,
      password: randomBytes(32).toString('hex'),
      role: 'staff',
    });
    userId = user._id;

    const product = await Product.create({
      sku: `TXN-TEST-${suffix}`,
      name: 'Temporary transaction integration test product',
      category: categoryId,
      price: 1,
      quantity: 10,
      lowStockThreshold: 0,
    });
    productId = product._id;
    console.log('PASS 1: Created isolated temporary category, user, and product.');

    const inventoryService = createInventoryService();

    stage = 'stock-in operation';
    const stockIn = await inventoryService.applyStockMovement({
      productId,
      userId,
      type: 'in',
      quantity: 7,
      notes: 'Temporary transaction integration test',
    });
    transactionIds.push(stockIn.transaction._id);
    const afterStockIn = await Product.findById(productId);
    const historyAfterStockIn = await StockTransaction.find({ product: productId }).lean();
    assert.equal(afterStockIn.quantity, 17);
    assert.equal(historyAfterStockIn.length, 1);
    assert.equal(historyAfterStockIn[0].type, 'in');
    assert.equal(historyAfterStockIn[0].quantity, 7);
    console.log('PASS 2: Stock-in operation completed.');
    console.log('PASS 3: Product quantity and stock-in history were verified.');

    stage = 'stock-out operation';
    const stockOut = await inventoryService.applyStockMovement({
      productId,
      userId,
      type: 'out',
      quantity: 4,
      notes: 'Temporary transaction integration test',
    });
    transactionIds.push(stockOut.transaction._id);
    const afterStockOut = await Product.findById(productId);
    const historyAfterStockOut = await StockTransaction.find({ product: productId })
      .sort({ createdAt: 1 })
      .lean();
    assert.equal(afterStockOut.quantity, 13);
    assert.equal(historyAfterStockOut.length, 2);
    assert.deepEqual(
      historyAfterStockOut.map(({ type, quantity }) => ({ type, quantity })),
      [{ type: 'in', quantity: 7 }, { type: 'out', quantity: 4 }],
    );
    console.log('PASS 4: Stock-out operation completed.');
    console.log('PASS 5: Updated quantity and both history entries were verified.');

    stage = 'insufficient-stock rejection';
    await assert.rejects(
      inventoryService.applyStockMovement({
        productId,
        userId,
        type: 'out',
        quantity: 14,
        notes: 'Expected rejection in temporary integration test',
      }),
      (error) => error.statusCode === 409,
    );
    const afterRejectedStockOut = await Product.findById(productId);
    const historyAfterRejectedStockOut = await StockTransaction.countDocuments({ product: productId });
    assert.equal(afterRejectedStockOut.quantity, 13);
    assert.equal(historyAfterRejectedStockOut, 2);
    console.log('PASS 6: Excess stock-out was rejected without changing quantity or history.');

    stage = 'rollback failure injection';
    const failingHistoryService = createInventoryService({
      ProductModel: Product,
      StockTransactionModel: {
        async create() {
          throw new Error('Injected transaction history failure');
        },
      },
    });
    await assert.rejects(
      failingHistoryService.applyStockMovement({
        productId,
        userId,
        type: 'in',
        quantity: 5,
        notes: 'Expected rollback in temporary integration test',
      }),
      (error) => error.message === 'Injected transaction history failure',
    );
    console.log('PASS 7: Injected transaction-history failure was rejected.');

    stage = 'rollback verification';
    const afterRollback = await Product.findById(productId);
    const historyAfterRollback = await StockTransaction.countDocuments({ product: productId });
    assert.equal(afterRollback.quantity, 13);
    assert.equal(historyAfterRollback, 2);
    console.log('PASS 8: Rollback left product quantity and transaction history unchanged.');
  } catch (error) {
    console.error(`Transaction integration test failed during ${stage} (${getSafeErrorType(error)}).`);
    process.exitCode = 1;
  } finally {
    if (connected) {
      const cleanupActions = [
        async () => {
          if (transactionIds.length > 0) {
            await StockTransaction.deleteMany({ _id: { $in: transactionIds } });
          }
        },
        async () => {
          if (productId) await Product.deleteOne({ _id: productId });
        },
        async () => {
          if (userId) await User.deleteOne({ _id: userId });
        },
        async () => {
          if (categoryId) await Category.deleteOne({ _id: categoryId });
        },
      ];

      let cleanupFailed = false;
      for (const cleanup of cleanupActions) {
        try {
          await cleanup();
        } catch (error) {
          cleanupFailed = true;
          process.exitCode = 1;
          console.error(`Temporary test-record cleanup failed (${getSafeErrorType(error)}).`);
        }
      }
      if (!cleanupFailed) {
        console.log('PASS 9: Removed only records created by this test.');
      }
    }

    try {
      await mongoose.connection.close();
    } catch (error) {
      process.exitCode = 1;
      console.error(`MongoDB connection cleanup failed (${getSafeErrorType(error)}).`);
    }
  }
}

if (require.main === module) {
  runIntegrationTest();
}
