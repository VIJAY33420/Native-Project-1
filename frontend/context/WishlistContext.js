import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { wishlistService } from '../services/endpoints';
import { useAuth } from './AuthContext';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [savedEvents, setSavedEvents] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());
  const [loading, setLoading] = useState(false);

  const fetchWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setSavedEvents([]);
      setSavedIds(new Set());
      return;
    }
    setLoading(true);
    try {
      const res = await wishlistService.getWishlist();
      setSavedEvents(res.wishlist || []);
      setSavedIds(new Set((res.eventIds || []).map((id) => id.toString())));
    } catch (_) {
      // Ignore silent background sync errors
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  const isSaved = useCallback((eventId) => savedIds.has(eventId?.toString()), [savedIds]);

  const toggleSave = async (event) => {
    const eventId = (event?._id || event)?.toString();
    if (!eventId) return false;

    const currentlySaved = savedIds.has(eventId);
    // Optimistic update
    const nextIds = new Set(savedIds);
    if (currentlySaved) {
      nextIds.delete(eventId);
      setSavedEvents((prev) => prev.filter((e) => e._id.toString() !== eventId));
    } else {
      nextIds.add(eventId);
      if (event && typeof event === 'object' && event._id) {
        setSavedEvents((prev) => [event, ...prev]);
      }
    }
    setSavedIds(nextIds);

    try {
      if (currentlySaved) {
        await wishlistService.remove(eventId);
      } else {
        await wishlistService.add(eventId);
        if (!event || typeof event !== 'object') {
          await fetchWishlist();
        }
      }
      return !currentlySaved;
    } catch (err) {
      // Revert on failure
      await fetchWishlist();
      throw err;
    }
  };

  return (
    <WishlistContext.Provider
      value={{
        savedEvents,
        loading,
        isSaved,
        toggleSave,
        refreshWishlist: fetchWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export const useWishlist = () => {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
};
