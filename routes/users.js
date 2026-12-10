const express = require('express');
const router = express.Router();
const users = require('../controllers/userController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.put('/me', users.updateMe);
router.put('/me/location', users.updateLocation);
router.put('/me/availability', users.updateAvailability);
router.get('/me/stats', users.myStats);
router.get('/me/notifications', users.notifications);
router.put('/me/notifications/read', users.markNotificationsRead);

module.exports = router;
