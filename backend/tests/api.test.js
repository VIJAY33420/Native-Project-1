const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/eventsphere_test';

const connectDB = require('../config/db');
const app = require('../app');
const User = require('../models/User');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const Ticket = require('../models/Ticket');
const Wishlist = require('../models/Wishlist');
const Notification = require('../models/Notification');
const OrganizerProfile = require('../models/OrganizerProfile');
const Category = require('../models/Category');

let userToken = '';
let organizerToken = '';
let createdEventId = '';
let createdBookingId = '';
let issuedTicketCode = '';
let issuedQrPayload = '';

test.before(async () => {
  await connectDB(process.env.MONGODB_URI);
  await Promise.all([
    User.deleteMany({}),
    OrganizerProfile.deleteMany({}),
    Category.deleteMany({}),
    Event.deleteMany({}),
    Booking.deleteMany({}),
    Ticket.deleteMany({}),
    Wishlist.deleteMany({}),
    Notification.deleteMany({}),
  ]);
  await Category.create({ name: 'Music', slug: 'music', displayOrder: 1 });
});

test.after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
});

test('GET /api/health returns operational status', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.status, 'operational');
});

test('Auth: register user, register organizer, login, forgot/reset password, and getMe', async () => {
  const regUser = await request(app).post('/api/auth/register').send({
    name: 'Test Guest',
    email: 'guest@test.in',
    phone: '+91 90000 00001',
    password: 'Password@123',
    city: 'Mumbai',
  });
  assert.equal(regUser.status, 201);
  assert.ok(regUser.body.token);
  userToken = regUser.body.token;

  const regOrg = await request(app).post('/api/auth/register').send({
    name: 'Test Organizer',
    email: 'org@test.in',
    phone: '+91 90000 00002',
    password: 'Password@123',
    role: 'organizer',
    organizationName: 'Vance Atelier',
  });
  assert.equal(regOrg.status, 201);
  assert.equal(regOrg.body.user.role, 'organizer');
  organizerToken = regOrg.body.token;

  const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${userToken}`);
  assert.equal(me.status, 200);
  assert.equal(me.body.user.email, 'guest@test.in');

  const forgot = await request(app).post('/api/auth/forgot-password').send({ email: 'guest@test.in' });
  assert.equal(forgot.status, 200);
  assert.ok(forgot.body.devResetCode);

  const reset = await request(app).post('/api/auth/reset-password').send({
    email: 'guest@test.in',
    token: forgot.body.devResetCode,
    newPassword: 'NewPassword@123',
  });
  assert.equal(reset.status, 200);

  const login = await request(app).post('/api/auth/login').send({
    email: 'guest@test.in',
    password: 'NewPassword@123',
  });
  assert.equal(login.status, 200);
  userToken = login.body.token;
});

test('Organizer creates event, regular user is forbidden from creating event', async () => {
  const forbidden = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${userToken}`)
    .send({
      title: 'Unauthorized Event',
      description: 'Should fail',
      category: 'Music',
      date: new Date(Date.now() + 86400000).toISOString(),
    });
  assert.equal(forbidden.status, 403);

  const createRes = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${organizerToken}`)
    .send({
      title: 'Test Salon Evening',
      subtitle: 'Private Chamber Recital',
      description: 'An exclusive evening recital.',
      category: 'Music',
      date: new Date(Date.now() + 7 * 86400000).toISOString(),
      time: '20:00',
      venue: {
        name: 'Crystal Room',
        address: 'Colaba',
        city: 'Mumbai',
        latitude: 18.92,
        longitude: 72.83,
      },
      ticketTiers: [
        { name: 'Standard', price: 2000, totalQuantity: 5 },
        { name: 'VIP', price: 5000, totalQuantity: 2 },
      ],
      isFeatured: true,
    });
  assert.equal(createRes.status, 201);
  createdEventId = createRes.body.event._id;

  const listRes = await request(app).get('/api/events?category=Music&city=Mumbai');
  assert.equal(listRes.status, 200);
  assert.equal(listRes.body.events.length, 1);
});

test('Wishlist add, list, and remove works', async () => {
  const add = await request(app)
    .post(`/api/wishlist/${createdEventId}`)
    .set('Authorization', `Bearer ${userToken}`);
  assert.equal(add.status, 201);

  const list = await request(app).get('/api/wishlist').set('Authorization', `Bearer ${userToken}`);
  assert.equal(list.status, 200);
  assert.equal(list.body.wishlist.length, 1);

  const del = await request(app)
    .delete(`/api/wishlist/${createdEventId}`)
    .set('Authorization', `Bearer ${userToken}`);
  assert.equal(del.status, 200);
});

test('Booking prevents overselling, deduplicates idempotencyKey, verifies payment, issues QR ticket, and organizer checks in ticket once', async () => {
  // Oversell attempt (>2 VIP tickets)
  const oversell = await request(app)
    .post('/api/bookings')
    .set('Authorization', `Bearer ${userToken}`)
    .send({
      eventId: createdEventId,
      items: [{ tierName: 'VIP', quantity: 3 }],
    });
  assert.equal(oversell.status, 409);

  // Valid booking with idempotencyKey
  const idempotencyKey = 'idem-test-001';
  const bookingRes = await request(app)
    .post('/api/bookings')
    .set('Authorization', `Bearer ${userToken}`)
    .send({
      eventId: createdEventId,
      items: [{ tierName: 'VIP', quantity: 1 }],
      idempotencyKey,
    });
  assert.equal(bookingRes.status, 201);
  createdBookingId = bookingRes.body.booking._id;

  // Duplicate idempotencyKey returns existing booking instead of double-charging/reserving
  const dupRes = await request(app)
    .post('/api/bookings')
    .set('Authorization', `Bearer ${userToken}`)
    .send({
      eventId: createdEventId,
      items: [{ tierName: 'VIP', quantity: 1 }],
      idempotencyKey,
    });
  assert.equal(dupRes.status, 200);
  assert.equal(dupRes.body.duplicatePrevented, true);

  // Create payment order (dev simulation when Razorpay env vars are empty)
  const orderRes = await request(app)
    .post('/api/payments/create-order')
    .set('Authorization', `Bearer ${userToken}`)
    .send({ bookingId: createdBookingId });
  assert.equal(orderRes.status, 200);
  assert.equal(orderRes.body.order.mode, 'development_simulation');

  // Tampered signature must fail
  const badVerify = await request(app)
    .post('/api/payments/verify')
    .set('Authorization', `Bearer ${userToken}`)
    .send({
      bookingId: createdBookingId,
      razorpayOrderId: orderRes.body.order.orderId,
      razorpayPaymentId: orderRes.body.order.simulationTokens.paymentId,
      razorpaySignature: 'tampered_signature',
      mode: 'development_simulation',
    });
  assert.equal(badVerify.status, 400);

  // Re-book after failed verification released inventory (VIP available should be back to 2)
  const rebook = await request(app)
    .post('/api/bookings')
    .set('Authorization', `Bearer ${userToken}`)
    .send({
      eventId: createdEventId,
      items: [{ tierName: 'VIP', quantity: 2 }],
      idempotencyKey: 'idem-test-002',
    });
  assert.equal(rebook.status, 201);
  createdBookingId = rebook.body.booking._id;

  const order2 = await request(app)
    .post('/api/payments/create-order')
    .set('Authorization', `Bearer ${userToken}`)
    .send({ bookingId: createdBookingId });
  assert.equal(order2.status, 200);

  const goodVerify = await request(app)
    .post('/api/payments/verify')
    .set('Authorization', `Bearer ${userToken}`)
    .send({
      bookingId: createdBookingId,
      razorpayOrderId: order2.body.order.orderId,
      razorpayPaymentId: order2.body.order.simulationTokens.paymentId,
      razorpaySignature: order2.body.order.simulationTokens.signature,
      mode: 'development_simulation',
    });
  assert.equal(goodVerify.status, 200);
  assert.equal(goodVerify.body.tickets.length, 2);
  issuedTicketCode = goodVerify.body.tickets[0].ticketCode;
  issuedQrPayload = goodVerify.body.tickets[0].qrPayload;

  // Organizer verifies QR ticket
  const checkIn = await request(app)
    .post('/api/tickets/verify')
    .set('Authorization', `Bearer ${organizerToken}`)
    .send({ qrPayload: issuedQrPayload });
  assert.equal(checkIn.status, 200);
  assert.equal(checkIn.body.valid, true);

  // Second scan must reject as already_used
  const secondScan = await request(app)
    .post('/api/tickets/verify')
    .set('Authorization', `Bearer ${organizerToken}`)
    .send({ ticketCode: issuedTicketCode });
  assert.equal(secondScan.status, 409);
  assert.equal(secondScan.body.status, 'already_used');

  // Organizer dashboard & attendees reflect booking
  const dash = await request(app)
    .get('/api/organizer/dashboard')
    .set('Authorization', `Bearer ${organizerToken}`);
  assert.equal(dash.status, 200);
  assert.equal(dash.body.stats.totalBookings, 1);
  assert.equal(dash.body.stats.totalTicketsSold, 2);

  // Notifications created for guest
  const notifs = await request(app)
    .get('/api/notifications')
    .set('Authorization', `Bearer ${userToken}`);
  assert.equal(notifs.status, 200);
  assert.ok(notifs.body.notifications.length >= 2);
});
