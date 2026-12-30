const express = require('express');
const {
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  updateProduct,
} = require('../controllers/productController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { validateBody } = require('../middleware/validateBody');
const { validateId } = require('../middleware/validateId');
const { validateProductBody } = require('../validations/inventory');

const router = express.Router();

router.use(authenticateToken);
router.get('/', listProducts);
router.get('/:id', validateId(), getProduct);
router.post('/', authorizeRoles('admin'), validateBody(validateProductBody), createProduct);
router.put(
  '/:id',
  authorizeRoles('admin'),
  validateId(),
  validateBody(validateProductBody, { partial: true }),
  updateProduct,
);
router.delete('/:id', authorizeRoles('admin'), validateId(), deleteProduct);

module.exports = { productRoutes: router };
