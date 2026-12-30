const Category = require('../models/Category');
const Product = require('../models/Product');
const { assertQueryFields, escapeRegex, paginatedResponse, parseListQuery } = require('../utils/listQuery');
const { httpError } = require('../utils/httpError');

async function listCategories(req, res) {
  assertQueryFields(req.query);
  const options = parseListQuery(req.query, {
    sortFields: ['name', 'createdAt'],
    defaultSort: 'name',
  });
  const filter = options.search
    ? { $or: [
      { name: new RegExp(escapeRegex(options.search), 'i') },
      { description: new RegExp(escapeRegex(options.search), 'i') },
    ] }
    : {};
  const [categories, total] = await Promise.all([
    Category.find(filter).sort(options.sort).skip(options.skip).limit(options.limit),
    Category.countDocuments(filter),
  ]);

  return res.json(paginatedResponse(categories, total, options));
}

async function getCategory(req, res) {
  const category = await Category.findById(req.params.id);
  if (!category) throw httpError(404, 'Category not found');
  return res.json({ data: category });
}

async function createCategory(req, res) {
  const category = await Category.create(req.body);
  return res.status(201).json({ data: category });
}

async function updateCategory(req, res) {
  const category = await Category.findById(req.params.id);
  if (!category) throw httpError(404, 'Category not found');

  Object.assign(category, req.body);
  await category.save();
  return res.json({ data: category });
}

async function deleteCategory(req, res) {
  const category = await Category.findById(req.params.id);
  if (!category) throw httpError(404, 'Category not found');
  if (await Product.exists({ category: category._id })) {
    throw httpError(409, 'Category is assigned to one or more products');
  }

  await category.deleteOne();
  return res.status(204).end();
}

module.exports = {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  updateCategory,
};
