const crypto = require('crypto');
const Booking = require('../models/Booking');
const Ticket = require('../models/Ticket');
const OrganizerProfile = require('../models/OrganizerProfile');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createPaymentOrder, verifyPaymentSignature } = require('../services/paymentService');
const { signTicketPayload, generateQrDataUrl } = require('../services/qrService');
const { releaseEventTickets } = require('../services/inventoryService');
const { createNotification } = require('../services/notificationService');
const { emitToOrganizer } = require('../services/socketService');

const createOrder = asyncHandler(async (req, res) => {
  const { bookingId } = req.body;

  const booking = await Booking.findById(bookingId).populate('event', 'title date venue');
  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  if (booking.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Not authorized to pay for this booking.');
  }

  if (booking.status === 'confirmed') {
    throw new ApiError(400, 'This booking is already paid and confirmed.');
  }

  if (booking.status === 'cancelled') {
    throw new ApiError(400, 'Cannot pay for a cancelled booking.');
  }

  const orderData = await createPaymentOrder({
    amountInInr: booking.totalAmount,
    receipt: booking.bookingCode,
    notes: {
      bookingId: booking._id.toString(),
      eventTitle: booking.event?.title || 'EventSphere Booking',
    },
  });

  booking.razorpayOrderId = orderData.orderId;
  booking.paymentMethod = orderData.mode === 'razorpay' ? 'razorpay' : 'dev_simulation';
  await booking.save();

  res.json({
    success: true,
    order: orderData,
    booking: {
      _id: booking._id,
      bookingCode: booking.bookingCode,
      totalAmount: booking.totalAmount,
      currency: booking.currency,
    },
  });
});

const verifyPayment = asyncHandler(async (req, res) => {
  const { bookingId, razorpayOrderId, razorpayPaymentId, razorpaySignature, mode } = req.body;

  const booking = await Booking.findById(bookingId).populate('event', 'title date time venue');
  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  if (booking.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Not authorized to verify payment for this booking.');
  }

  // Prevent duplicate ticket generation on repeated verify calls
  if (booking.status === 'confirmed') {
    const existingTickets = await Ticket.find({ booking: booking._id });
    return res.json({
      success: true,
      message: 'Booking already confirmed.',
      booking,
      tickets: existingTickets,
    });
  }

  if (booking.razorpayOrderId && booking.razorpayOrderId !== razorpayOrderId) {
    throw new ApiError(400, 'Payment order mismatch.');
  }

  const expectedMode =
    mode || (booking.paymentMethod === 'dev_simulation' ? 'development_simulation' : 'razorpay');

  const isValid = verifyPaymentSignature({
    mode: expectedMode,
    orderId: razorpayOrderId,
    paymentId: razorpayPaymentId,
    signature: razorpaySignature,
    amountInPaise: Math.round(booking.totalAmount * 100),
  });

  if (!isValid) {
    booking.status = 'failed';
    booking.paymentStatus = 'failed';
    await booking.save();
    await releaseEventTickets(booking.event._id, booking.items);
    throw new ApiError(400, 'Payment signature verification failed. Reserved tickets released.');
  }

  booking.status = 'confirmed';
  booking.paymentStatus = expectedMode === 'development_simulation' ? 'simulated' : 'paid';
  booking.razorpayPaymentId = razorpayPaymentId;
  booking.razorpaySignature = razorpaySignature;
  await booking.save();

  // Issue one digital QR ticket per individual seat booked
  const ticketDocs = [];
  for (const item of booking.items) {
    for (let i = 0; i < item.quantity; i += 1) {
      const ticketCode = `TKT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      const qrPayload = signTicketPayload(
        ticketCode,
        booking.event._id.toString(),
        booking._id.toString()
      );
      const qrDataUrl = await generateQrDataUrl(qrPayload);

      ticketDocs.push({
        ticketCode,
        booking: booking._id,
        event: booking.event._id,
        user: booking.user,
        organizer: booking.organizer,
        tierName: item.tierName,
        holderName: booking.attendeeDetails.name,
        qrPayload,
        qrDataUrl,
        status: 'valid',
      });
    }
  }

  const tickets = await Ticket.insertMany(ticketDocs);

  await OrganizerProfile.findOneAndUpdate(
    { user: booking.organizer },
    { $inc: { totalRevenue: booking.subtotal } }
  );

  await Promise.all([
    createNotification({
      user: booking.user,
      title: 'Payment Confirmed',
      message: `Payment of INR ${booking.totalAmount.toLocaleString('en-IN')} received for ${booking.event.title}.`,
      type: 'payment_confirmed',
      relatedEvent: booking.event._id,
      relatedBooking: booking._id,
    }),
    createNotification({
      user: booking.user,
      title: 'Booking Confirmed',
      message: `Your ${booking.totalQuantity} ticket(s) for ${booking.event.title} are ready with QR access.`,
      type: 'booking_confirmed',
      relatedEvent: booking.event._id,
      relatedBooking: booking._id,
    }),
    createNotification({
      user: booking.organizer,
      title: 'New Guest Reservation',
      message: `${booking.attendeeDetails.name} booked ${booking.totalQuantity} pass(es) for ${booking.event.title}.`,
      type: 'organizer_alert',
      relatedEvent: booking.event._id,
      relatedBooking: booking._id,
    }),
  ]);

  emitToOrganizer(booking.organizer.toString(), 'booking:confirmed', {
    bookingId: booking._id,
    bookingCode: booking.bookingCode,
    eventId: booking.event._id,
    totalAmount: booking.totalAmount,
    totalQuantity: booking.totalQuantity,
  });

  res.json({
    success: true,
    message: 'Payment verified and digital tickets issued.',
    booking,
    tickets,
  });
});

const handlePaymentFailure = asyncHandler(async (req, res) => {
  const { bookingId, reason } = req.body;
  const booking = await Booking.findById(bookingId);

  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  if (booking.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Not authorized.');
  }

  if (booking.status === 'pending') {
    booking.status = 'failed';
    booking.paymentStatus = 'failed';
    booking.cancellationReason = reason || 'Payment failed or cancelled by user';
    await booking.save();
    await releaseEventTickets(booking.event, booking.items);
  }

  res.json({
    success: true,
    message: 'Payment failure recorded and inventory released.',
    booking,
  });
});

module.exports = {
  createOrder,
  verifyPayment,
  handlePaymentFailure,
};
