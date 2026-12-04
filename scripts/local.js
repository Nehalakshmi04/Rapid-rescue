// One-command local run: uses MONGODB_URI if a MongoDB is reachable there,
// otherwise starts a private MongoDB (mongodb-memory-server) that keeps its
// data in ./.localdb. Seeds demo users, then starts the server on PORT (5000).
//   npm run build   (once, builds the React app)
//   npm run local
const path = require('path');
const fs = require('fs');
const net = require('net');
require('dotenv').config();

function reachable(uri) {
  const m = /^mongodb:\/\/(?:[^@/]+@)?([^:/,]+)(?::(\d+))?/.exec(uri || '');
  if (!m) return Promise.resolve(Boolean(uri)); // mongodb+srv (Atlas): assume reachable
  return new Promise(resolve => {
    const s = net.connect(Number(m[2] || 27017), m[1]);
    s.setTimeout(1500);
    s.on('connect', () => { s.destroy(); resolve(true); });
    s.on('error', () => resolve(false));
    s.on('timeout', () => { s.destroy(); resolve(false); });
  });
}

(async () => {
  const configured = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!(await reachable(configured || 'mongodb://127.0.0.1:27017'))) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const dbPath = path.join(__dirname, '..', '.localdb');
    fs.mkdirSync(dbPath, { recursive: true });
    console.log('No MongoDB found, starting a built-in one (first run downloads it, ~100 MB)...');
    const mongod = await MongoMemoryServer.create({ instance: { dbPath, storageEngine: 'wiredTiger' } });
    process.env.MONGODB_URI = mongod.getUri('rapid-rescue');
    console.log('Built-in MongoDB ready.');
  } else if (!configured) {
    process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/rapid-rescue';
  }
  if (!process.env.JWT_SECRET) process.env.JWT_SECRET = 'local-dev-secret';

  // Seed admin + demo data (safe to repeat).
  const { execFileSync } = require('child_process');
  execFileSync(process.execPath, [path.join(__dirname, 'seed.js'), '--demo'], { stdio: 'inherit', env: process.env });

  const connectDB = require('../config/db');
  const config = require('../config');
  const { server } = require('../server');
  await connectDB();
  server.listen(config.port, () => {
    console.log(`\nRapid Rescue is running: http://localhost:${config.port}\n`);
  });
})().catch(err => {
  console.error(err);
  process.exit(1);
});
