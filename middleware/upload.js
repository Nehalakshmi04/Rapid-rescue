const path = require('path');
const multer = require('multer');

// Files are kept in memory and saved to MongoDB (models/FileBlob.js) by the
// controller, so uploads work on serverless hosts with no writable disk.
const allowed = ['.jpg', '.jpeg', '.png', '.pdf', '.webp'];

module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = allowed.includes(path.extname(file.originalname).toLowerCase());
    if (ok) return cb(null, true);
    const err = new Error('ID proof must be a JPG, PNG, WEBP or PDF file.');
    err.status = 400;
    cb(err, false);
  }
});
