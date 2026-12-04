const geolib = require('geolib');
const EmergencyRequest = require('../models/EmergencyRequest');
const User = require('../models/User');
const config = require('../config');
const { asyncHandler, HttpError } = require('../middleware/error');
const { sendPushNotification, sendEmergencyNotification } = require('../services/notificationService');
const realtime = require('../socket');

const PUBLIC_USER = 'name phoneNumber userType';
const PUBLIC_VOLUNTEER = 'name phoneNumber vehicleType rating ratingCount completedRequests location domains';

async function loadRequest(id) {
  const request = await EmergencyRequest.findById(id)
    .populate('user', PUBLIC_USER)
    .populate('assignedTo', PUBLIC_VOLUNTEER);
  if (!request) throw new HttpError(404, 'Request not found.');
  return request;
}

function idOf(ref) {
  if (!ref) return null;
  return (ref._id || ref).toString();
}

// Sends the latest version of a request to everyone who should see it.
async function broadcast(requestId, event = 'request:updated') {
  const request = await loadRequest(requestId);
  const payload = request.toObject();
  realtime.emitToRequest(request._id, event, payload);
  realtime.emitToUser(idOf(request.user), event, payload);
  if (request.assignedTo) realtime.emitToUser(idOf(request.assignedTo), event, payload);
  realtime.emitToAdmins(event, payload);
  return request;
}

// Finds nearby volunteers, records them on the request and alerts them.
async function runMatching(request, radius) {
  if (radius) request.searchRadius = radius;
  const matches = await request.findNearbyVolunteers(request.searchRadius);
  request.notifiedVolunteers = matches.map(m => ({ volunteer: m.volunteer._id, distance: m.distance }));
  request.addTimeline('matching', null, matches.length
    ? `${matches.length} volunteer(s) alerted within ${(request.searchRadius / 1000).toFixed(0)} km`
    : `No available volunteer within ${(request.searchRadius / 1000).toFixed(0)} km yet`);
  await request.save();

  const populated = await loadRequest(request._id);
  matches.forEach(({ volunteer, distance }) =>
    realtime.emitToUser(volunteer._id, 'request:new', { ...populated.toObject(), distance }));
  await sendEmergencyNotification(request, matches);
  return matches;
}

function canView(user, request) {
  if (user.userType === 'admin') return true;
  if (idOf(request.user) === user._id.toString()) return true;
  if (idOf(request.assignedTo) === user._id.toString()) return true;
  return user.userType === 'volunteer' && request.status === 'pending';
}

function withDistance(request, from) {
  const obj = request.toObject ? request.toObject() : request;
  if (from && from.latitude != null) {
    obj.distance = geolib.getDistance(from, request.location);
  }
  return obj;
}

// POST /api/requests
exports.create = asyncHandler(async (req, res) => {
  const existing = await EmergencyRequest.findOne({
    user: req.user._id, status: { $in: EmergencyRequest.OPEN_STATUSES }
  });
  if (existing) {
    return res.status(409).json({ message: 'You already have an active request.', requestId: existing._id });
  }

  const { domain, severity, description, address, contactPhone, peopleAffected } = req.body;
  const latitude = Number(req.body.latitude);
  const longitude = Number(req.body.longitude);

  const request = new EmergencyRequest({
    user: req.user._id,
    domain,
    severity,
    description,
    contactPhone: contactPhone || req.user.phoneNumber,
    peopleAffected: Number(peopleAffected) || 1,
    location: { latitude, longitude, address },
    emergencyContacts: req.user.emergencyContacts,
    searchRadius: config.matchRadiusMeters
  });
  request.addTimeline('pending', req.user._id, 'Request raised');
  await request.save();

  const matches = await runMatching(request);
  const populated = await broadcast(request._id, 'request:created');
  res.status(201).json({ request: populated, matched: matches.length });
});

// GET /api/requests/mine
exports.mine = asyncHandler(async (req, res) => {
  const items = await EmergencyRequest.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .populate('assignedTo', PUBLIC_VOLUNTEER)
    .limit(50);
  res.json({ items });
});

// GET /api/requests/nearby?radius=  (volunteer feed of open requests)
exports.nearby = asyncHandler(async (req, res) => {
  const me = req.user;
  if (!me.geo || !me.location || me.location.latitude == null) {
    return res.json({ items: [], message: 'Share your location to see nearby requests.' });
  }
  const radius = Math.min(Number(req.query.radius) || config.matchRadiusMeters * 2, 100000);
  const items = await EmergencyRequest.find({
    status: 'pending',
    user: { $ne: me._id },
    declinedBy: { $ne: me._id },
    geo: { $near: { $geometry: me.geo, $maxDistance: radius } }
  }).populate('user', PUBLIC_USER).limit(50);

  res.json({ items: items.map(r => withDistance(r, me.location)) });
});

// GET /api/requests/active  (volunteer's current mission)
exports.active = asyncHandler(async (req, res) => {
  const request = await EmergencyRequest.findOne({
    assignedTo: req.user._id, status: { $in: ['accepted', 'inProgress', 'escalated'] }
  }).populate('user', PUBLIC_USER).populate('assignedTo', PUBLIC_VOLUNTEER);
  res.json({ request: request ? withDistance(request, req.user.location) : null });
});

// GET /api/requests/history  (volunteer's past missions)
exports.history = asyncHandler(async (req, res) => {
  const items = await EmergencyRequest.find({
    assignedTo: req.user._id, status: { $in: ['completed', 'cancelled'] }
  }).sort({ updatedAt: -1 }).populate('user', 'name').limit(50);
  res.json({ items });
});

// GET /api/requests/:id
exports.getOne = asyncHandler(async (req, res) => {
  const request = await loadRequest(req.params.id);
  if (!canView(req.user, request)) throw new HttpError(403, 'You cannot view this request.');
  res.json({ request: withDistance(request, req.user.location) });
});

// POST /api/requests/:id/accept
exports.accept = asyncHandler(async (req, res) => {
  const me = req.user;
  if (me.activeRequest) throw new HttpError(409, 'Finish your current mission before accepting another.');

  // Atomic: only one volunteer can win a pending request.
  const request = await EmergencyRequest.findOneAndUpdate(
    { _id: req.params.id, status: 'pending', user: { $ne: me._id } },
    {
      status: 'accepted',
      assignedTo: me._id,
      responseTime: new Date(),
      volunteerLocation: me.location && me.location.latitude != null
        ? { latitude: me.location.latitude, longitude: me.location.longitude, updatedAt: new Date() }
        : undefined,
      $push: { timeline: { status: 'accepted', by: me._id, note: `${me.name} accepted and is on the way`, at: new Date() } }
    },
    { new: true }
  );
  if (!request) throw new HttpError(409, 'Another volunteer already took this request, or it was closed.');

  me.activeRequest = request._id;
  await me.save();

  await sendPushNotification(request.user, 'emergency', 'A volunteer is on the way',
    `${me.name} accepted your request.`, { requestId: request._id }, 'high');
  (request.notifiedVolunteers || [])
    .filter(n => n.volunteer.toString() !== me._id.toString())
    .forEach(n => realtime.emitToUser(n.volunteer, 'request:taken', { requestId: request._id }));

  const populated = await broadcast(request._id);
  res.json({ request: populated });
});

// POST /api/requests/:id/decline  (hide it from my feed)
exports.decline = asyncHandler(async (req, res) => {
  await EmergencyRequest.updateOne({ _id: req.params.id }, { $addToSet: { declinedBy: req.user._id } });
  res.json({ ok: true });
});

async function assertAssigned(req) {
  const request = await EmergencyRequest.findById(req.params.id);
  if (!request) throw new HttpError(404, 'Request not found.');
  const isAdmin = req.user.userType === 'admin';
  if (!isAdmin && idOf(request.assignedTo) !== req.user._id.toString()) {
    throw new HttpError(403, 'Only the assigned volunteer can update this request.');
  }
  return request;
}

async function freeVolunteer(volunteerId, completed) {
  if (!volunteerId) return;
  const update = { activeRequest: null };
  if (completed) update.$inc = { completedRequests: 1 };
  await User.updateOne({ _id: volunteerId }, update);
}

// POST /api/requests/:id/arrive
exports.arrive = asyncHandler(async (req, res) => {
  const request = await assertAssigned(req);
  if (request.status !== 'accepted') throw new HttpError(409, 'This request is not waiting for arrival.');
  request.status = 'inProgress';
  request.addTimeline('inProgress', req.user._id, 'Volunteer arrived on scene');
  await request.save();
  await sendPushNotification(request.user, 'emergency', 'Your volunteer has arrived', 'Help is with you now.', { requestId: request._id }, 'high');
  res.json({ request: await broadcast(request._id) });
});

// POST /api/requests/:id/complete
exports.complete = asyncHandler(async (req, res) => {
  const request = await assertAssigned(req);
  if (!['accepted', 'inProgress', 'escalated'].includes(request.status)) throw new HttpError(409, 'This request is already closed.');
  request.status = 'completed';
  request.completionTime = new Date();
  request.addTimeline('completed', req.user._id, req.body.note || 'Marked as resolved');
  await request.save();
  await freeVolunteer(request.assignedTo, true);
  await sendPushNotification(request.user, 'emergency', 'Request resolved', 'Please rate the help you received.', { requestId: request._id });
  res.json({ request: await broadcast(request._id) });
});

// POST /api/requests/:id/release  (volunteer can no longer help; request goes back to the pool)
exports.release = asyncHandler(async (req, res) => {
  const request = await assertAssigned(req);
  if (!['accepted', 'inProgress'].includes(request.status)) throw new HttpError(409, 'This request cannot be released.');
  const volunteerId = request.assignedTo;
  request.status = 'pending';
  request.assignedTo = undefined;
  request.responseTime = undefined;
  request.volunteerLocation = undefined;
  request.declinedBy.addToSet(volunteerId);
  request.addTimeline('pending', req.user._id, req.body.reason ? `Volunteer released: ${req.body.reason}` : 'Volunteer released the request; finding someone else');
  await request.save();
  await freeVolunteer(volunteerId, false);
  await runMatching(request);
  res.json({ request: await broadcast(request._id) });
});

// POST /api/requests/:id/cancel  (requester or admin)
exports.cancel = asyncHandler(async (req, res) => {
  const request = await EmergencyRequest.findById(req.params.id);
  if (!request) throw new HttpError(404, 'Request not found.');
  const isOwner = idOf(request.user) === req.user._id.toString();
  if (!isOwner && req.user.userType !== 'admin') throw new HttpError(403, 'You cannot cancel this request.');
  if (!EmergencyRequest.OPEN_STATUSES.includes(request.status)) throw new HttpError(409, 'This request is already closed.');

  request.status = 'cancelled';
  request.cancelReason = req.body.reason;
  request.addTimeline('cancelled', req.user._id, req.body.reason || (isOwner ? 'Cancelled by requester' : 'Cancelled by admin'));
  await request.save();
  if (request.assignedTo) {
    await freeVolunteer(request.assignedTo, false);
    await sendPushNotification(request.assignedTo, 'emergency', 'Request cancelled', 'The requester no longer needs help.', { requestId: request._id });
  }
  res.json({ request: await broadcast(request._id) });
});

// POST /api/requests/:id/rematch  { radius }  (requester or admin widens the search)
exports.rematch = asyncHandler(async (req, res) => {
  const request = await EmergencyRequest.findById(req.params.id);
  if (!request) throw new HttpError(404, 'Request not found.');
  const isOwner = idOf(request.user) === req.user._id.toString();
  if (!isOwner && req.user.userType !== 'admin') throw new HttpError(403, 'Not allowed.');
  if (request.status !== 'pending') throw new HttpError(409, 'Only waiting requests can be re-matched.');
  const radius = Math.min(Number(req.body.radius) || request.searchRadius * 2, 100000);
  const matches = await runMatching(request, radius);
  res.json({ request: await broadcast(request._id), matched: matches.length });
});

// POST /api/requests/:id/feedback  { rating, comment }
exports.feedback = asyncHandler(async (req, res) => {
  const request = await EmergencyRequest.findById(req.params.id);
  if (!request) throw new HttpError(404, 'Request not found.');
  if (idOf(request.user) !== req.user._id.toString()) throw new HttpError(403, 'Only the requester can rate.');
  if (request.status !== 'completed') throw new HttpError(409, 'You can rate once the request is resolved.');
  if (request.feedback && request.feedback.rating) throw new HttpError(409, 'You already rated this request.');
  const rating = Math.max(1, Math.min(5, Number(req.body.rating)));
  if (!rating) throw new HttpError(400, 'Rating must be 1 to 5.');

  request.feedback = { rating, comment: req.body.comment };
  await request.save();

  if (request.assignedTo) {
    const volunteer = await User.findById(request.assignedTo);
    if (volunteer) {
      volunteer.rating = (volunteer.rating * volunteer.ratingCount + rating) / (volunteer.ratingCount + 1);
      volunteer.ratingCount += 1;
      await volunteer.save();
      await sendPushNotification(volunteer, 'review', `You received ${rating} star${rating > 1 ? 's' : ''}`,
        req.body.comment || 'Thank you for helping.', { requestId: request._id });
    }
  }
  res.json({ request: await broadcast(request._id) });
});

exports.broadcast = broadcast;
exports.runMatching = runMatching;
exports.loadRequest = loadRequest;
exports.freeVolunteer = freeVolunteer;
