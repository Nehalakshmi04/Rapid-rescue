// Creates an admin account plus optional demo data.
//   npm run seed           -> admin only
//   npm run seed -- --demo -> admin + demo help seeker + 5 verified volunteers
const mongoose = require('mongoose');
const config = require('../config');
const connectDB = require('../config/db');
const { seed } = require('./seedData');

(async () => {
  await connectDB();
  await seed({ demo: process.argv.includes('--demo') });
  await mongoose.disconnect();
  console.log(`Done (${config.mongoUri.replace(/\/\/.*@/, '//***@')})`);
})().catch(err => {
  console.error(err);
  process.exit(1);
});
