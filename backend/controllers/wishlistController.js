const Wishlist = require('../models/Wishlist');
const Event = require('../models/Event');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const getWishlist = asyncHandler(async (req, res) => {
  const items = await Wishlist.find({ user: req.user._id })
    .populate({
      path: 'event',
      populate: { path: 'organizerProfile', select: 'organizationName verified' },
    })
    .sort({ createdAt: -1 });

  const events = items.filter((i) => i.event).map((i) => i.event);

  res.json({
    success: true,
    wishlist: events,
    eventIds: events.map((e) => e._id),
  });
});

const addToWishlist = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  const event = await Event.findById(eventId);
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  await Wishlist.findOneAndUpdate(
    { user: req.user._id, event: eventId },
    { user: req.user._id, event: eventId },
    { upsert: true, new: true }
  );

  res.status(201).json({
    success: true,
    message: 'Saved to your collection.',
    eventId,
  });
});

const removeFromWishlist = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  await Wishlist.findOneAndDelete({ user: req.user._id, event: eventId });

  res.json({
    success: true,
    message: 'Removed from saved events.',
    eventId,
  });
});

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
};
