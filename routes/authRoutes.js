const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const auth = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload');

router.post('/register',
  upload.single('idProof'),
  body('name').trim().notEmpty().withMessage('Enter your full name.'),
  body('email').isEmail().withMessage('Enter a valid email address.'),
  body('phoneNumber').trim().matches(/^\+?[0-9\s-]{7,15}$/).withMessage('Enter a valid phone number.'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
  validate,
  auth.register);

router.post('/login', auth.login);
router.get('/me', protect, auth.me);

module.exports = router;
