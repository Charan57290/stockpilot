const express = require('express');
const { login, register } = require('../controllers/authController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

function invalidInput(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function validateAuthInput(operation) {
  return (req, _res, next) => {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return next(invalidInput('A JSON request body is required'));
    }

    const email = typeof req.body.email === 'string'
      ? req.body.email.trim().toLowerCase()
      : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return next(invalidInput('A valid email address is required'));
    }

    if (operation === 'login') {
      if (typeof req.body.password !== 'string' || !req.body.password) {
        return next(invalidInput('Password is required'));
      }

      req.body = { email, password: req.body.password };
      return next();
    }

    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const password = req.body.password;
    if (name.length < 2 || name.length > 100) {
      return next(invalidInput('Name must be between 2 and 100 characters'));
    }
    if (
      typeof password !== 'string'
      || password.length < 8
      || Buffer.byteLength(password, 'utf8') > 72
    ) {
      return next(invalidInput('Password must be between 8 and 72 bytes'));
    }

    if (req.body.role !== undefined && !['admin', 'staff'].includes(req.body.role)) {
      return next(invalidInput('Role must be admin or staff'));
    }

    req.body = {
      name,
      email,
      password,
      ...(req.body.role ? { role: req.body.role } : {}),
    };
    return next();
  };
}

router.post('/login', validateAuthInput('login'), login);
router.post(
  '/register',
  authenticateToken,
  authorizeRoles('admin'),
  validateAuthInput('register'),
  register,
);

module.exports = { authRoutes: router, validateAuthInput };
