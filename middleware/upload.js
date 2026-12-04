const path = require('path');
const fs = require('fs');
const multer = require('multer');

// ID proofs are stored on local disk under /uploads. Swap this for Cloudinary
// (already a dependency) when deploying somewhere without a persistent disk.
const dir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(dir, { recursive: true });

const storage = multer.diskStorage({
  destination: dir,
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  }
});

const allowed = ['.jpg', '.jpeg', '.png', '.pdf', '.webp'];

module.exports = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = allowed.includes(path.extname(file.originalname).toLowerCase());
    if (ok) return cb(null, true);
    const err = new Error('ID proof must be a JPG, PNG, WEBP or PDF file.');
    err.status = 400;
    cb(err, false);
  }
});
