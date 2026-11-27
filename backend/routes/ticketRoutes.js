const express = require('express');
const {
  getMyTickets,
  getTicketById,
  verifyTicket,
} = require('../controllers/ticketController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/my-tickets', getMyTickets);
router.post('/verify', authorize('organizer', 'admin'), verifyTicket);
router.get('/:id', getTicketById);

module.exports = router;
