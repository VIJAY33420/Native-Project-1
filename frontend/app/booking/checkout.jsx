import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Colors from '../../constants/Colors';
import { Fonts, Radius } from '../../constants/Theme';
import { resolveMediaUrl } from '../../constants/Config';
import { formatEventDate, formatINR } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import { useBooking } from '../../context/BookingContext';
import { useNotifications } from '../../context/NotificationContext';
import { bookingService } from '../../services/endpoints';
import HeaderBar from '../../components/navigation/HeaderBar';
import LuxuryInput from '../../components/common/LuxuryInput';
import LuxuryButton from '../../components/common/LuxuryButton';
import GoldDivider from '../../components/common/GoldDivider';
import EmptyState from '../../components/common/EmptyState';

export default function CheckoutScreen() {
  const { user } = useAuth();
  const {
    draftEvent,
    getDraftSummary,
    reserveAndCreateBooking,
    setConfirmedTickets,
    setActiveBooking,
  } = useBooking();
  const { fetchNotifications, scheduleLocalReminder } = useNotifications();

  const [guestName, setGuestName] = useState(user?.name || '');
  const [guestEmail, setGuestEmail] = useState(user?.email || '');
  const [guestPhone, setGuestPhone] = useState(user?.phone || '');
  const [loading, setLoading] = useState(false);
  const [paymentModal, setPaymentModal] = useState(null); // { booking, order }

  const idempotencyKey = useMemo(
    () => `idem_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    []
  );

  const summary = getDraftSummary();

  if (!draftEvent || summary.items.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <HeaderBar title="Checkout" />
        <View style={{ padding: 18 }}>
          <EmptyState
            icon="ticket-outline"
            title="No Passes Selected"
            subtitle="Select ticket tiers on an event page to proceed to checkout."
            actionLabel="Explore Events"
            onAction={() => router.replace('/(tabs)/explore')}
          />
        </View>
      </SafeAreaView>
    );
  }

  const handleConfirmAndPay = async () => {
    if (!guestName.trim() || !guestEmail.trim() || !guestPhone.trim()) {
      Alert.alert('Guest Details Required', 'Please complete name, email, and phone number.');
      return;
    }

    setLoading(true);
    try {
      const booking = await reserveAndCreateBooking(
        { name: guestName.trim(), email: guestEmail.trim(), phone: guestPhone.trim() },
        idempotencyKey
      );
      const orderRes = await bookingService.createPaymentOrder(booking._id);
      setPaymentModal({ booking, order: orderRes.order });
    } catch (err) {
      Alert.alert('Reservation Failed', err.friendlyMessage || 'Could not reserve tickets.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompletePayment = async () => {
    if (!paymentModal) return;
    const { booking, order } = paymentModal;
    setLoading(true);
    try {
      if (order.mode === 'development_simulation') {
        const verifyRes = await bookingService.verifyPayment({
          bookingId: booking._id,
          razorpayOrderId: order.orderId,
          razorpayPaymentId: order.simulationTokens.paymentId,
          razorpaySignature: order.simulationTokens.signature,
          mode: 'development_simulation',
        });

        setActiveBooking(verifyRes.booking);
        setConfirmedTickets(verifyRes.tickets || []);
        setPaymentModal(null);
        await fetchNotifications();
        await scheduleLocalReminder(draftEvent);
        router.replace('/booking/confirmation');
      } else {
        // Real Razorpay test mode flow requires native Razorpay SDK or web checkout with keyId
        Alert.alert(
          'Razorpay Test Order Created',
          `Order ${order.orderId} is ready for Razorpay Checkout (Key: ${order.keyId}). Configure react-native-razorpay in a custom dev client to invoke the native sheet.`
        );
      }
    } catch (err) {
      Alert.alert('Verification Failed', err.friendlyMessage || 'Payment verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSimulateFailure = async () => {
    if (!paymentModal) return;
    setLoading(true);
    try {
      await bookingService.failPayment({
        bookingId: paymentModal.booking._id,
        reason: 'Simulated payment decline by user',
      });
      setPaymentModal(null);
      Alert.alert(
        'Payment Declined',
        'Your reserved seats were safely released back to event inventory.'
      );
    } catch (_) {
      setPaymentModal(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <HeaderBar title="Reservation Checkout" subtitle="Encrypted INR Settlement" />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Event Summary */}
        <View style={styles.eventCard}>
          <Image
            source={{ uri: resolveMediaUrl(draftEvent.coverImage) }}
            style={styles.thumb}
            contentFit="cover"
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.catLabel}>{draftEvent.category}</Text>
            <Text style={styles.evTitle} numberOfLines={2}>
              {draftEvent.title}
            </Text>
            <Text style={styles.evMeta}>
              {formatEventDate(draftEvent.date)} · {draftEvent.time}
            </Text>
            <Text style={styles.evMeta} numberOfLines={1}>
              {draftEvent.venue?.name}, {draftEvent.venue?.city}
            </Text>
          </View>
        </View>

        {/* Attendee Details */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Primary Guest Details</Text>
          <LuxuryInput
            label="Full Name"
            value={guestName}
            onChangeText={setGuestName}
            autoCapitalize="words"
            leftIcon="person-outline"
          />
          <LuxuryInput
            label="Email for Pass Delivery"
            value={guestEmail}
            onChangeText={setGuestEmail}
            keyboardType="email-address"
            leftIcon="mail-outline"
          />
          <LuxuryInput
            label="Phone Number"
            value={guestPhone}
            onChangeText={setGuestPhone}
            keyboardType="phone-pad"
            leftIcon="call-outline"
          />
        </View>

        {/* Price Breakdown */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Reservation Breakdown</Text>
          {summary.items.map((item) => (
            <View key={item.tierName} style={styles.row}>
              <Text style={styles.rowLabel}>
                {item.tierName} × {item.quantity}
              </Text>
              <Text style={styles.rowValue}>{formatINR(item.subtotal)}</Text>
            </View>
          ))}

          <GoldDivider style={{ marginVertical: 12 }} />

          <View style={styles.row}>
            <Text style={styles.rowLabel}>Tickets Subtotal</Text>
            <Text style={styles.rowValue}>{formatINR(summary.subtotal)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Concierge & Platform Fee (2.5%)</Text>
            <Text style={styles.rowValue}>{formatINR(summary.platformFee)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>GST & Applicable Taxes</Text>
            <Text style={styles.rowValue}>{formatINR(summary.taxAmount)}</Text>
          </View>

          <GoldDivider style={{ marginVertical: 12 }} />

          <View style={styles.row}>
            <Text style={styles.totalLabel}>Total Payable (INR)</Text>
            <Text style={styles.totalValue}>{formatINR(summary.totalAmount)}</Text>
          </View>
        </View>

        <View style={styles.securityNote}>
          <Ionicons name="shield-checkmark-outline" size={16} color={Colors.forestGreen} />
          <Text style={styles.securityText}>
            Seats are held atomically. Payment verification is enforced server-side; card credentials are never stored.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <LuxuryButton
          title={`Proceed to Pay ${formatINR(summary.totalAmount)}`}
          onPress={handleConfirmAndPay}
          loading={loading}
          size="lg"
          icon="lock-closed-outline"
        />
      </View>

      {/* Razorpay / Development Payment Modal */}
      <Modal visible={Boolean(paymentModal)} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalBadge}>
              <Text style={styles.modalBadgeText}>
                {paymentModal?.order?.mode === 'razorpay'
                  ? 'RAZORPAY TEST GATEWAY'
                  : 'DEVELOPMENT PAYMENT SIMULATION'}
              </Text>
            </View>

            <Text style={styles.modalTitle}>Authorize Reservation</Text>
            <Text style={styles.modalAmount}>
              {formatINR(paymentModal?.booking?.totalAmount || summary.totalAmount)}
            </Text>
            <Text style={styles.modalSub}>
              Order Ref: {paymentModal?.order?.orderId}
            </Text>

            {paymentModal?.order?.simulationNotice ? (
              <View style={styles.noticeBox}>
                <Ionicons name="information-circle-outline" size={18} color={Colors.warmBrown} />
                <Text style={styles.noticeText}>{paymentModal.order.simulationNotice}</Text>
              </View>
            ) : null}

            <LuxuryButton
              title="Authorize & Issue QR Passes"
              onPress={handleCompletePayment}
              loading={loading}
              variant="primary"
              size="lg"
              style={{ marginTop: 12 }}
            />
            <LuxuryButton
              title="Simulate Payment Failure"
              onPress={handleSimulateFailure}
              disabled={loading}
              variant="outline"
              size="md"
              style={{ marginTop: 10 }}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.ivory },
  scroll: { padding: 18, paddingBottom: 32, gap: 16 },
  eventCard: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    padding: 12,
    gap: 12,
  },
  thumb: {
    width: 88,
    height: 98,
    borderRadius: Radius.sm,
    backgroundColor: Colors.champagne,
  },
  catLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: Colors.mutedGold,
  },
  evTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 17,
    color: Colors.textDark,
    marginVertical: 4,
  },
  evMeta: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12,
    color: Colors.textMuted,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    padding: 18,
  },
  cardTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 19,
    color: Colors.textDark,
    marginBottom: 14,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  rowLabel: {
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
    color: Colors.textMuted,
  },
  rowValue: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    color: Colors.textDark,
  },
  totalLabel: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 17,
    color: Colors.textDark,
  },
  totalValue: {
    fontFamily: Fonts.serifBold,
    fontSize: 21,
    color: Colors.forestGreen,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 6,
  },
  securityText: {
    flex: 1,
    fontFamily: Fonts.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.textMuted,
  },
  footer: {
    padding: 18,
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.borderGold,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 30, 24, 0.65)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: Colors.ivory,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    borderTopWidth: 1,
    borderColor: Colors.mutedGold,
    padding: 24,
    paddingBottom: 34,
  },
  modalBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.forestGreen,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.mutedGold,
    marginBottom: 12,
  },
  modalBadgeText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: Colors.mutedGold,
  },
  modalTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 24,
    color: Colors.textDark,
  },
  modalAmount: {
    fontFamily: Fonts.serifBold,
    fontSize: 32,
    color: Colors.forestGreen,
    marginTop: 6,
  },
  modalSub: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    color: Colors.warmBrown,
    marginTop: 4,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Colors.warningSoft,
    borderWidth: 1,
    borderColor: Colors.mutedGold,
    borderRadius: Radius.xs,
    padding: 12,
    marginTop: 14,
  },
  noticeText: {
    flex: 1,
    fontFamily: Fonts.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.warmBrown,
  },
});
