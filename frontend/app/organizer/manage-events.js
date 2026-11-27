import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import Colors from '../../constants/Colors';
import { resolveMediaUrl } from '../../constants/Config';
import { Fonts, Radius } from '../../constants/Theme';
import { eventService, organizerService } from '../../services/endpoints';
import { formatEventDate, formatINR } from '../../utils/formatters';
import HeaderBar from '../../components/navigation/HeaderBar';
import EmptyState from '../../components/common/EmptyState';
import SkeletonCard from '../../components/common/SkeletonCard';

export default function ManageEventsScreen() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await organizerService.getEvents();
      setEvents(res.events || []);
    } catch (_) {
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadEvents();
    }, [loadEvents])
  );

  const handleDelete = (ev) => {
    Alert.alert(
      'Remove Event',
      `Are you sure you want to delete or cancel "${ev.title}"?`,
      [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Confirm',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await eventService.deleteEvent(ev._id);
              Alert.alert('Done', res.message);
              loadEvents();
            } catch (err) {
              Alert.alert('Error', err.friendlyMessage || 'Could not remove event.');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <HeaderBar
        title="Manage Events"
        subtitle={`${events.length} Total`}
        rightIcon="add"
        onRightPress={() => router.push('/organizer/create-event')}
      />

      {loading && events.length === 0 ? (
        <View style={{ padding: 18, gap: 14 }}>
          <SkeletonCard height={150} />
          <SkeletonCard height={150} />
        </View>
      ) : (
        <FlatList
          data={events}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={loadEvents}
              tintColor={Colors.forestGreen}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="calendar-outline"
              title="No Events Published"
              subtitle="Create your first curated experience to start accepting guest reservations."
              actionLabel="Create Event"
              onAction={() => router.push('/organizer/create-event')}
            />
          }
          renderItem={({ item }) => {
            const pct = item.totalCapacity
              ? Math.round((item.ticketsSold / item.totalCapacity) * 100)
              : 0;
            return (
              <View style={styles.card}>
                <View style={styles.topRow}>
                  <Image
                    source={{ uri: resolveMediaUrl(item.coverImage) }}
                    style={styles.thumb}
                    contentFit="cover"
                  />
                  <View style={{ flex: 1 }}>
                    <View style={styles.badgeRow}>
                      <Text style={styles.cat}>{item.category}</Text>
                      <Text
                        style={[
                          styles.status,
                          item.status === 'cancelled' && { color: Colors.error },
                        ]}
                      >
                        {item.status.toUpperCase()}
                      </Text>
                    </View>
                    <Text style={styles.title} numberOfLines={2}>
                      {item.title}
                    </Text>
                    <Text style={styles.meta}>
                      {formatEventDate(item.date)} · {item.venue?.city}
                    </Text>
                    <Text style={styles.price}>From {formatINR(item.minPrice)}</Text>
                  </View>
                </View>

                <View style={styles.progressWrap}>
                  <View style={styles.progressHeader}>
                    <Text style={styles.progressLabel}>
                      {item.ticketsSold} / {item.totalCapacity} passes sold
                    </Text>
                    <Text style={styles.progressPct}>{pct}%</Text>
                  </View>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${pct}%` }]} />
                  </View>
                </View>

                <View style={styles.actions}>
                  <Pressable
                    onPress={() =>
                      router.push({ pathname: '/organizer/create-event', params: { eventId: item._id } })
                    }
                    style={styles.btn}
                  >
                    <Ionicons name="create-outline" size={16} color={Colors.forestGreen} />
                    <Text style={styles.btnText}>Edit</Text>
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      router.push({ pathname: '/organizer/attendees', params: { eventId: item._id } })
                    }
                    style={styles.btn}
                  >
                    <Ionicons name="people-outline" size={16} color={Colors.forestGreen} />
                    <Text style={styles.btnText}>Attendees</Text>
                  </Pressable>
                  <Pressable onPress={() => handleDelete(item)} style={styles.btnDanger}>
                    <Ionicons name="trash-outline" size={16} color={Colors.error} />
                  </Pressable>
                </View>
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.ivory },
  list: { padding: 18, gap: 14, paddingBottom: 32 },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    padding: 14,
  },
  topRow: { flexDirection: 'row', gap: 12 },
  thumb: {
    width: 82,
    height: 92,
    borderRadius: Radius.sm,
    backgroundColor: Colors.champagne,
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  cat: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: Colors.mutedGold,
  },
  status: {
    fontFamily: Fonts.sansBold,
    fontSize: 10,
    color: Colors.success,
  },
  title: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 17,
    color: Colors.textDark,
  },
  meta: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  price: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    color: Colors.forestGreen,
    marginTop: 4,
  },
  progressWrap: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.champagne,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressLabel: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    color: Colors.textMuted,
  },
  progressPct: {
    fontFamily: Fonts.sansBold,
    fontSize: 12,
    color: Colors.forestGreen,
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.champagne,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: Colors.forestGreen,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    backgroundColor: Colors.surfaceElevated,
  },
  btnText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12.5,
    color: Colors.forestGreen,
  },
  btnDanger: {
    width: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.errorSoft,
    backgroundColor: Colors.errorSoft,
  },
});
