const express = require('express');
const mongoose = require('mongoose');
const FileBlob = require('../models/FileBlob');
const { asyncHandler, HttpError } = require('../middleware/error');

const router = express.Router();

// GET /api/files/:id?k=<key>  (the key is a random secret stored with the link)
router.get('/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'File not found.');
  const file = await FileBlob.findById(req.params.id);
  if (!file || file.key !== req.query.k) throw new HttpError(404, 'File not found.');
  res.set('Content-Type', file.contentType || 'application/octet-stream');
  res.set('Content-Disposition', `inline; filename="${encodeURIComponent(file.name || 'file')}"`);
  res.set('Cache-Control', 'private, max-age=3600');
  res.send(file.data);
}));

module.exports = router;
