const mongoose = require('mongoose');
const geolib = require('geolib');

const DOMAINS = ['accident', 'elderly', 'womenSafety', 'fire', 'medical', 'other'];
const STATUSES = ['pending', 'accepted', 'inProgress', 'completed', 'cancelled', 'escalated'];

const emergencyRequestSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  domain: {
    type: String,
    enum: DOMAINS,
    required: true
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high'],
    required: true
  },
  description: String,
  contactPhone: String,
  peopleAffected: {
    type: Number,
    default: 1
  },
  location: {
    latitude: {
      type: Number,
      required: true
    },
    longitude: {
      type: Number,
      required: true
    },
    address: String
  },
  geo: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number] } // [lng, lat]
  },
  // Lifecycle: pending -> accepted (volunteer on the way) -> inProgress (on scene)
  //            -> completed. cancelled / escalated can happen from any open state.
  status: {
    type: String,
    enum: STATUSES,
    default: 'pending'
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  // Volunteers alerted by the matching step, nearest first.
  notifiedVolunteers: [{
    volunteer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    distance: Number // metres
  }],
  declinedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  searchRadius: {
    type: Number,
    default: 10000
  },
  // Latest position of the assigned volunteer, for tracking.
  volunteerLocation: {
    latitude: Number,
    longitude: Number,
    updatedAt: Date
  },
  timeline: [{
    status: String,
    note: String,
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    at: { type: Date, default: Date.now }
  }],
  escalationInfo: {
    type: {
      type: String,
      enum: ['hospital', 'police', 'fire', 'ambulance']
    },
    contact: String,
    reason: String
  },
  priority: {
    type: Number,
    default: 0
  },
  responseTime: {
    type: Date
  },
  completionTime: {
    type: Date
  },
  cancelReason: String,
  feedback: {
    rating: {
      type: Number,
      min: 0,
      max: 5
    },
    comment: String
  },
  emergencyContacts: [{
    name: String,
    relationship: String,
    phone: String
  }]
}, { timestamps: true });

emergencyRequestSchema.index({ geo: '2dsphere' });
emergencyRequestSchema.index({ status: 1, createdAt: -1 });

// Calculate priority based on severity and domain, and keep geo in sync.
emergencyRequestSchema.pre('save', function(next) {
  const priorities = {
    high: 3,
    medium: 2,
    low: 1
  };

  this.priority = priorities[this.severity];

  if (this.domain === 'medical' || this.domain === 'fire') {
    this.priority += 2;
  }

  if (this.isModified('location') && this.location) {
    this.geo = { type: 'Point', coordinates: [this.location.longitude, this.location.latitude] };
  }

  next();
});

// Find nearby volunteers, nearest first. Uses the MongoDB 2dsphere index.
// Only verified, available, unblocked volunteers who are not busy and who have
// the matching skill (or no skills listed) are returned.
emergencyRequestSchema.methods.findNearbyVolunteers = async function(radius = this.searchRadius || 10000, limit = 20) {
  const User = this.model('User');
  const query = {
    userType: 'volunteer',
    isVerified: true,
    isBlocked: false,
    isAvailable: true,
    activeRequest: null,
    _id: { $nin: this.declinedBy || [] },
    geo: {
      $near: {
        $geometry: { type: 'Point', coordinates: [this.location.longitude, this.location.latitude] },
        $maxDistance: radius
      }
    }
  };
  if (this.domain !== 'other') {
    query.$or = [{ domains: this.domain }, { domains: { $size: 0 } }];
  }

  const volunteers = await User.find(query).limit(limit);

  return volunteers.map(volunteer => ({
    volunteer,
    distance: geolib.getDistance(
      { latitude: volunteer.location.latitude, longitude: volunteer.location.longitude },
      { latitude: this.location.latitude, longitude: this.location.longitude }
    )
  }));
};

emergencyRequestSchema.methods.addTimeline = function(status, by, note) {
  this.timeline.push({ status, by, note, at: new Date() });
};

emergencyRequestSchema.statics.DOMAINS = DOMAINS;
emergencyRequestSchema.statics.STATUSES = STATUSES;
emergencyRequestSchema.statics.OPEN_STATUSES = ['pending', 'accepted', 'inProgress', 'escalated'];

module.exports = mongoose.model('EmergencyRequest', emergencyRequestSchema);
