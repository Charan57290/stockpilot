const mongoose = require('mongoose');
const { comparePassword, hashPassword } = require('../utils/password');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 100,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  },
  password: {
    type: String,
    required: true,
    minlength: 8,
    validate: {
      validator: (value) => Buffer.byteLength(value, 'utf8') <= 72,
      message: 'Password must be no longer than 72 bytes',
    },
    select: false,
  },
  role: {
    type: String,
    enum: ['admin', 'staff'],
    default: 'staff',
  },
}, {
  timestamps: true,
  toJSON: {
    transform(_document, result) {
      delete result.password;
      delete result.__v;
      return result;
    },
  },
});

userSchema.pre('save', async function hashModifiedPassword() {
  if (this.isModified('password')) {
    this.password = await hashPassword(this.password);
  }
});

userSchema.methods.comparePassword = function compareCandidate(password) {
  return comparePassword(password, this.password);
};

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
