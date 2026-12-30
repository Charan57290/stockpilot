const mongoose = require('mongoose');
const Category = require('../models/Category');
const Product = require('../models/Product');
const StockTransaction = require('../models/StockTransaction');
const Supplier = require('../models/Supplier');
const { assertQueryFields, escapeRegex, paginatedResponse, parseListQuery } = require('../utils/listQuery');
const { httpError } = require('../utils/httpError');

const PRODUCT_SORT_FIELDS = ['sku', 'name', 'price', 'quantity', 'createdAt', 'updatedAt'];
const PRODUCT_QUERY_FIELDS = ['category', 'supplier', 'lowStock'];

function buildProductFilter(query, search) {
  const filter = {};
  if (query.category !== undefined) {
    if (typeof query.category !== 'string' || !/^[a-f\d]{24}$/i.test(query.category)) {
      throw httpError(400, 'category must be a valid identifier');
    }
    filter.category = new mongoose.Types.ObjectId(query.category);
  }
  if (query.supplier !== undefined) {
    if (typeof query.supplier !== 'string' || !/^[a-f\d]{24}$/i.test(query.supplier)) {
      throw httpError(400, 'supplier must be a valid identifier');
    }
    filter.supplier = new mongoose.Types.ObjectId(query.supplier);
  }
  if (query.lowStock !== undefined) {
    if (!['true', 'false'].includes(query.lowStock)) {
      throw httpError(400, 'lowStock must be true or false');
    }
    if (query.lowStock === 'true') {
      filter.$expr = { $lte: ['$quantity', '$lowStockThreshold'] };
    } else {
      filter.$expr = { $gt: ['$quantity', '$lowStockThreshold'] };
    }
  }
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { sku: pattern },
      { name: pattern },
      { description: pattern },
    ];
  }
  return filter;
}

async function assertProductReferences({ category, supplier }) {
  if (!await Category.exists({ _id: category })) {
    throw httpError(400, 'Referenced category does not exist');
  }
  if (supplier && !await Supplier.exists({ _id: supplier })) {
    throw httpError(400, 'Referenced supplier does not exist');
  }
}

async function listProducts(req, res) {
  assertQueryFields(req.query, PRODUCT_QUERY_FIELDS);
  const options = parseListQuery(req.query, {
    sortFields: PRODUCT_SORT_FIELDS,
    defaultSort: 'name',
  });
  const filter = buildProductFilter(req.query, options.search);
  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name')
      .populate('supplier', 'name')
      .sort(options.sort)
      .skip(options.skip)
      .limit(options.limit),
    Product.countDocuments(filter),
  ]);

  return res.json(paginatedResponse(products, total, options));
}

async function getProduct(req, res) {
  const product = await Product.findById(req.params.id)
    .populate('category', 'name')
    .populate('supplier', 'name');
  if (!product) throw httpError(404, 'Product not found');
  return res.json({ data: product });
}

async function createProduct(req, res) {
  await assertProductReferences(req.body);
  const product = await Product.create(req.body);
  return res.status(201).json({ data: product });
}

async function updateProduct(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product) throw httpError(404, 'Product not found');

  const references = {
    category: req.body.category ?? product.category,
    supplier: req.body.supplier === undefined ? product.supplier : req.body.supplier,
  };
  await assertProductReferences(references);
  Object.assign(product, req.body);
  await product.save();
  await product.populate('category', 'name');
  await product.populate('supplier', 'name');
  return res.json({ data: product });
}

async function deleteProduct(req, res) {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const product = await Product.findById(req.params.id).session(session);
      if (!product) throw httpError(404, 'Product not found');
      if (product.quantity !== 0) {
        throw httpError(409, 'Product with stock cannot be deleted');
      }
      if (await StockTransaction.exists({ product: product._id }).session(session)) {
        throw httpError(409, 'Product with transaction history cannot be deleted');
      }

      await Product.deleteOne({ _id: product._id }, { session });
    });
  } finally {
    await session.endSession();
  }

  return res.status(204).end();
}

module.exports = {
  buildProductFilter,
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  updateProduct,
};
