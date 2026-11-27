const express = require('express');
const { body } = require('express-validator');
const {
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
} = require('../controllers/bookingController');
const { protect } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.post(
  '/',
  [
    body('eventId').notEmpty().withMessage('Event ID is required.'),
    body('items').isArray({ min: 1 }).withMessage('At least one ticket tier must be selected.'),
    validateRequest,
  ],
  createBooking
);

router.get('/my-bookings', getMyBookings);
router.get('/:id', getBookingById);
router.post(
  '/cancel',
  [body('bookingId').notEmpty().withMessage('Booking ID is required.'), validateRequest],
  cancelBooking
);

module.exports = router;
