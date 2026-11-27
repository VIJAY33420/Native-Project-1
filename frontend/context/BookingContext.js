import React, { createContext, useContext, useState } from 'react';
import { bookingService } from '../services/endpoints';

const BookingContext = createContext(null);

export function BookingProvider({ children }) {
  const [draftEvent, setDraftEvent] = useState(null);
  const [selectedTiers, setSelectedTiers] = useState({}); // { [tierName]: quantity }
  const [activeBooking, setActiveBooking] = useState(null);
  const [confirmedTickets, setConfirmedTickets] = useState([]);

  const startBookingDraft = (event, initialTiers = {}) => {
    setDraftEvent(event);
    setSelectedTiers(initialTiers);
    setActiveBooking(null);
    setConfirmedTickets([]);
  };

  const setTierQuantity = (tierName, quantity) => {
    setSelectedTiers((prev) => {
      const next = { ...prev };
      if (quantity <= 0) {
        delete next[tierName];
      } else {
        next[tierName] = quantity;
      }
      return next;
    });
  };

  const clearDraft = () => {
    setDraftEvent(null);
    setSelectedTiers({});
    setActiveBooking(null);
  };

  const getDraftSummary = () => {
    if (!draftEvent) return { items: [], totalQuantity: 0, subtotal: 0, platformFee: 0, taxAmount: 0, totalAmount: 0 };
    const items = Object.entries(selectedTiers)
      .filter(([, qty]) => qty > 0)
      .map(([tierName, quantity]) => {
        const tier = draftEvent.ticketTiers?.find((t) => t.name === tierName);
        const unitPrice = tier ? Number(tier.price) : 0;
        return {
          tierName,
          quantity,
          unitPrice,
          subtotal: unitPrice * quantity,
        };
      });
    const subtotal = items.reduce((s, i) => s + i.subtotal, 0);
    const platformFee = Math.round(subtotal * 0.025);
    const taxAmount = Math.round(platformFee * 0.18 + subtotal * 0.05);
    const totalAmount = subtotal + platformFee + taxAmount;
    const totalQuantity = items.reduce((s, i) => s + i.quantity, 0);
    return { items, totalQuantity, subtotal, platformFee, taxAmount, totalAmount };
  };

  const reserveAndCreateBooking = async (attendeeDetails, idempotencyKey) => {
    if (!draftEvent) throw new Error('No event selected.');
    const summary = getDraftSummary();
    if (summary.items.length === 0) throw new Error('Select at least one ticket.');

    const res = await bookingService.createBooking({
      eventId: draftEvent._id,
      items: summary.items.map((i) => ({ tierName: i.tierName, quantity: i.quantity })),
      attendeeDetails,
      idempotencyKey,
    });
    setActiveBooking(res.booking);
    return res.booking;
  };

  return (
    <BookingContext.Provider
      value={{
        draftEvent,
        selectedTiers,
        activeBooking,
        confirmedTickets,
        setActiveBooking,
        setConfirmedTickets,
        startBookingDraft,
        setTierQuantity,
        clearDraft,
        getDraftSummary,
        reserveAndCreateBooking,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
}

export const useBooking = () => {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error('useBooking must be used within BookingProvider');
  return ctx;
};
