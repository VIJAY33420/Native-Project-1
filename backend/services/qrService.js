const crypto = require('crypto');
const QRCode = require('qrcode');
const config = require('../config/env');

const signTicketPayload = (ticketCode, eventId, bookingId) => {
  const data = `${ticketCode}:${eventId}:${bookingId}`;
  const signature = crypto
    .createHmac('sha256', config.jwtSecret)
    .update(data)
    .digest('hex')
    .slice(0, 16);
  return `ESP|${ticketCode}|${eventId}|${signature}`;
};

const verifyTicketSignature = (qrPayload, ticket) => {
  if (!qrPayload || !ticket) return false;
  const parts = qrPayload.split('|');
  if (parts.length !== 4 || parts[0] !== 'ESP') return false;
  const eventId = ticket.event?._id ? ticket.event._id.toString() : ticket.event.toString();
  const bookingId = ticket.booking?._id ? ticket.booking._id.toString() : ticket.booking.toString();
  const expected = signTicketPayload(ticket.ticketCode, eventId, bookingId);
  if (qrPayload.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(qrPayload), Buffer.from(expected));
};

const generateQrDataUrl = async (payload) => {
  return QRCode.toDataURL(payload, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 320,
    color: {
      dark: '#24352B',
      light: '#F7F4EC',
    },
  });
};

module.exports = {
  signTicketPayload,
  verifyTicketSignature,
  generateQrDataUrl,
};
