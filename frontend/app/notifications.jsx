import React from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Colors from '../constants/Colors';
import { Fonts, Radius } from '../constants/Theme';
import { useNotifications } from '../context/NotificationContext';
import HeaderBar from '../components/navigation/HeaderBar';
import EmptyState from '../components/common/EmptyState';

const TYPE_ICON = {
  booking_confirmed: 'ticket-outline',
  payment_confirmed: 'card-outline',
  event_reminder: 'alarm-outline',
  event_updated: 'information-circle-outline',
  booking_cancelled: 'close-circle-outline',
  organizer_alert: 'sparkles-outline',
};

export default function NotificationsScreen() {
  const { notifications, loading, fetchNotifications, markAsRead, markAllAsRead } =
    useNotifications();

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <HeaderBar
        title="Dispatches"
        subtitle="Reservations & Reminders"
        rightIcon="checkmark-done-outline"
        onRightPress={markAllAsRead}
      />

      <FlatList
        data={notifications}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={fetchNotifications}
            tintColor={Colors.forestGreen}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon="notifications-outline"
            title="All Caught Up"
            subtitle="Reservation confirmations, payment receipts, and event reminders will appear here."
          />
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => {
              markAsRead(item._id);
              if (item.relatedEvent?._id || item.relatedEvent) {
                router.push(`/event/${item.relatedEvent._id || item.relatedEvent}`);
              }
            }}
            style={[styles.card, !item.isRead && styles.cardUnread]}
          >
            <View style={styles.iconCircle}>
              <Ionicons
                name={TYPE_ICON[item.type] || 'notifications-outline'}
                size={18}
                color={Colors.forestGreen}
              />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.topRow}>
                <Text style={styles.title}>{item.title}</Text>
                {!item.isRead ? <View style={styles.dot} /> : null}
              </View>
              <Text style={styles.msg}>{item.message}</Text>
              <Text style={styles.time}>
                {new Date(item.createdAt).toLocaleString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
            </View>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.ivory },
  list: { padding: 18, gap: 12 },
  card: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    padding: 14,
    gap: 12,
  },
  cardUnread: {
    backgroundColor: '#FFFDF6',
    borderColor: Colors.mutedGold,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.ivory,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 16,
    color: Colors.textDark,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.mutedGold,
  },
  msg: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13.5,
    lineHeight: 19,
    color: Colors.textMuted,
    marginTop: 4,
  },
  time: {
    fontFamily: Fonts.sansMedium,
    fontSize: 11,
    color: Colors.warmBrown,
    marginTop: 6,
  },
});
