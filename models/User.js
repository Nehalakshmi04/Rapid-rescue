const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Skills a volunteer can respond to. Emergency domains match EmergencyRequest.domain;
// the professional/pet-care ones are kept from the original schema.
const DOMAINS = [
  'accident', 'elderly', 'womenSafety', 'fire', 'medical',
  'mentalHealth', 'legal', 'financial', 'tutoring', 'petCare'
];

const pointSchema = new mongoose.Schema({
  type: { type: String, enum: ['Point'], default: 'Point' },
  // GeoJSON order is [longitude, latitude]
  coordinates: { type: [Number], default: undefined }
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  phoneNumber: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    select: false
  },
  userType: {
    type: String,
    enum: ['volunteer', 'helpSeeker', 'professional', 'admin'],
    required: true
  },
  // Volunteers and professionals need admin approval before they can respond.
  isVerified: {
    type: Boolean,
    default: false
  },
  verificationStatus: {
    type: String,
    enum: ['notRequired', 'pending', 'approved', 'rejected'],
    default: 'notRequired'
  },
  rejectionReason: String,
  isBlocked: {
    type: Boolean,
    default: false
  },
  verificationDocuments: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document'
  }],
  // Last known position, kept in two shapes: plain numbers for the UI,
  // GeoJSON for MongoDB $near queries.
  location: {
    latitude: Number,
    longitude: Number,
    updatedAt: Date
  },
  geo: {
    type: pointSchema,
    default: undefined
  },
  domains: [{
    type: String,
    enum: DOMAINS
  }],
  // Volunteer availability: only available volunteers are matched.
  isAvailable: {
    type: Boolean,
    default: false
  },
  activeRequest: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'EmergencyRequest',
    default: null
  },
  completedRequests: {
    type: Number,
    default: 0
  },
  vehicleType: String,
  emergencyContacts: [{
    name: String,
    relationship: String,
    phone: String
  }],
  rating: {
    type: Number,
    default: 0
  },
  ratingCount: {
    type: Number,
    default: 0
  },
  reviews: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Review'
  }],
  lastLoginAt: Date
}, { timestamps: true });

userSchema.index({ geo: '2dsphere' });
userSchema.index({ userType: 1, isAvailable: 1, isVerified: 1 });

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.setLocation = function(latitude, longitude) {
  this.location = { latitude, longitude, updatedAt: new Date() };
  this.geo = { type: 'Point', coordinates: [longitude, latitude] };
};

userSchema.methods.toPublicJSON = function() {
  const obj = this.toObject({ versionKey: false });
  delete obj.password;
  delete obj.geo;
  return obj;
};

userSchema.statics.DOMAINS = DOMAINS;

module.exports = mongoose.model('User', userSchema);
