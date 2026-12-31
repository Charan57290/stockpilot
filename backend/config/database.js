const mongoose = require('mongoose');

let connectionPromise;

async function connectDatabase(uri) {
  if (typeof uri !== 'string' || !uri.trim()) {
    throw new Error('A MongoDB connection URI is required');
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(uri).finally(() => {
      connectionPromise = undefined;
    });
  }

  return connectionPromise;
}

module.exports = { connectDatabase };
