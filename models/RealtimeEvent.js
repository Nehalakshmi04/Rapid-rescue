const mongoose = require('mongoose');

// Outbox of live events for clients that cannot keep a Socket.IO connection open
// (serverless hosting such as Vercel). Clients poll /api/realtime/poll for the
// rooms they belong to. Events expire after 10 minutes.
const realtimeEventSchema = new mongoose.Schema({
  room: { type: String, required: true },
  event: { type: String, required: true },
  payload: mongoose.Schema.Types.Mixed,
  createdAt: { type: Date, default: Date.now, expires: 600 }
});

realtimeEventSchema.index({ room: 1, createdAt: 1 });

module.exports = mongoose.model('RealtimeEvent', realtimeEventSchema);
