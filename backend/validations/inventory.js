const mongoose = require('mongoose');
const { MAX_PRODUCT_QUANTITY, MAX_STOCK_MOVEMENT } = require('../constants/inventoryLimits');
const { httpError } = require('../utils/httpError');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SKU_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

function requireObject(value, label = 'Request body') {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw httpError(400, `${label} must be an object`);
  }
}

function rejectUnknownFields(value, allowedFields) {
  const unknown = Object.keys(value).find((field) => !allowedFields.includes(field));
  if (unknown) {
    throw httpError(400, `Unknown field: ${unknown}`);
  }
}

function readString(value, field, { required = false, min = 0, max = 500 } = {}) {
  if (value === undefined && !required) return undefined;
  if (typeof value !== 'string') {
    throw httpError(400, `${field} must be a string`);
  }

  const normalized = value.trim();
  if ((required && normalized.length < min) || normalized.length > max) {
    throw httpError(400, `${field} must be ${min}-${max} characters long`);
  }
  return normalized;
}

function readNumber(value, field, { min = 0, max = Number.MAX_SAFE_INTEGER, integer = false } = {}) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min) {
    throw httpError(400, `${field} must be a number greater than or equal to ${min}`);
  }
  if (value > max) {
    throw httpError(400, `${field} must be no greater than ${max}`);
  }
  if (integer && !Number.isSafeInteger(value)) {
    throw httpError(400, `${field} must be a whole number`);
  }
  return value;
}

function readObjectId(value, field, { nullable = false } = {}) {
  if (value === null && nullable) return null;
  if (typeof value !== 'string' || !/^[a-f\d]{24}$/i.test(value)
    || !mongoose.isValidObjectId(value)) {
    throw httpError(400, `${field} must be a valid identifier`);
  }
  return value;
}

function validateProductBody(body, { partial = false } = {}) {
  requireObject(body);
  const fields = [
    'sku',
    'name',
    'description',
    'category',
    'supplier',
    'price',
    'lowStockThreshold',
  ];
  rejectUnknownFields(body, fields);
  if (partial && Object.keys(body).length === 0) {
    throw httpError(400, 'At least one product field is required');
  }

  const result = {};
  if (body.sku !== undefined || !partial) {
    const sku = readString(body.sku, 'sku', { required: true, min: 1, max: 64 });
    if (!SKU_PATTERN.test(sku)) {
      throw httpError(400, 'sku may contain only letters, numbers, dots, underscores, or hyphens');
    }
    result.sku = sku.toUpperCase();
  }
  if (body.name !== undefined || !partial) {
    result.name = readString(body.name, 'name', { required: true, min: 2, max: 160 });
  }
  if (body.description !== undefined) {
    result.description = readString(body.description, 'description', { max: 2000 });
  }
  if (body.category !== undefined || !partial) {
    result.category = readObjectId(body.category, 'category');
  }
  if (body.supplier !== undefined) {
    result.supplier = readObjectId(body.supplier, 'supplier', { nullable: true });
  }
  if (body.price !== undefined || !partial) {
    result.price = readNumber(body.price, 'price');
  }
  if (body.lowStockThreshold !== undefined) {
    result.lowStockThreshold = readNumber(body.lowStockThreshold, 'lowStockThreshold', {
      max: MAX_PRODUCT_QUANTITY,
      integer: true,
    });
  }
  return result;
}

function validateCategoryBody(body, { partial = false } = {}) {
  requireObject(body);
  rejectUnknownFields(body, ['name', 'description']);
  if (partial && Object.keys(body).length === 0) {
    throw httpError(400, 'At least one category field is required');
  }

  const result = {};
  if (body.name !== undefined || !partial) {
    result.name = readString(body.name, 'name', { required: true, min: 2, max: 100 });
  }
  if (body.description !== undefined) {
    result.description = readString(body.description, 'description', { max: 500 });
  }
  return result;
}

function validateSupplierBody(body, { partial = false } = {}) {
  requireObject(body);
  const fields = ['name', 'contactPerson', 'email', 'phone', 'address'];
  rejectUnknownFields(body, fields);
  if (partial && Object.keys(body).length === 0) {
    throw httpError(400, 'At least one supplier field is required');
  }

  const result = {};
  if (body.name !== undefined || !partial) {
    result.name = readString(body.name, 'name', { required: true, min: 2, max: 120 });
  }
  if (body.contactPerson !== undefined) {
    result.contactPerson = readString(body.contactPerson, 'contactPerson', { max: 100 });
  }
  if (body.email !== undefined) {
    const email = readString(body.email, 'email', { max: 254 });
    if (email && !EMAIL_PATTERN.test(email)) {
      throw httpError(400, 'email must be a valid email address');
    }
    result.email = email || undefined;
  }
  if (body.phone !== undefined) {
    result.phone = readString(body.phone, 'phone', { max: 40 });
  }
  if (body.address !== undefined) {
    result.address = readString(body.address, 'address', { max: 500 });
  }
  return result;
}

function validateMovementBody(body) {
  requireObject(body);
  rejectUnknownFields(body, ['productId', 'quantity', 'notes']);
  return {
    productId: readObjectId(body.productId, 'productId'),
    quantity: readNumber(body.quantity, 'quantity', {
      min: 1,
      max: MAX_STOCK_MOVEMENT,
      integer: true,
    }),
    notes: body.notes === undefined
      ? ''
      : readString(body.notes, 'notes', { max: 1000 }),
  };
}

module.exports = {
  validateCategoryBody,
  validateMovementBody,
  validateProductBody,
  validateSupplierBody,
};
