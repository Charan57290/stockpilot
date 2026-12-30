const mongoose = require('mongoose');
const { getDefaultLowStockThreshold } = require('../config/env');
const { MAX_PRODUCT_QUANTITY } = require('../constants/inventoryLimits');

const productSchema = new mongoose.Schema({
  sku: {
    type: String,
    required: true,
    trim: true,
    uppercase: true,
    minlength: 1,
    maxlength: 64,
    match: /^[A-Z0-9][A-Z0-9._-]*$/,
    unique: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 160,
  },
  description: {
    type: String,
    trim: true,
    maxlength: 2000,
    default: '',
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true,
  },
  supplier: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Supplier',
    default: null,
  },
  price: {
    type: Number,
    required: true,
    min: 0,
    validate: Number.isFinite,
  },
  quantity: {
    type: Number,
    min: 0,
    max: MAX_PRODUCT_QUANTITY,
    validate: {
      validator: Number.isSafeInteger,
      message: 'Quantity must be a whole number',
    },
    default: 0,
  },
  lowStockThreshold: {
    type: Number,
    min: 0,
    max: MAX_PRODUCT_QUANTITY,
    validate: {
      validator: Number.isSafeInteger,
      message: 'Low-stock threshold must be a whole number',
    },
    default: getDefaultLowStockThreshold(),
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

productSchema.virtual('isLowStock').get(function isLowStock() {
  return this.quantity <= this.lowStockThreshold;
});

productSchema.index({ category: 1, name: 1 });
productSchema.index({ supplier: 1, name: 1 });
productSchema.index({ name: 1 });
productSchema.index({ quantity: 1 });

module.exports = mongoose.models.Product || mongoose.model('Product', productSchema);
