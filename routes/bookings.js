const express = require('express');
const Booking = require('../models/Booking');
const realtime = require('../socket');
const { protect, optionalAuth, requireRole } = require('../middleware/auth');
const { asyncHandler, HttpError } = require('../middleware/error');
const { sendPushNotification } = require('../services/notificationService');

const router = express.Router();
const clean = v => (v == null ? undefined : String(v).trim() || undefined);

// POST /api/bookings  (guests allowed; signed-in users get it in "My bookings")
router.post('/', optionalAuth, asyncHandler(async (req, res) => {
  const b = req.body || {};
  if (!Booking.KINDS.includes(b.kind)) throw new HttpError(400, 'Unknown booking type.');
  const name = clean(b.name) || (req.user && req.user.name);
  const phone = clean(b.phone) || (req.user && req.user.phoneNumber);
  if (!name || !phone) throw new HttpError(400, 'Please give your name and phone number.');
  if (b.kind === 'contactMessage' && !clean(b.notes)) throw new HttpError(400, 'Please write your message.');
  if (!['providerApplication', 'contactMessage'].includes(b.kind) && (!clean(b.date) || !clean(b.time))) {
    throw new HttpError(400, 'Please choose a date and a time.');
  }

  const booking = await Booking.create({
    kind: b.kind,
    user: req.user ? req.user._id : undefined,
    provider: b.provider && typeof b.provider === 'object'
      ? { id: clean(b.provider.id), name: clean(b.provider.name), specialty: clean(b.provider.specialty) }
      : undefined,
    service: clean(b.service),
    date: clean(b.date),
    time: clean(b.time),
    name,
    email: clean(b.email) || (req.user && req.user.email),
    phone,
    notes: clean(b.notes),
    petName: clean(b.petName),
    petType: clean(b.petType),
    price: clean(b.price)
  });

  realtime.emitToAdmins('booking:created', booking);
  if (req.user) {
    await sendPushNotification(req.user, 'appointment',
      b.kind === 'providerApplication' ? 'Application received' : b.kind === 'contactMessage' ? 'Message received' : 'Booking received',
      b.kind === 'providerApplication' ? 'Our team will review your application and contact you.'
        : b.kind === 'contactMessage' ? 'Thanks for writing to us. Our team will get back to you.'
        : `${booking.service || booking.provider?.name || 'Your booking'} on ${booking.date} at ${booking.time}. We will confirm shortly.`,
      { bookingId: booking._id }, 'low').catch(() => {});
  }
  res.status(201).json({ booking });
}));

// GET /api/bookings/mine
router.get('/mine', protect, asyncHandler(async (req, res) => {
  const items = await Booking.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
  res.json({ items });
}));

// POST /api/bookings/:id/cancel  (owner)
router.post('/:id/cancel', protect, asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id });
  if (!booking) throw new HttpError(404, 'Booking not found.');
  if (!['pending', 'confirmed'].includes(booking.status)) throw new HttpError(400, 'This booking can no longer be cancelled.');
  booking.status = 'cancelled';
  await booking.save();
  realtime.emitToAdmins('booking:updated', booking);
  res.json({ booking });
}));

// Admin: GET /api/bookings?status=&kind=
router.get('/', protect, requireRole('admin'), asyncHandler(async (req, res) => {
  const filter = {};
  if (Booking.STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (Booking.KINDS.includes(req.query.kind)) filter.kind = req.query.kind;
  const items = await Booking.find(filter).sort({ createdAt: -1 }).limit(200).populate('user', 'name email phoneNumber');
  res.json({ items });
}));

// Admin: POST /api/bookings/:id/status  { status, note }
router.post('/:id/status', protect, requireRole('admin'), asyncHandler(async (req, res) => {
  const { status, note } = req.body || {};
  if (!Booking.STATUSES.includes(status)) throw new HttpError(400, 'Unknown status.');
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new HttpError(404, 'Booking not found.');
  booking.status = status;
  if (note !== undefined) booking.adminNote = clean(note);
  await booking.save();
  if (booking.user) {
    await sendPushNotification(booking.user, 'appointment', `Booking ${status}`,
      `${booking.service || booking.provider?.name || 'Your booking'}${booking.date ? ` on ${booking.date} at ${booking.time}` : ''} is now ${status}.${booking.adminNote ? ` ${booking.adminNote}` : ''}`,
      { bookingId: booking._id }, status === 'confirmed' ? 'medium' : 'low').catch(() => {});
  }
  realtime.emitToAdmins('booking:updated', booking);
  res.json({ booking });
}));

module.exports = router;
