import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import Colors from '../../constants/Colors';
import { Fonts, Radius } from '../../constants/Theme';
import { bookingService } from '../../services/endpoints';
import { useAuth } from '../../context/AuthContext';
import TicketPassCard from '../../components/booking/TicketPassCard';
import EmptyState from '../../components/common/EmptyState';
import SkeletonCard from '../../components/common/SkeletonCard';

const TABS = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'past', label: 'Past' },
  { key: 'cancelled', label: 'Cancelled' },
];

export default function TicketsScreen() {
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('upcoming');
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadTickets = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError('');
    try {
      const res = await bookingService.getMyTickets();
      setTickets(res.tickets || []);
    } catch (err) {
      setError(err.friendlyMessage || 'Unable to load your tickets.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      loadTickets();
    }, [loadTickets])
  );

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>DIGITAL CONCIERGE</Text>
          <Text style={styles.heading}>My Tickets</Text>
        </View>
        <View style={{ padding: 18 }}>
          <EmptyState
            icon="ticket-outline"
            title="Sign In to View Passes"
            subtitle="Access your confirmed QR passes, seating details, and reservation history."
            actionLabel="Sign In"
            onAction={() => router.push('/(auth)/login')}
          />
        </View>
      </SafeAreaView>
    );
  }

  const now = new Date();
  const filtered = tickets.filter((t) => {
    const evDate = t.event?.date ? new Date(t.event.date) : now;
    if (activeTab === 'cancelled') return t.status === 'cancelled';
    if (activeTab === 'past') return t.status !== 'cancelled' && (evDate < now || t.status === 'used');
    return t.status === 'valid' && evDate >= now;
  });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>DIGITAL CONCIERGE</Text>
        <Text style={styles.heading}>My Tickets</Text>

        <View style={styles.segmentWrap}>
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={[styles.segmentBtn, active && styles.segmentActive]}
              >
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {loading && tickets.length === 0 ? (
        <View style={{ padding: 18, gap: 14 }}>
          <SkeletonCard height={280} />
        </View>
      ) : error ? (
        <View style={{ padding: 18 }}>
          <EmptyState
            icon="alert-circle-outline"
            title="Could Not Load Tickets"
            subtitle={error}
            actionLabel="Retry"
            onAction={loadTickets}
          />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={{ height: 18 }} />}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={loadTickets}
              tintColor={Colors.forestGreen}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="ticket-outline"
              title={`No ${activeTab} tickets`}
              subtitle={
                activeTab === 'upcoming'
                  ? 'Reserve a gathering to receive your cryptographic QR admission pass.'
                  : `You have no ${activeTab} passes on record.`
              }
              actionLabel={activeTab === 'upcoming' ? 'Discover Events' : undefined}
              onAction={activeTab === 'upcoming' ? () => router.push('/(tabs)/explore') : undefined}
            />
          }
          renderItem={({ item }) => (
            <TicketPassCard
              ticket={item}
              compact
              onPress={() => router.push(`/booking/ticket/${item._id}`)}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.ivory },
  header: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderGold,
  },
  eyebrow: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.5,
    color: Colors.mutedGold,
  },
  heading: {
    fontFamily: Fonts.serifBold,
    fontSize: 26,
    color: Colors.textDark,
    marginBottom: 14,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    padding: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Radius.xs,
    alignItems: 'center',
  },
  segmentActive: {
    backgroundColor: Colors.forestGreen,
  },
  segmentText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12.5,
    color: Colors.warmBrown,
  },
  segmentTextActive: {
    color: Colors.ivory,
  },
  list: {
    padding: 18,
    paddingBottom: 32,
  },
});
