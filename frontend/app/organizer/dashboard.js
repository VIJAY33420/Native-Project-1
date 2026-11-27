import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import Colors from '../../constants/Colors';
import { Fonts, Radius, Shadows } from '../../constants/Theme';
import { organizerService } from '../../services/endpoints';
import { getSocket } from '../../services/socket';
import { useAuth } from '../../context/AuthContext';
import { formatEventDate, formatINR } from '../../utils/formatters';
import HeaderBar from '../../components/navigation/HeaderBar';
import EmptyState from '../../components/common/EmptyState';
import SkeletonCard from '../../components/common/SkeletonCard';

export default function OrganizerDashboardScreen() {
  const { isOrganizer, user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    if (!isOrganizer) {
      setLoading(false);
      return;
    }
    setError('');
    try {
      const res = await organizerService.getDashboard();
      setData(res);
    } catch (err) {
      setError(err.friendlyMessage || 'Could not load organizer analytics.');
    } finally {
      setLoading(false);
    }
  }, [isOrganizer]);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  useEffect(() => {
    if (!isOrganizer || !user?._id) return;
    const socket = getSocket();
    if (!socket) return;
    const onLiveBooking = () => loadDashboard();
    socket.on('booking:confirmed', onLiveBooking);
    socket.on('ticket:checkedIn', onLiveBooking);
    return () => {
      socket.off('booking:confirmed', onLiveBooking);
      socket.off('ticket:checkedIn', onLiveBooking);
    };
  }, [isOrganizer, user?._id, loadDashboard]);

  if (!isOrganizer) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <HeaderBar title="Organizer Studio" />
        <View style={{ padding: 18 }}>
          <EmptyState
            icon="lock-closed-outline"
            title="Organizer Access Required"
            subtitle="Activate an Organizer Profile from your Profile tab to host events and inspect analytics."
            actionLabel="Go to Profile"
            onAction={() => router.replace('/(tabs)/profile')}
          />
        </View>
      </SafeAreaView>
    );
  }

  const stats = data?.stats || {};
  const maxRevenue = Math.max(
    1,
    ...(data?.revenueSeries || []).map((r) => Number(r.revenue || 0))
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <HeaderBar
        title="Organizer Studio"
        subtitle={data?.profile?.organizationName || 'Host Analytics'}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={loadDashboard}
            tintColor={Colors.forestGreen}
          />
        }
      >
        {loading && !data ? (
          <View style={{ gap: 14 }}>
            <SkeletonCard height={140} />
            <SkeletonCard height={220} />
          </View>
        ) : error ? (
          <EmptyState
            icon="alert-circle-outline"
            title="Analytics Unavailable"
            subtitle={error}
            actionLabel="Retry"
            onAction={loadDashboard}
          />
        ) : (
          <>
            {/* KPI Grid */}
            <View style={styles.kpiGrid}>
              <View style={[styles.kpiCard, styles.kpiDark]}>
                <Text style={styles.kpiLabelDark}>TOTAL REVENUE</Text>
                <Text style={styles.kpiValueDark}>{formatINR(stats.totalRevenue)}</Text>
                <Text style={styles.kpiHintDark}>Net ticket proceeds</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>TICKETS SOLD</Text>
                <Text style={styles.kpiValue}>{stats.totalTicketsSold || 0}</Text>
                <Text style={styles.kpiHint}>Across {stats.totalBookings || 0} bookings</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>TOTAL EVENTS</Text>
                <Text style={styles.kpiValue}>{stats.totalEvents || 0}</Text>
                <Text style={styles.kpiHint}>{stats.upcomingEventsCount || 0} upcoming</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>CONFIRMED ORDERS</Text>
                <Text style={styles.kpiValue}>{stats.totalBookings || 0}</Text>
                <Text style={styles.kpiHint}>Verified guests</Text>
              </View>
            </View>

            {/* Studio Quick Actions */}
            <Text style={styles.sectionLabel}>STUDIO ACTIONS</Text>
            <View style={styles.actionsRow}>
              <Pressable
                onPress={() => router.push('/organizer/create-event')}
                style={styles.actionTile}
              >
                <Ionicons name="add-circle-outline" size={22} color={Colors.mutedGold} />
                <Text style={styles.actionText}>Create Event</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/organizer/manage-events')}
                style={styles.actionTile}
              >
                <Ionicons name="albums-outline" size={22} color={Colors.mutedGold} />
                <Text style={styles.actionText}>Manage Events</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/organizer/attendees')}
                style={styles.actionTile}
              >
                <Ionicons name="qr-code-outline" size={22} color={Colors.mutedGold} />
                <Text style={styles.actionText}>Scan & Guests</Text>
              </Pressable>
            </View>

            {/* Revenue Bar Chart */}
            {data?.revenueSeries?.length > 0 ? (
              <View style={styles.chartCard}>
                <Text style={styles.cardHeading}>Revenue by Event</Text>
                {data.revenueSeries.map((item) => {
                  const pct = Math.max(8, Math.round((item.revenue / maxRevenue) * 100));
                  return (
                    <View key={item.eventId} style={styles.barRow}>
                      <View style={styles.barHeader}>
                        <Text style={styles.barTitle} numberOfLines={1}>
                          {item.title}
                        </Text>
                        <Text style={styles.barAmount}>{formatINR(item.revenue)}</Text>
                      </View>
                      <View style={styles.barTrack}>
                        <View style={[styles.barFill, { width: `${pct}%` }]} />
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : null}

            {/* Upcoming Events */}
            <Text style={styles.sectionLabel}>UPCOMING ENGAGEMENTS</Text>
            {(data?.upcomingEvents || []).length === 0 ? (
              <EmptyState
                icon="calendar-outline"
                title="No Upcoming Events"
                subtitle="Publish your next gathering to begin receiving reservations."
                actionLabel="Create Event"
                onAction={() => router.push('/organizer/create-event')}
              />
            ) : (
              data.upcomingEvents.map((ev) => (
                <Pressable
                  key={ev._id}
                  onPress={() => router.push(`/event/${ev._id}`)}
                  style={styles.rowCard}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>{ev.title}</Text>
                    <Text style={styles.rowSub}>
                      {formatEventDate(ev.date)} · {ev.venue?.city}
                    </Text>
                  </View>
                  <View style={styles.soldPill}>
                    <Text style={styles.soldText}>
                      {ev.ticketsSold}/{ev.totalCapacity} sold
                    </Text>
                  </View>
                </Pressable>
              ))
            )}

            {/* Recent Bookings */}
            <Text style={[styles.sectionLabel, { marginTop: 18 }]}>RECENT RESERVATIONS</Text>
            {(data?.recentBookings || []).length === 0 ? (
              <EmptyState
                icon="receipt-outline"
                title="No Reservations Yet"
                subtitle="Guest bookings will appear here in real time."
              />
            ) : (
              data.recentBookings.map((b) => (
                <View key={b._id} style={styles.rowCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>{b.attendeeDetails?.name || b.user?.name}</Text>
                    <Text style={styles.rowSub} numberOfLines={1}>
                      {b.event?.title} · {b.totalQuantity} pass(es)
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.bookingAmt}>{formatINR(b.subtotal)}</Text>
                    <Text style={styles.bookingCode}>{b.bookingCode}</Text>
                  </View>
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.ivory },
  scroll: { padding: 18, paddingBottom: 36 },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 22,
  },
  kpiCard: {
    width: '48%',
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    padding: 15,
    ...Shadows.subtle,
  },
  kpiDark: {
    backgroundColor: Colors.forestGreen,
    borderColor: Colors.mutedGold,
  },
  kpiLabelDark: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: Colors.mutedGold,
  },
  kpiValueDark: {
    fontFamily: Fonts.serifBold,
    fontSize: 23,
    color: Colors.ivory,
    marginTop: 6,
  },
  kpiHintDark: {
    fontFamily: Fonts.sansRegular,
    fontSize: 11.5,
    color: Colors.champagne,
    marginTop: 4,
  },
  kpiLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: Colors.warmBrown,
  },
  kpiValue: {
    fontFamily: Fonts.serifBold,
    fontSize: 23,
    color: Colors.textDark,
    marginTop: 6,
  },
  kpiHint: {
    fontFamily: Fonts.sansRegular,
    fontSize: 11.5,
    color: Colors.textMuted,
    marginTop: 4,
  },
  sectionLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.4,
    color: Colors.warmBrown,
    marginBottom: 10,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 22,
  },
  actionTile: {
    flex: 1,
    backgroundColor: Colors.forestGreen,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.mutedGold,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 6,
  },
  actionText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    color: Colors.ivory,
    textAlign: 'center',
  },
  chartCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    padding: 16,
    marginBottom: 22,
  },
  cardHeading: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 19,
    color: Colors.textDark,
    marginBottom: 14,
  },
  barRow: {
    marginBottom: 12,
  },
  barHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
    gap: 8,
  },
  barTitle: {
    flex: 1,
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    color: Colors.textDark,
  },
  barAmount: {
    fontFamily: Fonts.sansBold,
    fontSize: 13,
    color: Colors.forestGreen,
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.champagne,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: Colors.forestGreen,
    borderRadius: 4,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    padding: 14,
    marginBottom: 10,
    gap: 10,
  },
  rowTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 16,
    color: Colors.textDark,
  },
  rowSub: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12.5,
    color: Colors.textMuted,
    marginTop: 2,
  },
  soldPill: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.xs,
  },
  soldText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11.5,
    color: Colors.forestGreen,
  },
  bookingAmt: {
    fontFamily: Fonts.serifBold,
    fontSize: 15,
    color: Colors.forestGreen,
  },
  bookingCode: {
    fontFamily: Fonts.sansMedium,
    fontSize: 10.5,
    color: Colors.warmBrown,
    marginTop: 2,
  },
});
