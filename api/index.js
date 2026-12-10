// Vercel serverless entry point: every /api/* request is handled by the same
// Express app as `npm start`. The MongoDB connection is reused between calls.
const mongoose = require('mongoose');
const { app } = require('../server');
const connectDB = require('../config/db');
const realtime = require('../socket');
const User = require('../models/User');
const { seed } = require('../scripts/seedData');

let ready = null;

async function start() {
  await connectDB();
  // First start on an empty database: create the admin (and demo users unless
  // SEED_DEMO=false), so the deployed app can be signed in to straight away.
  if ((await User.estimatedDocumentCount()) === 0) {
    await seed({ demo: process.env.SEED_DEMO !== 'false' });
  }
}

module.exports = async (req, res) => {
  try {
    if (!ready || mongoose.connection.readyState === 0) {
      ready = start().catch(err => { ready = null; throw err; });
    }
    await ready;
  } catch (err) {
    console.error('Startup failed:', err.message);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ message: 'The server cannot reach its database right now. Please try again shortly.' }));
  }

  // Hold the response until live-update events are saved: a serverless
  // function may be frozen as soon as its response is sent.
  const end = res.end;
  res.end = function (...args) {
    realtime.flush().finally(() => end.apply(res, args));
    return res;
  };
  return app(req, res);
};
