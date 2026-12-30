const express = require('express');
const {
  createSupplier,
  deleteSupplier,
  getSupplier,
  listSuppliers,
  updateSupplier,
} = require('../controllers/supplierController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { validateBody } = require('../middleware/validateBody');
const { validateId } = require('../middleware/validateId');
const { validateSupplierBody } = require('../validations/inventory');

const router = express.Router();

router.use(authenticateToken);
router.get('/', listSuppliers);
router.get('/:id', validateId(), getSupplier);
router.post('/', authorizeRoles('admin'), validateBody(validateSupplierBody), createSupplier);
router.put(
  '/:id',
  authorizeRoles('admin'),
  validateId(),
  validateBody(validateSupplierBody, { partial: true }),
  updateSupplier,
);
router.delete('/:id', authorizeRoles('admin'), validateId(), deleteSupplier);

module.exports = { supplierRoutes: router };
