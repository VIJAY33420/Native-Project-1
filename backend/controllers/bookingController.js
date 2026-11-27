const crypto = require('crypto');
const config = require('../config/env');
const Booking = require('../models/Booking');
const Event = require('../models/Event');
const Ticket = require('../models/Ticket');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { reserveEventTickets, releaseEventTickets } = require('../services/inventoryService');
const { createNotification } = require('../services/notificationService');

const calculatePricing = (reservedItems) => {
  const subtotal = reservedItems.reduce((sum, item) => sum + item.subtotal, 0);
  const platformFee = Math.round(subtotal * (config.platformFeePercent / 100));
  const taxAmount = Math.round(platformFee * (config.taxRatePercent / 100) + subtotal * 0.05);
  const totalAmount = subtotal + platformFee + taxAmount;
  const totalQuantity = reservedItems.reduce((sum, item) => sum + item.quantity, 0);
  return { subtotal, platformFee, taxAmount, totalAmount, totalQuantity };
};

const createBooking = asyncHandler(async (req, res) => {
  const { eventId, items, attendeeDetails, idempotencyKey } = req.body;

  if (idempotencyKey) {
    const existing = await Booking.findOne({ idempotencyKey, user: req.user._id }).populate(
      'event',
      'title date time venue coverImage'
    );
    if (existing) {
      return res.status(200).json({
        success: true,
        message: 'Existing booking retrieved.',
        booking: existing,
        duplicatePrevented: true,
      });
    }
  }

  const event = await Event.findById(eventId);
  if (!event || event.status !== 'published') {
    throw new ApiError(404, 'Event is not available for booking.');
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, 'Please select at least one ticket.');
  }

  const { reserved } = await reserveEventTickets(eventId, items);

  try {
    const pricing = calculatePricing(reserved);
    const bookingCode = `ESP-${new Date().getFullYear()}-${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;

    const booking = await Booking.create({
      bookingCode,
      user: req.user._id,
      event: event._id,
      organizer: event.organizer,
      items: reserved,
      totalQuantity: pricing.totalQuantity,
      subtotal: pricing.subtotal,
      platformFee: pricing.platformFee,
      taxAmount: pricing.taxAmount,
      totalAmount: pricing.totalAmount,
      currency: 'INR',
      status: 'pending',
      paymentStatus: 'pending',
      idempotencyKey: idempotencyKey || undefined,
      attendeeDetails: {
        name: attendeeDetails?.name || req.user.name,
        email: attendeeDetails?.email || req.user.email,
        phone: attendeeDetails?.phone || req.user.phone,
      },
    });

    const populated = await Booking.findById(booking._id).populate(
      'event',
      'title date time venue coverImage category'
    );

    res.status(201).json({
      success: true,
      message: 'Tickets reserved. Complete payment to confirm booking.',
      booking: populated,
    });
  } catch (err) {
    await releaseEventTickets(eventId, reserved);
    throw err;
  }
});

const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .populate('event', 'title subtitle date time venue coverImage category status')
    .sort({ createdAt: -1 });

  const bookingIds = bookings.map((b) => b._id);
  const tickets = await Ticket.find({ booking: { $in: bookingIds } });

  const ticketsByBooking = tickets.reduce((acc, t) => {
    const key = t.booking.toString();
    if (!acc[key]) acc[key] = [];
    acc[key].push(t);
    return acc;
  }, {});

  const enriched = bookings.map((b) => ({
    ...b.toObject(),
    tickets: ticketsByBooking[b._id.toString()] || [],
  }));

  res.json({ success: true, bookings: enriched });
});

const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate(
    'event',
    'title subtitle date time venue coverImage category organizer'
  );

  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  if (
    booking.user.toString() !== req.user._id.toString() &&
    booking.organizer.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'Not authorized to access this booking.');
  }

  const tickets = await Ticket.find({ booking: booking._id });

  res.json({
    success: true,
    booking,
    tickets,
  });
});

const cancelBooking = asyncHandler(async (req, res) => {
  const { bookingId, reason } = req.body;
  const booking = await Booking.findById(bookingId).populate('event', 'title date');

  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  if (booking.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to cancel this booking.');
  }

  if (booking.status === 'cancelled') {
    throw new ApiError(400, 'This booking is already cancelled.');
  }

  await releaseEventTickets(booking.event._id, booking.items);

  booking.status = 'cancelled';
  if (booking.paymentStatus === 'paid' || booking.paymentStatus === 'simulated') {
    booking.paymentStatus = 'refunded';
  }
  booking.cancelledAt = new Date();
  booking.cancellationReason = reason || 'Cancelled by guest';
  await booking.save();

  await Ticket.updateMany({ booking: booking._id }, { status: 'cancelled' });

  await createNotification({
    user: booking.user,
    title: 'Booking Cancelled',
    message: `Your booking ${booking.bookingCode} for ${booking.event.title} has been cancelled.`,
    type: 'booking_cancelled',
    relatedEvent: booking.event._id,
    relatedBooking: booking._id,
  });

  res.json({
    success: true,
    message: 'Booking cancelled and tickets released.',
    booking,
  });
});

module.exports = {
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
};
