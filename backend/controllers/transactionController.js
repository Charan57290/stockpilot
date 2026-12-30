const StockTransaction = require('../models/StockTransaction');
const { applyStockMovement } = require('../services/inventoryService');
const { assertQueryFields, paginatedResponse, parseListQuery } = require('../utils/listQuery');
const { httpError } = require('../utils/httpError');

const TRANSACTION_QUERY_FIELDS = ['productId', 'type', 'startDate', 'endDate'];

function readDate(value, field) {
  if (value === undefined) return undefined;
  if (
    typeof value !== 'string'
    || !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2}))?$/.test(value)
  ) {
    throw httpError(400, `${field} must be an ISO-8601 date`);
  }
  const date = new Date(value);
  const calendarDate = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  if (
    Number.isNaN(date.getTime())
    || Number.isNaN(calendarDate.getTime())
    || calendarDate.toISOString().slice(0, 10) !== value.slice(0, 10)
  ) {
    throw httpError(400, `${field} must be a valid date`);
  }
  return date;
}

function buildTransactionFilter(query) {
  const filter = {};
  if (query.productId !== undefined) {
    if (typeof query.productId !== 'string' || !/^[a-f\d]{24}$/i.test(query.productId)) {
      throw httpError(400, 'productId must be a valid identifier');
    }
    filter.product = query.productId;
  }
  if (query.type !== undefined) {
    if (!['in', 'out'].includes(query.type)) {
      throw httpError(400, 'type must be in or out');
    }
    filter.type = query.type;
  }

  const startDate = readDate(query.startDate, 'startDate');
  const endDate = readDate(query.endDate, 'endDate');
  if (startDate && endDate && startDate > endDate) {
    throw httpError(400, 'startDate must be earlier than or equal to endDate');
  }
  if (startDate || endDate) {
    filter.transactionDate = {};
    if (startDate) filter.transactionDate.$gte = startDate;
    if (endDate) filter.transactionDate.$lte = endDate;
  }
  return filter;
}

async function createStockMovement(req, res, type) {
  const result = await applyStockMovement({
    ...req.body,
    userId: req.user.id,
    type,
  });

  return res.status(201).json({
    data: {
      transaction: result.transaction,
      product: result.product,
      lowStockAlert: result.isLowStock
        ? {
          active: true,
          message: `${result.product.name} is at or below its low-stock threshold`,
          threshold: result.product.lowStockThreshold,
        }
        : { active: false },
    },
  });
}

async function stockIn(req, res) {
  return createStockMovement(req, res, 'in');
}

async function stockOut(req, res) {
  return createStockMovement(req, res, 'out');
}

async function listTransactions(req, res) {
  assertQueryFields(req.query, TRANSACTION_QUERY_FIELDS);
  const options = parseListQuery(req.query, {
    sortFields: ['transactionDate', 'type', 'quantity', 'createdAt'],
    defaultSort: 'transactionDate',
    defaultSortOrder: 'desc',
  });
  const filter = buildTransactionFilter(req.query);
  const [transactions, total] = await Promise.all([
    StockTransaction.find(filter)
      .populate('product', 'sku name quantity lowStockThreshold')
      .populate('user', 'name email')
      .sort(options.sort)
      .skip(options.skip)
      .limit(options.limit),
    StockTransaction.countDocuments(filter),
  ]);

  return res.json(paginatedResponse(transactions, total, options));
}

module.exports = {
  buildTransactionFilter,
  listTransactions,
  stockIn,
  stockOut,
};
