const Event = require('../models/Event');
const OrganizerProfile = require('../models/OrganizerProfile');
const Wishlist = require('../models/Wishlist');
const Booking = require('../models/Booking');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex } = require('../utils/sanitize');
const { createNotification } = require('../services/notificationService');

const parseJsonField = (val, fallback) => {
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch (_) {
      return fallback;
    }
  }
  return val ?? fallback;
};

const haversineKm = (lat1, lon1, lat2, lon2) => {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const getEvents = asyncHandler(async (req, res) => {
  const {
    q,
    category,
    city,
    eventType,
    minPrice,
    maxPrice,
    startDate,
    endDate,
    sort = 'popular',
    page = 1,
    limit = 20,
  } = req.query;

  const filter = { status: 'published' };

  if (q && q.trim()) {
    const safeRegex = new RegExp(escapeRegex(q.trim()), 'i');
    filter.$or = [
      { title: safeRegex },
      { subtitle: safeRegex },
      { description: safeRegex },
      { category: safeRegex },
      { 'venue.city': safeRegex },
      { 'venue.name': safeRegex },
      { tags: safeRegex },
    ];
  }

  if (category && category !== 'All') {
    filter.category = category;
  }

  if (city && city !== 'All') {
    filter['venue.city'] = new RegExp(`^${escapeRegex(city.trim())}$`, 'i');
  }

  if (eventType && eventType !== 'All') {
    filter.eventType = eventType;
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.minPrice = {};
    if (minPrice !== undefined && minPrice !== '') filter.minPrice.$gte = Number(minPrice);
    if (maxPrice !== undefined && maxPrice !== '') filter.minPrice.$lte = Number(maxPrice);
  }

  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = new Date(startDate);
    if (endDate) filter.date.$lte = new Date(endDate);
  }

  const sortMap = {
    popular: { popularityScore: -1, date: 1 },
    newest: { createdAt: -1 },
    price_asc: { minPrice: 1, date: 1 },
    price_desc: { minPrice: -1, date: 1 },
    date: { date: 1 },
  };

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [events, total] = await Promise.all([
    Event.find(filter)
      .populate('organizer', 'name email avatar')
      .populate('organizerProfile', 'organizationName tagline logo verified rating')
      .sort(sortMap[sort] || sortMap.popular)
      .skip(skip)
      .limit(limitNum),
    Event.countDocuments(filter),
  ]);

  res.json({
    success: true,
    events,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
});

const getFeaturedEvents = asyncHandler(async (req, res) => {
  const events = await Event.find({ status: 'published', isFeatured: true })
    .populate('organizer', 'name avatar')
    .populate('organizerProfile', 'organizationName tagline verified rating')
    .sort({ date: 1 })
    .limit(6);

  res.json({ success: true, events });
});

const getTrendingEvents = asyncHandler(async (req, res) => {
  const events = await Event.find({ status: 'published' })
    .populate('organizer', 'name avatar')
    .populate('organizerProfile', 'organizationName tagline verified rating')
    .sort({ isTrending: -1, popularityScore: -1, ticketsSold: -1 })
    .limit(10);

  res.json({ success: true, events });
});

const getNearbyEvents = asyncHandler(async (req, res) => {
  const { city, lat, lng } = req.query;
  const userCity = city || req.user?.city;

  const events = await Event.find({ status: 'published' })
    .populate('organizer', 'name avatar')
    .populate('organizerProfile', 'organizationName tagline verified rating')
    .sort({ date: 1 })
    .limit(30);

  let sorted = events;
  if (lat && lng) {
    const uLat = Number(lat);
    const uLng = Number(lng);
    sorted = events
      .map((ev) => ({
        doc: ev,
        dist: haversineKm(
          uLat,
          uLng,
          ev.venue?.latitude || 19.076,
          ev.venue?.longitude || 72.8777
        ),
      }))
      .sort((a, b) => a.dist - b.dist)
      .map((item) => item.doc);
  } else if (userCity) {
    const cityLower = userCity.toLowerCase();
    sorted = [...events].sort((a, b) => {
      const aMatch = (a.venue?.city || '').toLowerCase() === cityLower ? 0 : 1;
      const bMatch = (b.venue?.city || '').toLowerCase() === cityLower ? 0 : 1;
      return aMatch - bMatch;
    });
  }

  res.json({ success: true, events: sorted.slice(0, 10) });
});

const getRecommendedEvents = asyncHandler(async (req, res) => {
  const interests = req.user?.interests || [];
  const filter = { status: 'published' };

  let events = [];
  if (interests.length > 0) {
    events = await Event.find({ ...filter, category: { $in: interests } })
      .populate('organizer', 'name avatar')
      .populate('organizerProfile', 'organizationName tagline verified rating')
      .sort({ popularityScore: -1, date: 1 })
      .limit(8);
  }

  if (events.length < 4) {
    const existingIds = events.map((e) => e._id);
    const fallback = await Event.find({ ...filter, _id: { $nin: existingIds } })
      .populate('organizer', 'name avatar')
      .populate('organizerProfile', 'organizationName tagline verified rating')
      .sort({ popularityScore: -1 })
      .limit(8 - events.length);
    events = [...events, ...fallback];
  }

  res.json({ success: true, events });
});

const getEventById = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id)
    .populate('organizer', 'name email phone avatar')
    .populate('organizerProfile', 'organizationName tagline bio logo verified rating totalEvents');

  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  let isWishlisted = false;
  if (req.user) {
    const saved = await Wishlist.findOne({ user: req.user._id, event: event._id });
    isWishlisted = Boolean(saved);
  }

  const similarEvents = await Event.find({
    _id: { $ne: event._id },
    status: 'published',
    category: event.category,
  })
    .populate('organizerProfile', 'organizationName verified')
    .sort({ popularityScore: -1 })
    .limit(4);

  res.json({
    success: true,
    event,
    isWishlisted,
    similarEvents,
  });
});

const createEvent = asyncHandler(async (req, res) => {
  const organizerProfile = await OrganizerProfile.findOne({ user: req.user._id });
  const venue = parseJsonField(req.body.venue, req.body.venue);
  const ticketTiersRaw = parseJsonField(req.body.ticketTiers, []);
  const highlights = parseJsonField(req.body.highlights, []);
  const schedule = parseJsonField(req.body.schedule, []);
  const tags = parseJsonField(req.body.tags, []);

  if (!Array.isArray(ticketTiersRaw) || ticketTiersRaw.length === 0) {
    throw new ApiError(400, 'Please define at least one ticket tier.');
  }

  const ticketTiers = ticketTiersRaw.map((tier) => ({
    name: tier.name,
    description: tier.description || '',
    price: Number(tier.price),
    totalQuantity: Number(tier.totalQuantity),
    availableQuantity:
      tier.availableQuantity !== undefined
        ? Number(tier.availableQuantity)
        : Number(tier.totalQuantity),
    soldQuantity: 0,
    perks: Array.isArray(tier.perks) ? tier.perks : [],
  }));

  const coverImage = req.file
    ? `/uploads/${req.file.filename}`
    : req.body.coverImage ||
      'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?auto=format&fit=crop&w=1200&q=80';

  const event = await Event.create({
    title: req.body.title,
    subtitle: req.body.subtitle || '',
    description: req.body.description,
    category: req.body.category,
    organizer: req.user._id,
    organizerProfile: organizerProfile?._id,
    coverImage,
    date: new Date(req.body.date),
    endDate: req.body.endDate ? new Date(req.body.endDate) : undefined,
    time: req.body.time || '19:30',
    venue,
    highlights,
    schedule,
    ticketTiers,
    eventType: req.body.eventType || 'In-Person',
    dressCode: req.body.dressCode || 'Smart Tailored / Cocktail',
    ageLimit: req.body.ageLimit || '18+',
    isFeatured: Boolean(req.body.isFeatured),
    isTrending: Boolean(req.body.isTrending),
    tags,
  });

  if (organizerProfile) {
    organizerProfile.totalEvents += 1;
    await organizerProfile.save();
  }

  res.status(201).json({
    success: true,
    message: 'Event published successfully.',
    event,
  });
});

const updateEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  if (event.organizer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not authorized to edit this event.');
  }

  const fields = [
    'title',
    'subtitle',
    'description',
    'category',
    'time',
    'eventType',
    'dressCode',
    'ageLimit',
    'status',
    'isFeatured',
    'isTrending',
  ];

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      event[field] = req.body[field];
    }
  }

  if (req.body.date) event.date = new Date(req.body.date);
  if (req.body.venue) event.venue = parseJsonField(req.body.venue, event.venue);
  if (req.body.highlights) event.highlights = parseJsonField(req.body.highlights, event.highlights);
  if (req.body.schedule) event.schedule = parseJsonField(req.body.schedule, event.schedule);
  if (req.body.ticketTiers) {
    const parsed = parseJsonField(req.body.ticketTiers, null);
    if (Array.isArray(parsed) && parsed.length > 0) {
      event.ticketTiers = parsed.map((tier) => ({
        name: tier.name,
        description: tier.description || '',
        price: Number(tier.price),
        totalQuantity: Number(tier.totalQuantity),
        availableQuantity:
          tier.availableQuantity !== undefined
            ? Number(tier.availableQuantity)
            : Number(tier.totalQuantity),
        soldQuantity: Number(tier.soldQuantity || 0),
        perks: Array.isArray(tier.perks) ? tier.perks : [],
      }));
    }
  }

  if (req.file) {
    event.coverImage = `/uploads/${req.file.filename}`;
  } else if (req.body.coverImage) {
    event.coverImage = req.body.coverImage;
  }

  await event.save();

  // Notify confirmed attendees about event update
  const bookings = await Booking.find({ event: event._id, status: 'confirmed' }).distinct('user');
  await Promise.all(
    bookings.map((userId) =>
      createNotification({
        user: userId,
        title: 'Event Details Updated',
        message: `Details for "${event.title}" have been updated by the organizer.`,
        type: 'event_updated',
        relatedEvent: event._id,
      })
    )
  );

  res.json({
    success: true,
    message: 'Event updated successfully.',
    event,
  });
});

const deleteEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  if (event.organizer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not authorized to remove this event.');
  }

  const activeBookings = await Booking.countDocuments({ event: event._id, status: 'confirmed' });
  if (activeBookings > 0) {
    event.status = 'cancelled';
    await event.save();
    return res.json({
      success: true,
      message: 'Event has active bookings and has been marked as cancelled.',
      event,
    });
  }

  await event.deleteOne();
  res.json({
    success: true,
    message: 'Event deleted successfully.',
  });
});

module.exports = {
  getEvents,
  getFeaturedEvents,
  getTrendingEvents,
  getNearbyEvents,
  getRecommendedEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
};
