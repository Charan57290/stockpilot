const mongoose = require('mongoose');
const { MAX_STOCK_MOVEMENT } = require('../constants/inventoryLimits');

const stockTransactionSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  type: {
    type: String,
    enum: ['in', 'out'],
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
    max: MAX_STOCK_MOVEMENT,
    validate: {
      validator: Number.isSafeInteger,
      message: 'Transaction quantity must be a whole number',
    },
  },
  notes: {
    type: String,
    trim: true,
    maxlength: 1000,
    default: '',
  },
  transactionDate: {
    type: Date,
    required: true,
    default: Date.now,
  },
}, { timestamps: true });

stockTransactionSchema.index({ product: 1, transactionDate: -1 });
stockTransactionSchema.index({ user: 1, transactionDate: -1 });
stockTransactionSchema.index({ type: 1, transactionDate: -1 });

module.exports = mongoose.models.StockTransaction
  || mongoose.model('StockTransaction', stockTransactionSchema);
