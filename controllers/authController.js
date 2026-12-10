const User = require('../models/User');
const crypto = require('crypto');
const Document = require('../models/Document');
const FileBlob = require('../models/FileBlob');
const { signToken } = require('../middleware/auth');
const { asyncHandler, HttpError } = require('../middleware/error');
const realtime = require('../socket');

const PUBLIC_ROLES = { helpseeker: 'helpSeeker', helpSeeker: 'helpSeeker', volunteer: 'volunteer' };

function parseList(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    return String(value).split(',').map(s => s.trim()).filter(Boolean);
  }
}

// POST /api/auth/register  (multipart: optional idProof file for volunteers)
exports.register = asyncHandler(async (req, res) => {
  const { name, email, phoneNumber, password, vehicleType } = req.body;
  const userType = PUBLIC_ROLES[req.body.userType || 'helpSeeker'];
  if (!userType) throw new HttpError(400, 'Choose either a help seeker or volunteer account.');

  const domains = parseList(req.body.domains).filter(d => User.DOMAINS.includes(d));
  const isVolunteer = userType === 'volunteer';
  if (isVolunteer && !req.file) throw new HttpError(400, 'Volunteers must upload an ID proof for verification.');
  if (isVolunteer && domains.length === 0) throw new HttpError(400, 'Pick at least one kind of emergency you can help with.');

  const user = new User({
    name, email, phoneNumber, password, userType,
    domains: isVolunteer ? domains : [],
    vehicleType: isVolunteer ? vehicleType : undefined,
    isVerified: !isVolunteer,
    verificationStatus: isVolunteer ? 'pending' : 'notRequired'
  });
  const lat = Number(req.body.latitude);
  const lng = Number(req.body.longitude);
  if (Number.isFinite(lat) && Number.isFinite(lng) && req.body.latitude !== undefined) user.setLocation(lat, lng);
  await user.save();

  if (req.file) {
    const blob = await FileBlob.create({
      key: crypto.randomBytes(16).toString('hex'),
      name: req.file.originalname,
      contentType: req.file.mimetype,
      size: req.file.size,
      data: req.file.buffer
    });
    const doc = await Document.create({
      user: user._id,
      type: 'idProof',
      documentName: req.file.originalname,
      documentUrl: `/api/files/${blob._id}?k=${blob.key}`
    });
    user.verificationDocuments.push(doc._id);
    await user.save();
  }

  if (isVolunteer) {
    realtime.emitToAdmins('admin:volunteer-pending', { id: user._id, name: user.name });
  }

  res.status(201).json({ token: signToken(user), user: user.toPublicJSON() });
});

// POST /api/auth/login  { identifier (email or phone), password }
exports.login = asyncHandler(async (req, res) => {
  const identifier = String(req.body.identifier || req.body.email || req.body.phoneNumber || '').trim();
  const { password } = req.body;
  if (!identifier || !password) throw new HttpError(400, 'Enter your email or phone and your password.');

  const user = await User.findOne({
    $or: [{ email: identifier.toLowerCase() }, { phoneNumber: identifier }]
  }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw new HttpError(401, 'Incorrect email/phone or password.');
  }
  if (user.isBlocked) throw new HttpError(403, 'This account has been blocked. Contact support.');

  user.lastLoginAt = new Date();
  await user.save();
  res.json({ token: signToken(user), user: user.toPublicJSON() });
});

// GET /api/auth/me
exports.me = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toPublicJSON() });
});
