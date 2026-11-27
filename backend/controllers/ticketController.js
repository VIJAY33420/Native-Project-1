const Ticket = require('../models/Ticket');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyTicketSignature } = require('../services/qrService');
const { emitToUser, emitToOrganizer } = require('../services/socketService');

const getMyTickets = asyncHandler(async (req, res) => {
  const tickets = await Ticket.find({ user: req.user._id })
    .populate('event', 'title subtitle date time venue coverImage category dressCode')
    .populate('booking', 'bookingCode totalAmount status paymentStatus createdAt')
    .sort({ createdAt: -1 });

  res.json({ success: true, tickets });
});

const getTicketById = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id)
    .populate('event', 'title subtitle date time venue coverImage category dressCode organizer')
    .populate('booking', 'bookingCode totalAmount status paymentStatus attendeeDetails createdAt')
    .populate('user', 'name email phone');

  if (!ticket) {
    throw new ApiError(404, 'Ticket not found.');
  }

  const isOwner = ticket.user._id.toString() === req.user._id.toString();
  const isOrganizer = ticket.organizer.toString() === req.user._id.toString();

  if (!isOwner && !isOrganizer && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to view this ticket.');
  }

  res.json({ success: true, ticket });
});

const verifyTicket = asyncHandler(async (req, res) => {
  const { qrPayload, ticketCode, eventId } = req.body;

  if (!qrPayload && !ticketCode) {
    throw new ApiError(400, 'Provide either qrPayload or ticketCode to verify.');
  }

  let ticket = null;
  if (qrPayload) {
    ticket = await Ticket.findOne({ qrPayload })
      .populate('event', 'title date time venue')
      .populate('user', 'name email phone');
  } else {
    ticket = await Ticket.findOne({ ticketCode: ticketCode.trim().toUpperCase() })
      .populate('event', 'title date time venue')
      .populate('user', 'name email phone');
  }

  if (!ticket) {
    return res.status(404).json({
      success: false,
      valid: false,
      status: 'not_found',
      message: 'No matching ticket found in EventSphere registry.',
    });
  }

  if (ticket.organizer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'This ticket belongs to another organizer’s event.');
  }

  if (eventId && ticket.event._id.toString() !== eventId) {
    return res.status(400).json({
      success: false,
      valid: false,
      status: 'wrong_event',
      message: `Ticket is for "${ticket.event.title}", not the selected event.`,
      ticket,
    });
  }

  if (qrPayload && !verifyTicketSignature(qrPayload, ticket)) {
    return res.status(400).json({
      success: false,
      valid: false,
      status: 'tampered',
      message: 'QR signature verification failed.',
    });
  }

  if (ticket.status === 'cancelled') {
    return res.status(400).json({
      success: false,
      valid: false,
      status: 'cancelled',
      message: 'This ticket has been cancelled and is void.',
      ticket,
    });
  }

  if (ticket.status === 'used') {
    return res.status(409).json({
      success: false,
      valid: false,
      status: 'already_used',
      message: `Ticket already checked in at ${new Date(ticket.checkedInAt).toLocaleString()}.`,
      ticket,
    });
  }

  ticket.status = 'used';
  ticket.checkedInAt = new Date();
  ticket.checkedInBy = req.user._id;
  await ticket.save();

  emitToUser(ticket.user._id.toString(), 'ticket:checkedIn', {
    ticketId: ticket._id,
    ticketCode: ticket.ticketCode,
    checkedInAt: ticket.checkedInAt,
  });

  emitToOrganizer(req.user._id.toString(), 'ticket:checkedIn', {
    ticketId: ticket._id,
    ticketCode: ticket.ticketCode,
    eventId: ticket.event._id,
  });

  res.json({
    success: true,
    valid: true,
    status: 'verified',
    message: `Welcome ${ticket.holderName} — ${ticket.tierName} verified.`,
    ticket,
  });
});

module.exports = {
  getMyTickets,
  getTicketById,
  verifyTicket,
};
