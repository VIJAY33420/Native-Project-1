const express = require('express');
const {
  getDashboard,
  getOrganizerEvents,
  getAttendees,
  getRevenue,
} = require('../controllers/organizerController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('organizer', 'admin'));

router.get('/dashboard', getDashboard);
router.get('/events', getOrganizerEvents);
router.get('/attendees', getAttendees);
router.get('/revenue', getRevenue);

module.exports = router;
