import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import QRCode from 'react-native-qrcode-svg';
import Colors from '../../constants/Colors';
import { Fonts, Radius, Shadows } from '../../constants/Theme';
import { resolveMediaUrl } from '../../constants/Config';
import { formatEventDate } from '../../utils/formatters';

export default function TicketPassCard({ ticket, onPress, compact = false }) {
  const event = ticket.event || {};
  const booking = ticket.booking || {};

  const statusMeta = {
    valid: { label: 'CONFIRMED', bg: Colors.successSoft, color: Colors.success },
    used: { label: 'CHECKED IN', bg: Colors.champagne, color: Colors.warmBrown },
    cancelled: { label: 'CANCELLED', bg: Colors.errorSoft, color: Colors.error },
  }[ticket.status] || { label: 'CONFIRMED', bg: Colors.successSoft, color: Colors.success };

  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={styles.topBand}>
        <Image
          source={{ uri: resolveMediaUrl(event.coverImage) }}
          style={styles.cover}
          contentFit="cover"
        />
        <View style={styles.topOverlay} />
        <View style={styles.topContent}>
          <View style={[styles.statusBadge, { backgroundColor: statusMeta.bg }]}>
            <Text style={[styles.statusText, { color: statusMeta.color }]}>{statusMeta.label}</Text>
          </View>
          <Text style={styles.tierLabel}>{ticket.tierName}</Text>
          <Text style={styles.eventTitle} numberOfLines={2}>
            {event.title || 'EventSphere Experience'}
          </Text>
        </View>
      </View>

      <View style={styles.metaGrid}>
        <View style={styles.metaCell}>
          <Text style={styles.metaLabel}>DATE & TIME</Text>
          <Text style={styles.metaValue}>
            {formatEventDate(event.date)} · {event.time || '19:30'}
          </Text>
        </View>
        <View style={styles.metaCell}>
          <Text style={styles.metaLabel}>VENUE</Text>
          <Text style={styles.metaValue} numberOfLines={1}>
            {event.venue?.name}, {event.venue?.city}
          </Text>
        </View>
        <View style={styles.metaCell}>
          <Text style={styles.metaLabel}>GUEST</Text>
          <Text style={styles.metaValue}>{ticket.holderName}</Text>
        </View>
        <View style={styles.metaCell}>
          <Text style={styles.metaLabel}>BOOKING ID</Text>
          <Text style={styles.metaValue}>{booking.bookingCode || ticket.ticketCode}</Text>
        </View>
      </View>

      <View style={styles.perforation}>
        <View style={styles.notchLeft} />
        <View style={styles.dashedLine} />
        <View style={styles.notchRight} />
      </View>

      <View style={styles.qrSection}>
        <View style={styles.qrBox}>
          <QRCode
            value={ticket.qrPayload || ticket.ticketCode}
            size={compact ? 96 : 148}
            color={Colors.forestGreen}
            backgroundColor={Colors.ivory}
          />
        </View>
        <Text style={styles.ticketCode}>{ticket.ticketCode}</Text>
        <Text style={styles.qrHint}>Present this pass at the private concierge entrance</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.mutedGold,
    overflow: 'hidden',
    ...Shadows.card,
  },
  topBand: {
    height: 145,
    position: 'relative',
    backgroundColor: Colors.forestGreen,
  },
  cover: {
    ...StyleSheet.absoluteFillObject,
  },
  topOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(26, 39, 31, 0.72)',
  },
  topContent: {
    flex: 1,
    padding: 16,
    justifyContent: 'flex-end',
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.xs,
    marginBottom: 'auto',
  },
  statusText: {
    fontFamily: Fonts.sansBold,
    fontSize: 10,
    letterSpacing: 1.2,
  },
  tierLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.3,
    textTransform: 'uppercase',
    color: Colors.mutedGold,
    marginBottom: 4,
  },
  eventTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 21,
    lineHeight: 26,
    color: Colors.ivory,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 14,
  },
  metaCell: {
    width: '46%',
  },
  metaLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.1,
    color: Colors.warmBrown,
    marginBottom: 3,
  },
  metaValue: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    color: Colors.textDark,
  },
  perforation: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 20,
    position: 'relative',
  },
  notchLeft: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.ivory,
    marginLeft: -8,
    borderRightWidth: 1,
    borderColor: Colors.borderGold,
  },
  dashedLine: {
    flex: 1,
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.mutedGold,
    marginHorizontal: 6,
  },
  notchRight: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.ivory,
    marginRight: -8,
    borderLeftWidth: 1,
    borderColor: Colors.borderGold,
  },
  qrSection: {
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 16,
    backgroundColor: Colors.surfaceElevated,
  },
  qrBox: {
    padding: 12,
    backgroundColor: Colors.ivory,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.mutedGold,
  },
  ticketCode: {
    fontFamily: Fonts.sansBold,
    fontSize: 14,
    letterSpacing: 2,
    color: Colors.forestGreen,
    marginTop: 12,
  },
  qrHint: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 4,
    textAlign: 'center',
  },
});
