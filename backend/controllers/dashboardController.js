const Product = require('../models/Product');
const StockTransaction = require('../models/StockTransaction');
const { buildProductFilter } = require('./productController');
const { assertQueryFields, paginatedResponse, parseListQuery } = require('../utils/listQuery');

const REPORT_QUERY_FIELDS = ['category', 'supplier', 'lowStock'];

async function getDashboardStats(_req, res) {
  const [summary, lowStockProducts, recentTransactions] = await Promise.all([
    Product.aggregate([
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          totalUnits: { $sum: '$quantity' },
          inventoryValue: { $sum: { $multiply: ['$price', '$quantity'] } },
          lowStockCount: {
            $sum: {
              $cond: [{ $lte: ['$quantity', '$lowStockThreshold'] }, 1, 0],
            },
          },
        },
      },
    ]),
    Product.find({ $expr: { $lte: ['$quantity', '$lowStockThreshold'] } })
      .populate('category', 'name')
      .populate('supplier', 'name')
      .sort({ quantity: 1, name: 1 })
      .limit(10),
    StockTransaction.find()
      .populate('product', 'sku name')
      .populate('user', 'name')
      .sort({ transactionDate: -1 })
      .limit(10),
  ]);

  return res.json({
    data: {
      ...(summary[0] || {
        totalProducts: 0,
        totalUnits: 0,
        inventoryValue: 0,
        lowStockCount: 0,
      }),
      lowStockProducts,
      recentTransactions,
    },
  });
}

async function getInventoryReport(req, res) {
  assertQueryFields(req.query, REPORT_QUERY_FIELDS);
  const options = parseListQuery(req.query, {
    sortFields: ['sku', 'name', 'price', 'quantity', 'createdAt'],
    defaultSort: 'name',
  });
  const filter = buildProductFilter(req.query, options.search);
  const [products, total, summary] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name')
      .populate('supplier', 'name')
      .sort(options.sort)
      .skip(options.skip)
      .limit(options.limit),
    Product.countDocuments(filter),
    Product.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          totalUnits: { $sum: '$quantity' },
          inventoryValue: { $sum: { $multiply: ['$price', '$quantity'] } },
          lowStockCount: {
            $sum: {
              $cond: [{ $lte: ['$quantity', '$lowStockThreshold'] }, 1, 0],
            },
          },
        },
      },
    ]),
  ]);

  const result = summary[0] || {
    totalProducts: 0,
    totalUnits: 0,
    inventoryValue: 0,
    lowStockCount: 0,
  };
  return res.json({
    data: paginatedResponse(products, total, options),
    summary: {
      totalProducts: result.totalProducts,
      totalUnits: result.totalUnits,
      inventoryValue: result.inventoryValue,
      lowStockCount: result.lowStockCount,
    },
  });
}

module.exports = { getDashboardStats, getInventoryReport };
