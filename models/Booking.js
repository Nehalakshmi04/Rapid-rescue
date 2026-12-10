const mongoose = require('mongoose');

// Bookings for professional consultations, pet services and vet visits, plus
// applications from professionals who want to be listed, and contact messages. Admins manage them.
const KINDS = ['consultation', 'petService', 'vetVisit', 'providerApplication', 'contactMessage'];
const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled', 'rejected'];

const bookingSchema = new mongoose.Schema({
  kind: { type: String, enum: KINDS, required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  provider: { id: String, name: String, specialty: String },
  service: String,
  date: String,
  time: String,
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, trim: true, lowercase: true, maxlength: 200 },
  phone: { type: String, required: true, trim: true, maxlength: 30 },
  notes: { type: String, trim: true, maxlength: 2000 },
  petName: { type: String, trim: true, maxlength: 100 },
  petType: { type: String, trim: true, maxlength: 60 },
  price: String,
  status: { type: String, enum: STATUSES, default: 'pending' },
  adminNote: { type: String, trim: true, maxlength: 500 }
}, { timestamps: true });

bookingSchema.index({ user: 1, createdAt: -1 });
bookingSchema.index({ status: 1, createdAt: -1 });

bookingSchema.statics.KINDS = KINDS;
bookingSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model('Booking', bookingSchema);
