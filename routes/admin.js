const express = require('express');
const router = express.Router();
const admin = require('../controllers/adminController');
const { protect, requireRole } = require('../middleware/auth');

router.use(protect, requireRole('admin'));

router.get('/stats', admin.stats);
router.get('/users', admin.listUsers);
router.get('/volunteers/live', admin.liveVolunteers);
router.post('/users/:id/verify', admin.verifyVolunteer);
router.post('/users/:id/block', admin.blockUser);
router.get('/requests', admin.listRequests);
router.post('/requests/:id/assign', admin.assign);
router.post('/requests/:id/escalate', admin.escalate);
router.post('/requests/:id/rematch', admin.rematch);

module.exports = router;
