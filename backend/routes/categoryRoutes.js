const express = require('express');
const {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  updateCategory,
} = require('../controllers/categoryController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { validateBody } = require('../middleware/validateBody');
const { validateId } = require('../middleware/validateId');
const { validateCategoryBody } = require('../validations/inventory');

const router = express.Router();

router.use(authenticateToken);
router.get('/', listCategories);
router.get('/:id', validateId(), getCategory);
router.post('/', authorizeRoles('admin'), validateBody(validateCategoryBody), createCategory);
router.put(
  '/:id',
  authorizeRoles('admin'),
  validateId(),
  validateBody(validateCategoryBody, { partial: true }),
  updateCategory,
);
router.delete('/:id', authorizeRoles('admin'), validateId(), deleteCategory);

module.exports = { categoryRoutes: router };
