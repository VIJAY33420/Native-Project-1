let ioInstance = null;

const initSocket = (io) => {
  ioInstance = io;

  io.on('connection', (socket) => {
    socket.on('join:user', (userId) => {
      if (userId) socket.join(`user:${userId}`);
    });

    socket.on('join:event', (eventId) => {
      if (eventId) socket.join(`event:${eventId}`);
    });

    socket.on('join:organizer', (organizerId) => {
      if (organizerId) socket.join(`organizer:${organizerId}`);
    });
  });

  return io;
};

const emitToUser = (userId, eventName, payload) => {
  if (ioInstance && userId) {
    ioInstance.to(`user:${userId}`).emit(eventName, payload);
  }
};

const emitToEvent = (eventId, eventName, payload) => {
  if (ioInstance && eventId) {
    ioInstance.to(`event:${eventId}`).emit(eventName, payload);
  }
};

const emitToOrganizer = (organizerId, eventName, payload) => {
  if (ioInstance && organizerId) {
    ioInstance.to(`organizer:${organizerId}`).emit(eventName, payload);
  }
};

module.exports = {
  initSocket,
  emitToUser,
  emitToEvent,
  emitToOrganizer,
};
