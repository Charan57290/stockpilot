const { loadConfig } = require("./config/env");
const { connectDatabase } = require("./config/database");
const { app } = require("./server");

module.exports = async function apiHandler(req, res) {
  try {
    await connectDatabase(loadConfig().mongoUri);
  } catch {
    console.error("StockPilot API could not connect to its database.");
    return res.status(503).json({
      error: { message: "Database unavailable" },
    });
  }

  return app(req, res);
};
