const mongoose = require('mongoose');
const config = require('./index');

async function connectDB() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(config.mongoUri);
  // Make sure the 2dsphere indexes exist before the first geo query.
  await Promise.all(Object.values(mongoose.models).map(m => m.syncIndexes().catch(() => {})));
  console.log('Connected to MongoDB');
}

module.exports = connectDB;
