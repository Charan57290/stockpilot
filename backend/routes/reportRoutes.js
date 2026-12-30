const express = require('express');
const { getInventoryReport } = require('../controllers/dashboardController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);
router.get('/inventory', getInventoryReport);

module.exports = { reportRoutes: router };
