import React, { useEffect, useRef } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Colors from '../../constants/Colors';
import { Fonts, Radius } from '../../constants/Theme';
import { useBooking } from '../../context/BookingContext';
import TicketPassCard from '../../components/booking/TicketPassCard';
import LuxuryButton from '../../components/common/LuxuryButton';

export default function ConfirmationScreen() {
  const { activeBooking, confirmedTickets, draftEvent, clearDraft } = useBooking();
  const scale = useRef(new Animated.Value(0.6)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, friction: 6, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 500, useNativeDriver: true }),
    ]).start();
  }, [scale, opacity]);

  const enrichedTickets = confirmedTickets.map((t) => ({
    ...t,
    event: t.event?.title ? t.event : draftEvent,
    booking: activeBooking,
  }));

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.hero, { opacity, transform: [{ scale }] }]}>
          <View style={styles.checkCircle}>
            <Ionicons name="checkmark" size={34} color={Colors.forestGreen} />
          </View>
          <Text style={styles.eyebrow}>RESERVATION CONFIRMED</Text>
          <Text style={styles.title}>Your Passes Are Ready</Text>
          <Text style={styles.sub}>
            Booking Reference {activeBooking?.bookingCode} has been verified and issued.
          </Text>
        </Animated.View>

        <View style={{ gap: 18 }}>
          {enrichedTickets.map((ticket) => (
            <TicketPassCard
              key={ticket._id}
              ticket={ticket}
              onPress={() => router.push(`/booking/ticket/${ticket._id}`)}
            />
          ))}
        </View>

        <View style={styles.actions}>
          <LuxuryButton
            title="View My Tickets"
            onPress={() => {
              clearDraft();
              router.replace('/(tabs)/tickets');
            }}
            size="lg"
          />
          <LuxuryButton
            title="Return to Home"
            variant="outline"
            onPress={() => {
              clearDraft();
              router.replace('/(tabs)');
            }}
            size="md"
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.ivory },
  scroll: { padding: 20, paddingBottom: 40 },
  hero: {
    alignItems: 'center',
    backgroundColor: Colors.forestGreen,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.mutedGold,
    padding: 26,
    marginBottom: 22,
  },
  checkCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.mutedGold,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  eyebrow: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10.5,
    letterSpacing: 1.8,
    color: Colors.mutedGold,
  },
  title: {
    fontFamily: Fonts.serifBold,
    fontSize: 26,
    color: Colors.ivory,
    marginTop: 6,
    textAlign: 'center',
  },
  sub: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13.5,
    lineHeight: 20,
    color: Colors.champagne,
    textAlign: 'center',
    marginTop: 6,
  },
  actions: {
    marginTop: 24,
    gap: 12,
  },
});
