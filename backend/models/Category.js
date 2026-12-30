const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 100,
  },
  normalizedName: {
    type: String,
    required: true,
    select: false,
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500,
    default: '',
  },
}, {
  timestamps: true,
  toJSON: {
    transform(_document, result) {
      delete result.normalizedName;
      delete result.__v;
      return result;
    },
  },
});

categorySchema.index({ normalizedName: 1 }, { unique: true });
categorySchema.pre('validate', function normalizeCategoryName() {
  if (this.name) {
    this.normalizedName = this.name.trim().toLocaleLowerCase('en-US');
  }
});

module.exports = mongoose.models.Category || mongoose.model('Category', categorySchema);
