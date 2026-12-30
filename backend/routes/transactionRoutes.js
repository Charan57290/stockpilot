const express = require('express');
const { listTransactions, stockIn, stockOut } = require('../controllers/transactionController');
const { authenticateToken } = require('../middleware/auth');
const { validateBody } = require('../middleware/validateBody');
const { validateMovementBody } = require('../validations/inventory');

const router = express.Router();

router.use(authenticateToken);
router.get('/', listTransactions);
router.post('/stock-in', validateBody(validateMovementBody), stockIn);
router.post('/stock-out', validateBody(validateMovementBody), stockOut);

module.exports = { transactionRoutes: router };
