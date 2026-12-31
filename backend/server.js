const express = require('express');
const { getCorsOrigins, loadConfig } = require('./config/env');
const { connectDatabase } = require('./config/database');
const { createCorsMiddleware } = require('./middleware/cors');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const { authRoutes } = require('./routes/authRoutes');
const { categoryRoutes } = require('./routes/categoryRoutes');
const { dashboardRoutes } = require('./routes/dashboardRoutes');
const { productRoutes } = require('./routes/productRoutes');
const { reportRoutes } = require('./routes/reportRoutes');
const { supplierRoutes } = require('./routes/supplierRoutes');
const { transactionRoutes } = require('./routes/transactionRoutes');

const app = express();

app.set('etag', false);
app.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});
app.use(createCorsMiddleware(getCorsOrigins()));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  const config = loadConfig();
  await connectDatabase(config.mongoUri);

  return app.listen(config.port, () => {
    console.log(`StockPilot API listening on port ${config.port}`);
  });
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error('Failed to start StockPilot API:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { app, startServer };
