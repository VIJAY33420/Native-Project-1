const Notification = require('../models/Notification');
const { emitToUser } = require('./socketService');

const createNotification = async ({
  user,
  title,
  message,
  type = 'booking_confirmed',
  relatedEvent = null,
  relatedBooking = null,
}) => {
  const notification = await Notification.create({
    user,
    title,
    message,
    type,
    relatedEvent,
    relatedBooking,
  });

  emitToUser(user.toString(), 'notification:new', notification);
  return notification;
};

module.exports = { createNotification };
