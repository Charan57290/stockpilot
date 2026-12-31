const { loadConfig } = require('../../backend/config/env');
const { connectDatabase } = require('../../backend/config/database');
const { app } = require('../../backend/server');

module.exports = async function loginHandler(req, res) {
  try {
    await connectDatabase(loadConfig().mongoUri);
  } catch {
    console.error('StockPilot API could not connect to its database.');
    return res.status(503).json({
      error: { message: 'Database unavailable' },
    });
  }

  return app(req, res);
};