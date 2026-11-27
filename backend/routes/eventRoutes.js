const express = require('express');
const { body } = require('express-validator');
const {
  getEvents,
  getFeaturedEvents,
  getTrendingEvents,
  getNearbyEvents,
  getRecommendedEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
} = require('../controllers/eventController');
const { protect, optionalAuth, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');
const upload = require('../middleware/upload');

const router = express.Router();

// Specific routes MUST precede /:id
router.get('/featured', getFeaturedEvents);
router.get('/trending', getTrendingEvents);
router.get('/nearby', optionalAuth, getNearbyEvents);
router.get('/recommended', optionalAuth, getRecommendedEvents);

router.get('/', getEvents);
router.get('/:id', optionalAuth, getEventById);

router.post(
  '/',
  protect,
  authorize('organizer', 'admin'),
  upload.single('coverImage'),
  [
    body('title').trim().notEmpty().withMessage('Event title is required.'),
    body('description').trim().notEmpty().withMessage('Event description is required.'),
    body('category').trim().notEmpty().withMessage('Category is required.'),
    body('date').notEmpty().withMessage('Event date is required.'),
    validateRequest,
  ],
  createEvent
);

router.put(
  '/:id',
  protect,
  authorize('organizer', 'admin'),
  upload.single('coverImage'),
  updateEvent
);

router.delete('/:id', protect, authorize('organizer', 'admin'), deleteEvent);

module.exports = router;
