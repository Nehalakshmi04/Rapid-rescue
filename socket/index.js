const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const EmergencyRequest = require('../models/EmergencyRequest');

let io = null;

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

    // Requester, assigned volunteer and admins may watch a request.
    socket.on('request:watch', async (requestId, ack) => {
      try {
        const request = await EmergencyRequest.findById(requestId).select('user assignedTo');
        if (!request) throw new Error('not found');
        const allowed = role === 'admin'
          || request.user.toString() === id
          || (request.assignedTo && request.assignedTo.toString() === id)
          || role === 'volunteer';
        if (!allowed) throw new Error('forbidden');
        socket.join(requestRoom(requestId));
        if (ack) ack({ ok: true });
      } catch (err) {
        if (ack) ack({ ok: false, message: err.message });
      }
    });

    socket.on('request:unwatch', requestId => socket.leave(requestRoom(requestId)));

    // Volunteers stream their GPS position. It is saved to their profile (for
    // matching) and, when on a mission, to the request and to everyone watching it.
    socket.on('volunteer:location', async (data = {}) => {
      if (role !== 'volunteer') return;
      const latitude = Number(data.latitude);
      const longitude = Number(data.longitude);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;
      try {
        const user = await User.findById(id);
        if (!user) return;
        user.setLocation(latitude, longitude);
        await user.save();

        const payload = { volunteerId: id, latitude, longitude, heading: data.heading ?? null, speed: data.speed ?? null, at: new Date() };
        io.to(ADMIN_ROOM).emit('volunteer:location', payload);

        if (user.activeRequest) {
          await EmergencyRequest.updateOne(
            { _id: user.activeRequest },
            { volunteerLocation: { latitude, longitude, updatedAt: new Date() } }
          );
          io.to(requestRoom(user.activeRequest.toString())).emit('volunteer:location', {
            ...payload,
            requestId: user.activeRequest.toString()
          });
        }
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
  if (io) io.to(userRoom(userId.toString())).emit(event, payload);
}

function emitToRequest(requestId, event, payload) {
  if (io) io.to(requestRoom(requestId.toString())).emit(event, payload);
}

function emitToAdmins(event, payload) {
  if (io) io.to(ADMIN_ROOM).emit(event, payload);
}

module.exports = { init, emitToUser, emitToRequest, emitToAdmins };
