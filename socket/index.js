const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const EmergencyRequest = require('../models/EmergencyRequest');
const RealtimeEvent = require('../models/RealtimeEvent');

let io = null;

// On serverless hosts (Vercel) clients cannot hold a Socket.IO connection, so
// every event is also written to a short-lived MongoDB outbox that clients poll
// (see routes/realtime.js). Socket.IO keeps working when it is available.
const outboxEnabled = Boolean(process.env.VERCEL) || process.env.REALTIME_POLLING === 'true';
const pending = new Set();

function toOutbox(room, event, payload) {
  if (!outboxEnabled) return;
  const p = RealtimeEvent.create({ room, event, payload: JSON.parse(JSON.stringify(payload ?? null)) })
    .catch(err => console.error('realtime outbox write failed', err.message))
    .finally(() => pending.delete(p));
  pending.add(p);
}

function emitRoom(room, event, payload) {
  if (io) io.to(room).emit(event, payload);
  toOutbox(room, event, payload);
}

// Resolves once every outbox write started so far has finished.
function flush() {
  return Promise.all([...pending]);
}

// Requester, assigned volunteer, volunteers and admins may watch a request.
async function canWatch(user, requestId) {
  const request = await EmergencyRequest.findById(requestId).select('user assignedTo');
  if (!request) return false;
  return user.role === 'admin'
    || user.role === 'volunteer'
    || request.user.toString() === user.id
    || (request.assignedTo && request.assignedTo.toString() === user.id);
}

// Volunteers stream their GPS position. It is saved to their profile (for
// matching) and, when on a mission, to the request and to everyone watching it.
async function handleVolunteerLocation(id, data = {}) {
  const latitude = Number(data.latitude);
  const longitude = Number(data.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return false;
  const user = await User.findById(id);
  if (!user || user.userType !== 'volunteer') return false;
  user.setLocation(latitude, longitude);
  await user.save();

  const payload = { volunteerId: id, latitude, longitude, heading: data.heading ?? null, speed: data.speed ?? null, at: new Date() };
  emitRoom(ADMIN_ROOM, 'volunteer:location', payload);

  if (user.activeRequest) {
    await EmergencyRequest.updateOne(
      { _id: user.activeRequest },
      { volunteerLocation: { latitude, longitude, updatedAt: new Date() } }
    );
    emitRoom(requestRoom(user.activeRequest.toString()), 'volunteer:location', {
      ...payload,
      requestId: user.activeRequest.toString()
    });
  }
  return true;
}

// Room names
const userRoom = id => `user:${id}`;
const requestRoom = id => `request:${id}`;
const ADMIN_ROOM = 'role:admin';

function init(server) {
  io = new Server(server, {
    cors: { origin: config.clientUrl === '*' ? true : config.clientUrl, methods: ['GET', 'POST'] }
  });

  // Every socket must present a valid JWT.
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth && socket.handshake.auth.token;
      const payload = jwt.verify(token, config.jwtSecret);
      const user = await User.findById(payload.id);
      if (!user || user.isBlocked) return next(new Error('unauthorized'));
      socket.user = { id: user._id.toString(), role: user.userType, name: user.name };
      next();
    } catch (err) {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', socket => {
    const { id, role } = socket.user;
    socket.join(userRoom(id));
    if (role === 'admin') socket.join(ADMIN_ROOM);

    socket.on('request:watch', async (requestId, ack) => {
      try {
        if (!(await canWatch(socket.user, requestId))) throw new Error('forbidden');
        socket.join(requestRoom(requestId));
        if (ack) ack({ ok: true });
      } catch (err) {
        if (ack) ack({ ok: false, message: err.message });
      }
    });

    socket.on('request:unwatch', requestId => socket.leave(requestRoom(requestId)));

    socket.on('volunteer:location', async (data = {}) => {
      if (role !== 'volunteer') return;
      try {
        await handleVolunteerLocation(id, data);
      } catch (err) {
        console.error('location update failed', err.message);
      }
    });

    // Legacy event names from the original server, kept for compatibility.
    socket.on('join-room', roomId => socket.join(String(roomId)));
    socket.on('location-update', data => data && io.to(String(data.roomId)).emit('location-update', data));
  });

  return io;
}

function emitToUser(userId, event, payload) {
  emitRoom(userRoom(userId.toString()), event, payload);
}

function emitToRequest(requestId, event, payload) {
  emitRoom(requestRoom(requestId.toString()), event, payload);
}

function emitToAdmins(event, payload) {
  emitRoom(ADMIN_ROOM, event, payload);
}

module.exports = {
  init, emitToUser, emitToRequest, emitToAdmins, flush,
  canWatch, handleVolunteerLocation, userRoom, requestRoom, ADMIN_ROOM, outboxEnabled
};
