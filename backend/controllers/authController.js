const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getJwtSecret } = require('../config/env');

function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

async function register(req, res) {
  const user = await User.create({
    name: req.body.name,
    email: req.body.email,
    password: req.body.password,
    ...(req.body.role ? { role: req.body.role } : {}),
  });

  return res.status(201).json({ user: publicUser(user) });
}

async function login(req, res) {
  const user = await User.findOne({ email: req.body.email }).select('+password');
  if (!user || !(await user.comparePassword(req.body.password))) {
    const error = new Error('Invalid email or password');
    error.statusCode = 401;
    throw error;
  }

  const token = jwt.sign(
    { role: user.role },
    getJwtSecret(),
    { subject: user._id.toString(), expiresIn: '1h', algorithm: 'HS256' },
  );

  return res.status(200).json({ user: publicUser(user), token });
}

module.exports = { login, register };
