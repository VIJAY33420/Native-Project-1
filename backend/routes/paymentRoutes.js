const express = require('express');
const { body } = require('express-validator');
const {
  createOrder,
  verifyPayment,
  handlePaymentFailure,
} = require('../controllers/paymentController');
const { protect } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.post(
  '/create-order',
  [body('bookingId').notEmpty().withMessage('Booking ID is required.'), validateRequest],
  createOrder
);

router.post(
  '/verify',
  [
    body('bookingId').notEmpty().withMessage('Booking ID is required.'),
    body('razorpayOrderId').notEmpty().withMessage('Order ID is required.'),
    body('razorpayPaymentId').notEmpty().withMessage('Payment ID is required.'),
    body('razorpaySignature').notEmpty().withMessage('Payment signature is required.'),
    validateRequest,
  ],
  verifyPayment
);

router.post('/fail', handlePaymentFailure);

module.exports = router;
