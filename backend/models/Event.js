const mongoose = require('mongoose');

const ticketTierSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      enum: ['General Admission', 'Standard', 'Premium', 'VIP'],
    },
    description: {
      type: String,
      default: '',
    },
    price: {
      type: Number,
      required: true,
      min: [0, 'Ticket price cannot be negative'],
    },
    totalQuantity: {
      type: Number,
      required: true,
      min: [1, 'Total quantity must be at least 1'],
    },
    availableQuantity: {
      type: Number,
      required: true,
      min: [0, 'Available quantity cannot be negative'],
    },
    soldQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },
    perks: {
      type: [String],
      default: [],
    },
  },
  { _id: true }
);

const scheduleItemSchema = new mongoose.Schema(
  {
    time: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
  },
  { _id: false }
);

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    slug: {
      type: String,
      trim: true,
      lowercase: true,
    },
    subtitle: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: [
        'Music',
        'Concerts',
        'Workshops',
        'Sports',
        'Festivals',
        'Networking',
        'Technology',
        'Art & Culture',
      ],
    },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    organizerProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'OrganizerProfile',
    },
    coverImage: {
      type: String,
      required: [true, 'Cover image is required'],
    },
    gallery: {
      type: [String],
      default: [],
    },
    date: {
      type: Date,
      required: [true, 'Event date is required'],
    },
    endDate: {
      type: Date,
    },
    time: {
      type: String,
      required: [true, 'Event time is required'],
      default: '19:30',
    },
    venue: {
      name: { type: String, required: true, trim: true },
      address: { type: String, required: true, trim: true },
      city: { type: String, required: true, trim: true },
      state: { type: String, default: 'Maharashtra', trim: true },
      country: { type: String, default: 'India', trim: true },
      latitude: { type: Number, default: 19.076 },
      longitude: { type: Number, default: 72.8777 },
    },
    highlights: {
      type: [String],
      default: [],
    },
    schedule: {
      type: [scheduleItemSchema],
      default: [],
    },
    ticketTiers: {
      type: [ticketTierSchema],
      validate: {
        validator: (tiers) => Array.isArray(tiers) && tiers.length > 0,
        message: 'At least one ticket tier is required',
      },
    },
    eventType: {
      type: String,
      enum: ['In-Person', 'VIP Gala', 'Private Club', 'Virtual'],
      default: 'In-Person',
    },
    dressCode: {
      type: String,
      default: 'Smart Tailored / Cocktail',
    },
    ageLimit: {
      type: String,
      default: '18+',
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isTrending: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['published', 'draft', 'cancelled', 'completed'],
      default: 'published',
    },
    totalCapacity: {
      type: Number,
      default: 0,
    },
    ticketsSold: {
      type: Number,
      default: 0,
    },
    minPrice: {
      type: Number,
      default: 0,
    },
    maxPrice: {
      type: Number,
      default: 0,
    },
    popularityScore: {
      type: Number,
      default: 100,
    },
    tags: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

eventSchema.index({ title: 'text', description: 'text', 'venue.city': 'text', category: 'text', tags: 'text' });
eventSchema.index({ category: 1, date: 1, status: 1 });
eventSchema.index({ 'venue.city': 1, status: 1, date: 1 });
eventSchema.index({ organizer: 1, createdAt: -1 });
eventSchema.index({ isFeatured: 1, isTrending: 1, popularityScore: -1 });
eventSchema.index({ minPrice: 1 });

eventSchema.pre('save', function () {
  if (!this.slug && this.title) {
    this.slug = `${this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${Date.now().toString(36)}`;
  }

  if (Array.isArray(this.ticketTiers) && this.ticketTiers.length > 0) {
    const prices = this.ticketTiers.map((t) => Number(t.price));
    this.minPrice = Math.min(...prices);
    this.maxPrice = Math.max(...prices);
    this.totalCapacity = this.ticketTiers.reduce((acc, t) => acc + Number(t.totalQuantity || 0), 0);
    this.ticketsSold = this.ticketTiers.reduce((acc, t) => acc + Number(t.soldQuantity || 0), 0);
  }
});

module.exports = mongoose.model('Event', eventSchema);
