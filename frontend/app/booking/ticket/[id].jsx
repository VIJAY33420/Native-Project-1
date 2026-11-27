import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Animated, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import Colors from '../../../constants/Colors';
import { bookingService } from '../../../services/endpoints';
import HeaderBar from '../../../components/navigation/HeaderBar';
import TicketPassCard from '../../../components/booking/TicketPassCard';
import LuxuryButton from '../../../components/common/LuxuryButton';
import SkeletonCard from '../../../components/common/SkeletonCard';
import EmptyState from '../../../components/common/EmptyState';

export default function TicketDetailScreen() {
  const { id } = useLocalSearchParams();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  const reveal = useRef(new Animated.Value(0)).current;

  const loadTicket = useCallback(async () => {
    setLoading(true);
    try {
      const res = await bookingService.getTicketById(id);
      setTicket(res.ticket);
      Animated.timing(reveal, { toValue: 1, duration: 420, useNativeDriver: true }).start();
    } catch (_) {
      setTicket(null);
    } finally {
      setLoading(false);
    }
  }, [id, reveal]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);

  const handleCancelBooking = () => {
    if (!ticket?.booking?._id) return;
    Alert.alert(
      'Cancel Reservation',
      'Cancelling will void all passes under this booking and release your seats. Continue?',
      [
        { text: 'Keep Pass', style: 'cancel' },
        {
          text: 'Cancel Booking',
          style: 'destructive',
          onPress: async () => {
            setCancelling(true);
            try {
              await bookingService.cancelBooking({
                bookingId: ticket.booking._id,
                reason: 'Guest requested cancellation',
              });
              await loadTicket();
            } catch (err) {
              Alert.alert('Cancellation Failed', err.friendlyMessage || 'Could not cancel booking.');
            } finally {
              setCancelling(false);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <HeaderBar title="Digital Pass" subtitle={ticket?.ticketCode || ''} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {loading ? (
          <SkeletonCard height={420} />
        ) : !ticket ? (
          <EmptyState
            icon="ticket-outline"
            title="Ticket Not Found"
            subtitle="We could not locate this digital pass."
            actionLabel="Go Back"
            onAction={() => router.back()}
          />
        ) : (
          <Animated.View style={{ opacity: reveal, gap: 18 }}>
            <TicketPassCard ticket={ticket} />

            <LuxuryButton
              title="View Event Details"
              variant="outline"
              onPress={() => router.push(`/event/${ticket.event?._id}`)}
            />

            {ticket.status === 'valid' ? (
              <LuxuryButton
                title="Cancel Reservation"
                variant="danger"
                loading={cancelling}
                onPress={handleCancelBooking}
              />
            ) : null}
          </Animated.View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.ivory },
  scroll: { padding: 18, paddingBottom: 36 },
});
