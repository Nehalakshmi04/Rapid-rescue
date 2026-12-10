const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');

function signToken(user) {
  return jwt.sign({ id: user._id.toString(), role: user.userType }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn
  });
}

// Verifies the Bearer token and loads the user onto req.user.
async function protect(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: 'Please log in to continue.' });

    const payload = jwt.verify(token, config.jwtSecret);
    const user = await User.findById(payload.id);
    if (!user) return res.status(401).json({ message: 'Account no longer exists.' });
    if (user.isBlocked) return res.status(403).json({ message: 'This account has been blocked. Contact support.' });

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Session expired. Please log in again.' });
  }
}

// Usage: requireRole('admin') or requireRole('volunteer', 'admin')
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.userType)) {
      return res.status(403).json({ message: 'You do not have permission to do this.' });
    }
    next();
  };
}

// Volunteers must be approved by an admin before responding to requests.
function requireVerified(req, res, next) {
  if (req.user.userType === 'admin' || req.user.isVerified) return next();
  return res.status(403).json({ message: 'Your volunteer account is awaiting admin approval.' });
}

// Loads req.user when a valid token is sent, but lets guests through.
async function optionalAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (token) {
      const payload = jwt.verify(token, config.jwtSecret);
      const user = await User.findById(payload.id);
      if (user && !user.isBlocked) req.user = user;
    }
  } catch (err) {
    // Invalid or expired token: continue as a guest.
  }
  next();
}

module.exports = { protect, optionalAuth, requireRole, requireVerified, signToken };
