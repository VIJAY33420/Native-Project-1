import api from './api';

export const authService = {
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (payload) => api.post('/auth/reset-password', payload).then((r) => r.data),
  getMe: () => api.get('/auth/me').then((r) => r.data),
  updateProfile: (payload) => {
    if (payload instanceof FormData) {
      return api
        .put('/auth/profile', payload, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        .then((r) => r.data);
    }
    return api.put('/auth/profile', payload).then((r) => r.data);
  },
  becomeOrganizer: (payload) => api.post('/auth/become-organizer', payload).then((r) => r.data),
};

export const eventService = {
  getEvents: (params) => api.get('/events', { params }).then((r) => r.data),
  getFeatured: () => api.get('/events/featured').then((r) => r.data),
  getTrending: () => api.get('/events/trending').then((r) => r.data),
  getNearby: (params) => api.get('/events/nearby', { params }).then((r) => r.data),
  getRecommended: () => api.get('/events/recommended').then((r) => r.data),
  getById: (id) => api.get(`/events/${id}`).then((r) => r.data),
  getCategories: () => api.get('/categories').then((r) => r.data),
  createEvent: (formData) =>
    api
      .post('/events', formData, {
        headers:
          formData instanceof FormData
            ? { 'Content-Type': 'multipart/form-data' }
            : { 'Content-Type': 'application/json' },
      })
      .then((r) => r.data),
  updateEvent: (id, data) =>
    api
      .put(`/events/${id}`, data, {
        headers:
          data instanceof FormData
            ? { 'Content-Type': 'multipart/form-data' }
            : { 'Content-Type': 'application/json' },
      })
      .then((r) => r.data),
  deleteEvent: (id) => api.delete(`/events/${id}`).then((r) => r.data),
};

export const bookingService = {
  createBooking: (payload) => api.post('/bookings', payload).then((r) => r.data),
  getMyBookings: () => api.get('/bookings/my-bookings').then((r) => r.data),
  getBookingById: (id) => api.get(`/bookings/${id}`).then((r) => r.data),
  cancelBooking: (payload) => api.post('/bookings/cancel', payload).then((r) => r.data),
  createPaymentOrder: (bookingId) =>
    api.post('/payments/create-order', { bookingId }).then((r) => r.data),
  verifyPayment: (payload) => api.post('/payments/verify', payload).then((r) => r.data),
  failPayment: (payload) => api.post('/payments/fail', payload).then((r) => r.data),
  getMyTickets: () => api.get('/tickets/my-tickets').then((r) => r.data),
  getTicketById: (id) => api.get(`/tickets/${id}`).then((r) => r.data),
};

export const wishlistService = {
  getWishlist: () => api.get('/wishlist').then((r) => r.data),
  add: (eventId) => api.post(`/wishlist/${eventId}`).then((r) => r.data),
  remove: (eventId) => api.delete(`/wishlist/${eventId}`).then((r) => r.data),
};

export const organizerService = {
  getDashboard: () => api.get('/organizer/dashboard').then((r) => r.data),
  getEvents: () => api.get('/organizer/events').then((r) => r.data),
  getAttendees: (params) => api.get('/organizer/attendees', { params }).then((r) => r.data),
  getRevenue: () => api.get('/organizer/revenue').then((r) => r.data),
  verifyTicket: (payload) => api.post('/tickets/verify', payload).then((r) => r.data),
};

export const notificationService = {
  getAll: () => api.get('/notifications').then((r) => r.data),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.patch('/notifications/read-all').then((r) => r.data),
};
