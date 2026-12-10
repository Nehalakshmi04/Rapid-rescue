const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const requests = require('../controllers/requestController');
const EmergencyRequest = require('../models/EmergencyRequest');
const { protect, requireRole, requireVerified } = require('../middleware/auth');
const validate = require('../middleware/validate');

router.use(protect);

router.post('/',
  requireRole('helpSeeker', 'volunteer'),
  body('domain').isIn(EmergencyRequest.DOMAINS).withMessage('Choose the type of emergency.'),
  body('severity').isIn(['low', 'medium', 'high']).withMessage('Choose how serious it is.'),
  body('latitude').isFloat({ min: -90, max: 90 }).withMessage('We need your location to send help.'),
  body('longitude').isFloat({ min: -180, max: 180 }).withMessage('We need your location to send help.'),
  body('description').optional().isLength({ max: 1000 }),
  validate,
  requests.create);

router.get('/mine', requests.mine);
router.get('/nearby', requireRole('volunteer'), requireVerified, requests.nearby);
router.get('/active', requireRole('volunteer'), requests.active);
router.get('/history', requireRole('volunteer'), requests.history);
router.get('/:id', requests.getOne);

router.post('/:id/accept', requireRole('volunteer'), requireVerified, requests.accept);
router.post('/:id/decline', requireRole('volunteer'), requests.decline);
router.post('/:id/arrive', requireRole('volunteer', 'admin'), requests.arrive);
router.post('/:id/complete', requireRole('volunteer', 'admin'), requests.complete);
router.post('/:id/release', requireRole('volunteer'), requests.release);
router.post('/:id/cancel', requests.cancel);
router.post('/:id/rematch', requests.rematch);
router.post('/:id/feedback', requests.feedback);

module.exports = router;
