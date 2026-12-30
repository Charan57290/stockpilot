const mongoose = require('mongoose');

const supplierSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 120,
  },
  contactPerson: {
    type: String,
    trim: true,
    maxlength: 100,
    default: '',
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    maxlength: 254,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    default: undefined,
  },
  phone: {
    type: String,
    trim: true,
    maxlength: 40,
    default: '',
  },
  address: {
    type: String,
    trim: true,
    maxlength: 500,
    default: '',
  },
}, { timestamps: true });

supplierSchema.index({ name: 1 });
supplierSchema.index({ email: 1 }, { sparse: true });

module.exports = mongoose.models.Supplier || mongoose.model('Supplier', supplierSchema);
