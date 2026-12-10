const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const config = require('./index');

// Register every model so their indexes are created on startup.
const modelsDir = path.join(__dirname, '..', 'models');
fs.readdirSync(modelsDir).filter(f => f.endsWith('.js')).forEach(f => require(path.join(modelsDir, f)));

async function connectDB() {
  mongoose.set('strictQuery', true);
  // Fail fast (instead of hanging until the host's timeout) when the database
  // cannot be reached, e.g. Atlas Network Access does not allow this server.
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10000 });
  // Make sure the 2dsphere indexes exist before the first geo query.
  // createCollection first: an index cannot be built on a collection that does not exist yet.
  await Promise.all(Object.values(mongoose.models).map(async m => {
    await m.createCollection().catch(() => {});
    await m.syncIndexes().catch(err => console.warn(`Index sync failed for ${m.modelName}:`, err.message));
  }));
  console.log('Connected to MongoDB');
}

module.exports = connectDB;
