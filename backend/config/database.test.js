const assert = require('node:assert/strict');
const test = require('node:test');
const mongoose = require('mongoose');
const { connectDatabase } = require('./database');

test('connectDatabase shares in-flight connections and reuses a connected client', async () => {
  const originalConnect = mongoose.connect;
  const originalReadyState = mongoose.connection.readyState;
  let connectCalls = 0;
  let resolveConnection;

  mongoose.connection.readyState = 0;
  mongoose.connect = () => {
    connectCalls += 1;
    mongoose.connection.readyState = 2;
    return new Promise((resolve) => {
      resolveConnection = resolve;
    });
  };

  try {
    const firstConnection = connectDatabase('mongodb://example.invalid/stockpilot');
    const secondConnection = connectDatabase('mongodb://example.invalid/stockpilot');
    assert.equal(connectCalls, 1);

    mongoose.connection.readyState = 1;
    resolveConnection(mongoose);
    assert.equal(await firstConnection, mongoose);
    assert.equal(await secondConnection, mongoose);
    assert.equal(await connectDatabase('mongodb://example.invalid/stockpilot'), mongoose);
    assert.equal(connectCalls, 1);
  } finally {
    mongoose.connect = originalConnect;
    mongoose.connection.readyState = originalReadyState;
  }
});
