const mongoose = require('mongoose');
const Product = require('../models/Product');
const StockTransaction = require('../models/StockTransaction');
const { MAX_PRODUCT_QUANTITY, MAX_STOCK_MOVEMENT } = require('../constants/inventoryLimits');
const { httpError } = require('../utils/httpError');

function createInventoryService({
  ProductModel = Product,
  StockTransactionModel = StockTransaction,
  startSession = () => mongoose.startSession(),
} = {}) {
  async function applyStockMovement({ productId, userId, type, quantity, notes = '' }) {
    if (!['in', 'out'].includes(type)) {
      throw httpError(400, 'Transaction type must be in or out');
    }
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > MAX_STOCK_MOVEMENT) {
      throw httpError(400, 'Transaction quantity must be a positive whole number');
    }

    const session = await startSession();
    let result;

    try {
      await session.withTransaction(async () => {
        const filter = { _id: productId };
        if (type === 'out') {
          filter.quantity = { $gte: quantity };
        } else {
          filter.quantity = { $lte: MAX_PRODUCT_QUANTITY - quantity };
        }

        const product = await ProductModel.findOneAndUpdate(
          filter,
          { $inc: { quantity: type === 'in' ? quantity : -quantity } },
          { returnDocument: 'after', runValidators: true, session },
        );

        if (!product) {
          const existingProduct = await ProductModel.exists({ _id: productId }).session(session);
          if (!existingProduct) {
            throw httpError(404, 'Product not found');
          }
          if (type === 'in') {
            throw httpError(409, 'Stock-in would exceed the maximum supported product quantity');
          }
          throw httpError(409, 'Insufficient stock for this stock-out operation');
        }

        const [transaction] = await StockTransactionModel.create([{
          product: product._id,
          user: userId,
          type,
          quantity,
          notes,
        }], { session });

        result = {
          product,
          transaction,
          isLowStock: product.quantity <= product.lowStockThreshold,
        };
      });
    } finally {
      await session.endSession();
    }

    return result;
  }

  return { applyStockMovement };
}

const inventoryService = createInventoryService();

module.exports = { createInventoryService, ...inventoryService };
