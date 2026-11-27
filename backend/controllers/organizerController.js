const Event = require('../models/Event');
const Booking = require('../models/Booking');
const Ticket = require('../models/Ticket');
const OrganizerProfile = require('../models/OrganizerProfile');
const asyncHandler = require('../utils/asyncHandler');

const getDashboard = asyncHandler(async (req, res) => {
  const organizerId = req.user._id;

  const [profile, events, bookings, ticketsCount] = await Promise.all([
    OrganizerProfile.findOne({ user: organizerId }),
    Event.find({ organizer: organizerId }).sort({ date: 1 }),
    Booking.find({ organizer: organizerId, status: 'confirmed' })
      .populate('event', 'title date venue')
      .populate('user', 'name email avatar')
      .sort({ createdAt: -1 }),
    Ticket.countDocuments({ organizer: organizerId, status: { $ne: 'cancelled' } }),
  ]);

  const totalRevenue = bookings.reduce((sum, b) => sum + (b.subtotal || 0), 0);
  const totalTicketsSold = bookings.reduce((sum, b) => sum + (b.totalQuantity || 0), 0);

  const now = new Date();
  const upcomingEvents = events.filter((e) => new Date(e.date) >= now && e.status === 'published');

  // Revenue by event for clean organizer chart
  const revenueByEventMap = {};
  for (const b of bookings) {
    const evId = b.event?._id?.toString();
    if (!evId) continue;
    if (!revenueByEventMap[evId]) {
      revenueByEventMap[evId] = {
        eventId: evId,
        title: b.event.title,
        revenue: 0,
        tickets: 0,
      };
    }
    revenueByEventMap[evId].revenue += b.subtotal || 0;
    revenueByEventMap[evId].tickets += b.totalQuantity || 0;
  }

  const revenueSeries = Object.values(revenueByEventMap)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6);

  res.json({
    success: true,
    profile,
    stats: {
      totalEvents: events.length,
      upcomingEventsCount: upcomingEvents.length,
      totalBookings: bookings.length,
      totalTicketsSold: totalTicketsSold || ticketsCount,
      totalRevenue,
    },
    upcomingEvents: upcomingEvents.slice(0, 5),
    recentBookings: bookings.slice(0, 8),
    revenueSeries,
  });
});

const getOrganizerEvents = asyncHandler(async (req, res) => {
  const events = await Event.find({ organizer: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, events });
});

const getAttendees = asyncHandler(async (req, res) => {
  const { eventId, status } = req.query;
  const filter = { organizer: req.user._id };

  if (eventId) filter.event = eventId;
  if (status && status !== 'all') filter.status = status;

  const tickets = await Ticket.find(filter)
    .populate('event', 'title date time venue')
    .populate('user', 'name email phone avatar')
    .populate('booking', 'bookingCode totalAmount paymentStatus createdAt')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    attendees: tickets,
    summary: {
      total: tickets.length,
      checkedIn: tickets.filter((t) => t.status === 'used').length,
      pending: tickets.filter((t) => t.status === 'valid').length,
      cancelled: tickets.filter((t) => t.status === 'cancelled').length,
    },
  });
});

const getRevenue = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({
    organizer: req.user._id,
    status: 'confirmed',
  })
    .populate('event', 'title category date')
    .sort({ createdAt: -1 });

  const totalGross = bookings.reduce((sum, b) => sum + b.totalAmount, 0);
  const totalNet = bookings.reduce((sum, b) => sum + b.subtotal, 0);

  const byCategory = {};
  for (const b of bookings) {
    const cat = b.event?.category || 'Other';
    if (!byCategory[cat]) byCategory[cat] = { category: cat, revenue: 0, bookings: 0, tickets: 0 };
    byCategory[cat].revenue += b.subtotal;
    byCategory[cat].bookings += 1;
    byCategory[cat].tickets += b.totalQuantity;
  }

  res.json({
    success: true,
    revenue: {
      totalGross,
      totalNet,
      bookingsCount: bookings.length,
      byCategory: Object.values(byCategory),
    },
  });
});

module.exports = {
  getDashboard,
  getOrganizerEvents,
  getAttendees,
  getRevenue,
};
