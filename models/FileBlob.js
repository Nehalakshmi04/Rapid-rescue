const mongoose = require('mongoose');

// Uploaded files (volunteer ID proofs) stored in MongoDB, so uploads work on
// hosts without a persistent disk. Served by GET /api/files/:id?k=<key>.
const fileBlobSchema = new mongoose.Schema({
  key: { type: String, required: true },
  name: String,
  contentType: String,
  size: Number,
  data: { type: Buffer, required: true }
}, { timestamps: true });

module.exports = mongoose.model('FileBlob', fileBlobSchema);
