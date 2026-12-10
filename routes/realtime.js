// Live updates over plain HTTP, for hosts where Socket.IO cannot run (Vercel).
// The browser polls /poll every few seconds; events come from the outbox that
// socket/index.js writes whenever the server emits.
const express = require('express');
const mongoose = require('mongoose');
const RealtimeEvent = require('../models/RealtimeEvent');
const realtime = require('../socket');
const { protect } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');

const router = express.Router();
router.use(protect);

// GET /api/realtime/poll?since=<ISO time>&watch=<requestId,requestId>
router.get('/poll', asyncHandler(async (req, res) => {
  const me = { id: req.user._id.toString(), role: req.user.userType };
  const rooms = [realtime.userRoom(me.id)];
  if (me.role === 'admin') rooms.push(realtime.ADMIN_ROOM);

  const watch = String(req.query.watch || '').split(',').filter(id => mongoose.isValidObjectId(id)).slice(0, 10);
  const allowed = await Promise.all(watch.map(id => realtime.canWatch(me, id).catch(() => false)));
  watch.forEach((id, i) => { if (allowed[i]) rooms.push(realtime.requestRoom(id)); });

  const now = new Date();
  // Look back a little further than asked: writes from parallel instances can
  // land slightly out of order. The client drops events it has already seen.
  let since = new Date(String(req.query.since || ''));
  if (Number.isNaN(since.getTime())) since = now;
  since = new Date(Math.max(since.getTime() - 5000, now.getTime() - 120000));

  const events = await RealtimeEvent.find({ room: { $in: rooms }, createdAt: { $gt: since } })
    .sort({ createdAt: 1 }).limit(200).lean();

  res.set('Cache-Control', 'no-store');
  res.json({
    now,
    events: events.map(e => ({ id: e._id, room: e.room, event: e.event, payload: e.payload }))
  });
}));

// POST /api/realtime/location  { latitude, longitude, heading, speed }  (volunteers)
router.post('/location', asyncHandler(async (req, res) => {
  if (req.user.userType !== 'volunteer') return res.status(403).json({ message: 'Only volunteers share location.' });
  const ok = await realtime.handleVolunteerLocation(req.user._id.toString(), req.body);
  res.json({ ok });
}));

module.exports = router;
