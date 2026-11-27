const Event = require('../models/Event');
const ApiError = require('../utils/ApiError');
const { emitToEvent } = require('./socketService');

/**
 * Atomically reserve ticket quantities across one or more tiers.
 * Uses conditional positional updates ($elemMatch + availableQuantity >= qty)
 * and rolls back previously decremented tiers if any tier fails.
 */
const reserveEventTickets = async (eventId, requestedItems) => {
  const reserved = [];

  try {
    for (const item of requestedItems) {
      const qty = Number(item.quantity);
      if (!Number.isInteger(qty) || qty < 1) {
        throw new ApiError(400, `Invalid quantity for tier ${item.tierName}`);
      }

      const updated = await Event.findOneAndUpdate(
        {
          _id: eventId,
          status: 'published',
          ticketTiers: {
            $elemMatch: {
              name: item.tierName,
              availableQuantity: { $gte: qty },
            },
          },
        },
        {
          $inc: {
            'ticketTiers.$.availableQuantity': -qty,
            'ticketTiers.$.soldQuantity': qty,
            ticketsSold: qty,
            popularityScore: qty * 2,
          },
        },
        { new: true }
      );

      if (!updated) {
        throw new ApiError(
          409,
          `Insufficient availability for ${item.tierName}. Please review remaining tickets.`
        );
      }

      const tierDoc = updated.ticketTiers.find((t) => t.name === item.tierName);
      reserved.push({
        tierName: item.tierName,
        quantity: qty,
        unitPrice: tierDoc.price,
        subtotal: tierDoc.price * qty,
      });
    }

    const latestEvent = await Event.findById(eventId);
    emitToEvent(eventId.toString(), 'event:inventory', {
      eventId,
      ticketTiers: latestEvent?.ticketTiers || [],
      ticketsSold: latestEvent?.ticketsSold || 0,
    });

    return { reserved, event: latestEvent };
  } catch (err) {
    // Rollback any tiers reserved before the failure
    if (reserved.length > 0) {
      await releaseEventTickets(eventId, reserved);
    }
    throw err;
  }
};

const releaseEventTickets = async (eventId, items) => {
  for (const item of items) {
    const qty = Number(item.quantity);
    if (!qty || qty < 1) continue;

    await Event.findOneAndUpdate(
      {
        _id: eventId,
        'ticketTiers.name': item.tierName,
      },
      {
        $inc: {
          'ticketTiers.$.availableQuantity': qty,
          'ticketTiers.$.soldQuantity': -qty,
          ticketsSold: -qty,
        },
      }
    );
  }

  const latestEvent = await Event.findById(eventId);
  if (latestEvent) {
    emitToEvent(eventId.toString(), 'event:inventory', {
      eventId,
      ticketTiers: latestEvent.ticketTiers,
      ticketsSold: latestEvent.ticketsSold,
    });
  }
};

module.exports = {
  reserveEventTickets,
  releaseEventTickets,
};
