const mongoose = require('mongoose');
const { connectDatabase } = require('../config/database');
const { loadConfig } = require('../config/env');

const REQUIRED_COLLECTIONS = [
  'users',
  'products',
  'categories',
  'suppliers',
  'stocktransactions',
];

function getModels() {
  return [
    require('../models/User'),
    require('../models/Product'),
    require('../models/Category'),
    require('../models/Supplier'),
    require('../models/StockTransaction'),
  ];
}

function getSafeErrorType(error) {
  const knownConfigurationErrors = {
    'MONGODB_URI is required': 'missing MONGODB_URI',
    'JWT_SECRET must be at least 32 characters long': 'invalid JWT_SECRET configuration',
    'PORT must be an integer between 1 and 65535': 'invalid PORT configuration',
    'LOW_STOCK_THRESHOLD must be a non-negative integer': 'invalid LOW_STOCK_THRESHOLD configuration',
  };
  if (knownConfigurationErrors[error?.message]) {
    return knownConfigurationErrors[error.message];
  }

  const knownTypes = [
    'MongoNetworkError',
    'MongoServerError',
    'MongoServerSelectionError',
  ];
  return knownTypes.includes(error?.name) ? error.name : 'operation error';
}

async function listCollectionNames(database) {
  const collections = await database.listCollections({}, { nameOnly: true }).toArray();
  return new Set(collections.map(({ name }) => name));
}

async function checkDatabase() {
  let stage = 'configuration';
  let connectionAttempted = false;

  try {
    const config = loadConfig();

    stage = 'model loading';
    mongoose.set('autoCreate', false);
    mongoose.set('autoIndex', false);
    const models = getModels();
    const modelCollections = models.map((model) => ({
      model,
      name: model.collection.name,
    }));
    const modelCollectionNames = modelCollections.map(({ name }) => name);
    if (
      modelCollectionNames.length !== REQUIRED_COLLECTIONS.length
      || REQUIRED_COLLECTIONS.some((name) => !modelCollectionNames.includes(name))
    ) {
      throw new Error('Model collection names do not match the required collection list');
    }

    stage = 'connection';
    connectionAttempted = true;
    await connectDatabase(config.mongoUri);
    const database = mongoose.connection.db;
    console.log(`Connected database: ${mongoose.connection.name}`);

    stage = 'collection inspection';
    const existingNames = await listCollectionNames(database);
    const alreadyPresent = REQUIRED_COLLECTIONS.filter((name) => existingNames.has(name));
    const created = [];
    const createdConcurrently = [];

    stage = 'collection creation';
    for (const { name } of modelCollections) {
      if (existingNames.has(name)) {
        continue;
      }

      try {
        await database.createCollection(name);
        created.push(name);
      } catch (error) {
        if (error?.code === 48 || error?.codeName === 'NamespaceExists') {
          createdConcurrently.push(name);
          continue;
        }
        throw error;
      }
    }

    const presentAfterCreation = [
      ...alreadyPresent,
      ...createdConcurrently,
    ];
    console.log(`Collections already present: ${presentAfterCreation.join(', ') || 'none'}`);
    console.log(`Collections created: ${created.join(', ') || 'none'}`);

    stage = 'index creation';
    for (const { model } of modelCollections) {
      await model.createIndexes();
    }
    console.log('Declared model indexes created or verified.');

    stage = 'final collection verification';
    const finalNames = await listCollectionNames(database);
    const missingNames = REQUIRED_COLLECTIONS.filter((name) => !finalNames.has(name));
    if (missingNames.length > 0) {
      throw new Error('Required collections are missing after creation');
    }
    console.log(`Verified collections: ${REQUIRED_COLLECTIONS.join(', ')}`);

    stage = 'transaction topology check';
    const hello = await database.admin().command({ hello: 1 });
    const isReplicaSet = typeof hello.setName === 'string' && hello.setName.length > 0;
    const isShardedCluster = hello.msg === 'isdbgrid';
    const topology = isReplicaSet
      ? 'replica set'
      : isShardedCluster
        ? 'sharded cluster'
        : 'standalone or unknown';
    const transactionTopologySupported = isReplicaSet || isShardedCluster;
    console.log(`Transaction-capable topology: ${transactionTopologySupported ? 'yes' : 'no'} (${topology})`);
  } catch (error) {
    console.error(`Database verification failed during ${stage} (${getSafeErrorType(error)}).`);
    process.exitCode = 1;
  } finally {
    try {
      await mongoose.connection.close();
      if (connectionAttempted) {
        console.log('MongoDB connection closed.');
      }
    } catch (error) {
      console.error(`Database verification failed during connection cleanup (${getSafeErrorType(error)}).`);
      process.exitCode = 1;
    }
  }
}

if (require.main === module) {
  checkDatabase();
}
