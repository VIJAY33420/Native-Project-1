const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema(
  {
    ticketCode: {
      type: String,
      required: true,
      unique: true,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
    },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    tierName: {
      type: String,
      required: true,
    },
    holderName: {
      type: String,
      required: true,
      trim: true,
    },
    qrPayload: {
      type: String,
      required: true,
      unique: true,
    },
    qrDataUrl: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['valid', 'used', 'cancelled'],
      default: 'valid',
    },
    checkedInAt: {
      type: Date,
    },
    checkedInBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

ticketSchema.index({ user: 1, status: 1, createdAt: -1 });
ticketSchema.index({ booking: 1 });
ticketSchema.index({ event: 1, status: 1 });

module.exports = mongoose.model('Ticket', ticketSchema);
