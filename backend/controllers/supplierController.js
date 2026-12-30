const Product = require('../models/Product');
const Supplier = require('../models/Supplier');
const { assertQueryFields, escapeRegex, paginatedResponse, parseListQuery } = require('../utils/listQuery');
const { httpError } = require('../utils/httpError');

async function listSuppliers(req, res) {
  assertQueryFields(req.query);
  const options = parseListQuery(req.query, {
    sortFields: ['name', 'createdAt'],
    defaultSort: 'name',
  });
  const filter = options.search
    ? { $or: [
      { name: new RegExp(escapeRegex(options.search), 'i') },
      { contactPerson: new RegExp(escapeRegex(options.search), 'i') },
      { email: new RegExp(escapeRegex(options.search), 'i') },
    ] }
    : {};
  const [suppliers, total] = await Promise.all([
    Supplier.find(filter).sort(options.sort).skip(options.skip).limit(options.limit),
    Supplier.countDocuments(filter),
  ]);

  return res.json(paginatedResponse(suppliers, total, options));
}

async function getSupplier(req, res) {
  const supplier = await Supplier.findById(req.params.id);
  if (!supplier) throw httpError(404, 'Supplier not found');
  return res.json({ data: supplier });
}

async function createSupplier(req, res) {
  const supplier = await Supplier.create(req.body);
  return res.status(201).json({ data: supplier });
}

async function updateSupplier(req, res) {
  const supplier = await Supplier.findById(req.params.id);
  if (!supplier) throw httpError(404, 'Supplier not found');

  Object.assign(supplier, req.body);
  await supplier.save();
  return res.json({ data: supplier });
}

async function deleteSupplier(req, res) {
  const supplier = await Supplier.findById(req.params.id);
  if (!supplier) throw httpError(404, 'Supplier not found');
  if (await Product.exists({ supplier: supplier._id })) {
    throw httpError(409, 'Supplier is assigned to one or more products');
  }

  await supplier.deleteOne();
  return res.status(204).end();
}

module.exports = {
  createSupplier,
  deleteSupplier,
  getSupplier,
  listSuppliers,
  updateSupplier,
};
