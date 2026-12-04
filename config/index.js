require('dotenv').config();

// Central place for environment settings. MONGO_URI is accepted as well as
// MONGODB_URI because the original .env used that name.
const config = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/rapid-rescue',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || '*',
  matchRadiusMeters: Number(process.env.MATCH_RADIUS_METERS) || 10000,
  isProduction: process.env.NODE_ENV === 'production'
};

if (config.isProduction && config.jwtSecret === 'dev-only-change-me') {
  console.warn('WARNING: JWT_SECRET is not set. Set it in .env before deploying.');
}

module.exports = config;
