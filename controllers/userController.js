const User = require('../models/User');
const Notification = require('../models/Notification');
const EmergencyRequest = require('../models/EmergencyRequest');
const { asyncHandler, HttpError } = require('../middleware/error');
const realtime = require('../socket');

// PUT /api/users/me
exports.updateMe = asyncHandler(async (req, res) => {
  const user = req.user;
  const fields = ['name', 'phoneNumber', 'vehicleType', 'emergencyContacts'];
  fields.forEach(f => { if (req.body[f] !== undefined) user[f] = req.body[f]; });

  if (req.body.domains !== undefined && user.userType === 'volunteer') {
    user.domains = req.body.domains.filter(d => User.DOMAINS.includes(d));
  }
  if (req.body.newPassword) {
    const withPass = await User.findById(user._id).select('+password');
    if (!(await withPass.comparePassword(req.body.currentPassword || ''))) {
      throw new HttpError(400, 'Current password is incorrect.');
    }
    if (String(req.body.newPassword).length < 6) throw new HttpError(400, 'New password must be at least 6 characters.');
    withPass.password = req.body.newPassword;
    await withPass.save();
  }
  await user.save();
  res.json({ user: user.toPublicJSON() });
});

// PUT /api/users/me/location  { latitude, longitude }
exports.updateLocation = asyncHandler(async (req, res) => {
  const latitude = Number(req.body.latitude);
  const longitude = Number(req.body.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) throw new HttpError(400, 'Invalid coordinates.');
  req.user.setLocation(latitude, longitude);
  await req.user.save();
  res.json({ location: req.user.location });
});

// PUT /api/users/me/availability  { isAvailable, latitude?, longitude? }
exports.updateAvailability = asyncHandler(async (req, res) => {
  const user = req.user;
  if (user.userType !== 'volunteer') throw new HttpError(403, 'Only volunteers have availability.');
  const isAvailable = Boolean(req.body.isAvailable);
  if (isAvailable && !user.isVerified) throw new HttpError(403, 'Your account is awaiting admin approval.');

  const latitude = Number(req.body.latitude);
  const longitude = Number(req.body.longitude);
  if (Number.isFinite(latitude) && Number.isFinite(longitude) && req.body.latitude !== undefined) {
    user.setLocation(latitude, longitude);
  }
  if (isAvailable && !user.geo) throw new HttpError(400, 'Allow location access so we can match you with nearby requests.');

  user.isAvailable = isAvailable;
  await user.save();
  realtime.emitToAdmins('admin:volunteer-availability', {
    volunteerId: user._id, isAvailable, location: user.location, name: user.name
  });
  res.json({ user: user.toPublicJSON() });
});

// GET /api/users/me/stats
exports.myStats = asyncHandler(async (req, res) => {
  const user = req.user;
  if (user.userType === 'volunteer') {
    const [completed, active] = await Promise.all([
      EmergencyRequest.countDocuments({ assignedTo: user._id, status: 'completed' }),
      EmergencyRequest.countDocuments({ assignedTo: user._id, status: { $in: ['accepted', 'inProgress'] } })
    ]);
    const rated = await EmergencyRequest.find({ assignedTo: user._id, 'feedback.rating': { $gt: 0 } }).select('feedback responseTime createdAt');
    const avgRating = rated.length ? rated.reduce((s, r) => s + r.feedback.rating, 0) / rated.length : 0;
    const withResponse = await EmergencyRequest.find({ assignedTo: user._id, responseTime: { $ne: null } }).select('responseTime createdAt');
    const avgResponseSec = withResponse.length
      ? withResponse.reduce((s, r) => s + (r.responseTime - r.createdAt) / 1000, 0) / withResponse.length
      : null;
    return res.json({ completed, active, avgRating, ratingCount: rated.length, avgResponseSec });
  }
  const [total, open] = await Promise.all([
    EmergencyRequest.countDocuments({ user: user._id }),
    EmergencyRequest.countDocuments({ user: user._id, status: { $in: EmergencyRequest.OPEN_STATUSES } })
  ]);
  res.json({ total, open });
});

// GET /api/users/me/notifications
exports.notifications = asyncHandler(async (req, res) => {
  const items = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
  const unread = await Notification.countDocuments({ user: req.user._id, isRead: false });
  res.json({ items, unread });
});

// PUT /api/users/me/notifications/read
exports.markNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  res.json({ ok: true });
});
