import { io } from 'socket.io-client';
import { BASE_URL } from '../constants/Config';

let socket = null;

export const connectSocket = (user) => {
  if (socket && socket.connected) {
    if (user?._id) socket.emit('join:user', user._id);
    if (user?.role === 'organizer') socket.emit('join:organizer', user._id);
    return socket;
  }

  socket = io(BASE_URL, {
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 5,
  });

  socket.on('connect', () => {
    if (user?._id) socket.emit('join:user', user._id);
    if (user?.role === 'organizer') socket.emit('join:organizer', user._id);
  });

  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
