const User = require('../models/User');
const Document = require('../models/Document');
const EmergencyRequest = require('../models/EmergencyRequest');
const { asyncHandler, HttpError } = require('../middleware/error');
const { sendPushNotification } = require('../services/notificationService');
const { broadcast, freeVolunteer, runMatching } = require('./requestController');
const realtime = require('../socket');

// GET /api/admin/stats
exports.stats = asyncHandler(async (req, res) => {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [
    users, helpSeekers, volunteers, verifiedVolunteers, availableVolunteers, pendingVolunteers,
    openRequests, pendingRequests, completedRequests, requests24h, byDomain, byStatus, responseAgg
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ userType: 'helpSeeker' }),
    User.countDocuments({ userType: 'volunteer' }),
    User.countDocuments({ userType: 'volunteer', isVerified: true }),
    User.countDocuments({ userType: 'volunteer', isVerified: true, isAvailable: true }),
    User.countDocuments({ userType: 'volunteer', verificationStatus: 'pending' }),
    EmergencyRequest.countDocuments({ status: { $in: EmergencyRequest.OPEN_STATUSES } }),
    EmergencyRequest.countDocuments({ status: 'pending' }),
    EmergencyRequest.countDocuments({ status: 'completed' }),
    EmergencyRequest.countDocuments({ createdAt: { $gte: since } }),
    EmergencyRequest.aggregate([{ $group: { _id: '$domain', count: { $sum: 1 } } }]),
    EmergencyRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    EmergencyRequest.aggregate([
      { $match: { responseTime: { $ne: null } } },
      { $project: { secs: { $divide: [{ $subtract: ['$responseTime', '$createdAt'] }, 1000] } } },
      { $group: { _id: null, avg: { $avg: '$secs' } } }
    ])
  ]);
  res.json({
    users, helpSeekers, volunteers, verifiedVolunteers, availableVolunteers, pendingVolunteers,
    openRequests, pendingRequests, completedRequests, requests24h,
    byDomain: Object.fromEntries(byDomain.map(d => [d._id, d.count])),
    byStatus: Object.fromEntries(byStatus.map(d => [d._id, d.count])),
    avgResponseSec: responseAgg[0] ? Math.round(responseAgg[0].avg) : null
  });
});

// GET /api/admin/users?role=&status=&q=
exports.listUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.role) filter.userType = req.query.role;
  if (req.query.status) filter.verificationStatus = req.query.status;
  if (req.query.q) {
    const rx = new RegExp(String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phoneNumber: rx }];
  }
  const users = await User.find(filter).sort({ createdAt: -1 }).limit(200).populate('verificationDocuments');
  res.json({ items: users.map(u => u.toPublicJSON()) });
});

// GET /api/admin/volunteers/live  (positions for the live map)
exports.liveVolunteers = asyncHandler(async (req, res) => {
  const items = await User.find({ userType: 'volunteer', isVerified: true, 'location.latitude': { $ne: null } })
    .select('name isAvailable activeRequest location domains phoneNumber');
  res.json({ items });
});

// POST /api/admin/users/:id/verify  { approve: boolean, reason? }
exports.verifyVolunteer = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, 'User not found.');
  const approve = Boolean(req.body.approve);
  user.isVerified = approve;
  user.verificationStatus = approve ? 'approved' : 'rejected';
  user.rejectionReason = approve ? undefined : (req.body.reason || 'Documents could not be verified');
  if (!approve) user.isAvailable = false;
  await user.save();
  await Document.updateMany({ user: user._id, status: 'pending' }, {
    status: approve ? 'approved' : 'rejected',
    rejectionReason: approve ? undefined : user.rejectionReason,
    reviewedBy: req.user._id,
    reviewedAt: new Date()
  });
  await sendPushNotification(user, 'verification',
    approve ? 'You are verified!' : 'Verification rejected',
    approve ? 'You can now go online and respond to emergencies.' : user.rejectionReason);
  realtime.emitToUser(user._id, 'account:updated', user.toPublicJSON());
  res.json({ user: user.toPublicJSON() });
});

// POST /api/admin/users/:id/block  { blocked: boolean }
exports.blockUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, 'User not found.');
  if (user._id.equals(req.user._id)) throw new HttpError(400, 'You cannot block yourself.');
  user.isBlocked = Boolean(req.body.blocked);
  if (user.isBlocked) user.isAvailable = false;
  await user.save();
  res.json({ user: user.toPublicJSON() });
});

// GET /api/admin/requests?status=&domain=
exports.listRequests = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status === 'open') filter.status = { $in: EmergencyRequest.OPEN_STATUSES };
  else if (req.query.status) filter.status = req.query.status;
  if (req.query.domain) filter.domain = req.query.domain;
  const items = await EmergencyRequest.find(filter)
    .sort({ priority: -1, createdAt: -1 })
    .populate('user', 'name phoneNumber')
    .populate('assignedTo', 'name phoneNumber')
    .limit(200);
  res.json({ items });
});

// POST /api/admin/requests/:id/assign  { volunteerId }
exports.assign = asyncHandler(async (req, res) => {
  const request = await EmergencyRequest.findById(req.params.id);
  if (!request) throw new HttpError(404, 'Request not found.');
  if (!['pending', 'escalated', 'accepted'].includes(request.status)) throw new HttpError(409, 'This request cannot be reassigned.');
  const volunteer = await User.findOne({ _id: req.body.volunteerId, userType: 'volunteer', isVerified: true, isBlocked: false });
  if (!volunteer) throw new HttpError(404, 'Volunteer not found or not verified.');
  if (volunteer.activeRequest && !volunteer.activeRequest.equals(request._id)) throw new HttpError(409, `${volunteer.name} is busy with another request.`);

  if (request.assignedTo && !request.assignedTo.equals(volunteer._id)) {
    await freeVolunteer(request.assignedTo, false);
    await sendPushNotification(request.assignedTo, 'emergency', 'Request reassigned', 'An admin moved this request to another volunteer.', { requestId: request._id });
  }
  request.assignedTo = volunteer._id;
  request.status = 'accepted';
  request.responseTime = request.responseTime || new Date();
  if (volunteer.location && volunteer.location.latitude != null) {
    request.volunteerLocation = { latitude: volunteer.location.latitude, longitude: volunteer.location.longitude, updatedAt: new Date() };
  }
  request.addTimeline('accepted', req.user._id, `Admin assigned ${volunteer.name}`);
  await request.save();
  volunteer.activeRequest = request._id;
  await volunteer.save();

  await sendPushNotification(volunteer, 'emergency', 'You have been assigned an emergency', 'Open your dashboard for directions.', { requestId: request._id }, 'high');
  await sendPushNotification(request.user, 'emergency', 'A volunteer is on the way', `${volunteer.name} has been assigned to you.`, { requestId: request._id }, 'high');
  res.json({ request: await broadcast(request._id) });
});

// POST /api/admin/requests/:id/escalate  { type, contact, reason }
exports.escalate = asyncHandler(async (req, res) => {
  const request = await EmergencyRequest.findById(req.params.id);
  if (!request) throw new HttpError(404, 'Request not found.');
  if (!EmergencyRequest.OPEN_STATUSES.includes(request.status)) throw new HttpError(409, 'This request is already closed.');
  const { type, contact, reason } = req.body;
  request.escalationInfo = { type, contact, reason };
  request.status = 'escalated';
  request.addTimeline('escalated', req.user._id, `Escalated to ${type}${reason ? `: ${reason}` : ''}`);
  await request.save();
  await sendPushNotification(request.user, 'emergency', 'Request escalated', `Your request was escalated to ${type} services.`, { requestId: request._id }, 'high');
  res.json({ request: await broadcast(request._id) });
});

// POST /api/admin/requests/:id/rematch  { radius }
exports.rematch = asyncHandler(async (req, res) => {
  const request = await EmergencyRequest.findById(req.params.id);
  if (!request) throw new HttpError(404, 'Request not found.');
  if (request.status !== 'pending' && request.status !== 'escalated') throw new HttpError(409, 'Only waiting requests can be re-matched.');
  const matches = await runMatching(request, Math.min(Number(req.body.radius) || request.searchRadius * 2, 100000));
  res.json({ request: await broadcast(request._id), matched: matches.length });
});
