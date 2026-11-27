import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Linking,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import Colors from '../../constants/Colors';
import { Fonts, Radius, Shadows } from '../../constants/Theme';
import { resolveMediaUrl } from '../../constants/Config';
import { eventService } from '../../services/endpoints';
import { formatEventDate, formatINR } from '../../utils/formatters';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import { useBooking } from '../../context/BookingContext';
import LuxuryButton from '../../components/common/LuxuryButton';
import GoldDivider from '../../components/common/GoldDivider';
import EventCard from '../../components/event/EventCard';
import EmptyState from '../../components/common/EmptyState';
import SkeletonCard from '../../components/common/SkeletonCard';

let MapViewComponent = null;
let MarkerComponent = null;
if (Platform.OS !== 'web') {
  try {
    const maps = require('react-native-maps');
    MapViewComponent = maps.default;
    MarkerComponent = maps.Marker;
  } catch (_) {}
}

export default function EventDetailsScreen() {
  const { id } = useLocalSearchParams();
  const { isAuthenticated } = useAuth();
  const { isSaved, toggleSave } = useWishlist();
  const { startBookingDraft } = useBooking();

  const [event, setEvent] = useState(null);
  const [similarEvents, setSimilarEvents] = useState([]);
  const [quantities, setQuantities] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const scrollY = useRef(new Animated.Value(0)).current;

  const loadEvent = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await eventService.getById(id);
      setEvent(res.event);
      setSimilarEvents(res.similarEvents || []);
      // Pre-select 1st available tier with quantity 1 for frictionless preview
      const firstAvailable = res.event?.ticketTiers?.find((t) => t.availableQuantity > 0);
      if (firstAvailable) {
        setQuantities({ [firstAvailable.name]: 1 });
      }
    } catch (err) {
      setError(err.friendlyMessage || 'Could not load event details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const saved = event ? isSaved(event._id) : false;

  const handleToggleSave = async () => {
    if (!isAuthenticated) {
      router.push('/(auth)/login');
      return;
    }
    if (!event) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      await toggleSave(event);
    } catch (_) {}
  };

  const handleShare = async () => {
    if (!event) return;
    try {
      await Share.share({
        title: event.title,
        message: `Join me at ${event.title} on ${formatEventDate(event.date)} at ${event.venue?.name}, ${event.venue?.city}. Curated on EventSphere.`,
      });
    } catch (_) {}
  };

  const openDirections = () => {
    if (!event?.venue) return;
    const { latitude, longitude, name } = event.venue;
    const label = encodeURIComponent(name || 'Venue');
    const url = Platform.select({
      ios: `maps:0,0?q=${label}@${latitude},${longitude}`,
      android: `geo:${latitude},${longitude}?q=${latitude},${longitude}(${label})`,
      default: `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`,
    });
    Linking.openURL(url).catch(() => {});
  };

  const adjustTier = (tier, delta) => {
    Haptics.selectionAsync().catch(() => {});
    setQuantities((prev) => {
      const curr = prev[tier.name] || 0;
      const nextVal = Math.max(0, Math.min(tier.availableQuantity, Math.min(10, curr + delta)));
      const copy = { ...prev };
      if (nextVal === 0) delete copy[tier.name];
      else copy[tier.name] = nextVal;
      return copy;
    });
  };

  const totalCount = Object.values(quantities).reduce((s, q) => s + q, 0);
  const subtotal = (event?.ticketTiers || []).reduce(
    (s, tier) => s + (quantities[tier.name] || 0) * tier.price,
    0
  );

  const handleProceedToBook = () => {
    if (!isAuthenticated) {
      router.push('/(auth)/login');
      return;
    }
    if (!event) return;
    const chosen =
      totalCount > 0
        ? quantities
        : event.ticketTiers?.[0]?.availableQuantity > 0
        ? { [event.ticketTiers[0].name]: 1 }
        : {};
    if (Object.keys(chosen).length === 0) return;
    startBookingDraft(event, chosen);
    router.push('/booking/checkout');
  };

  const headerOpacity = scrollY.interpolate({
    inputRange: [160, 250],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={{ padding: 18, gap: 16 }}>
          <SkeletonCard height={320} />
          <SkeletonCard height={180} />
        </View>
      </SafeAreaView>
    );
  }

  if (error || !event) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={{ padding: 18 }}>
          <EmptyState
            icon="alert-circle-outline"
            title="Event Unavailable"
            subtitle={error || 'This gathering could not be located.'}
            actionLabel="Go Back"
            onAction={() => router.back()}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.root}>
      {/* Sticky Animated Header */}
      <Animated.View style={[styles.stickyBar, { opacity: headerOpacity }]}>
        <SafeAreaView edges={['top']} style={styles.stickyInner}>
          <View style={{ width: 42 }} />
          <Text style={styles.stickyTitle} numberOfLines={1}>
            {event.title}
          </Text>
          <View style={{ width: 84 }} />
        </SafeAreaView>
      </Animated.View>

      {/* Floating Navigation Overlay */}
      <SafeAreaView edges={['top']} style={styles.floatingNav} pointerEvents="box-none">
        <Pressable onPress={() => router.back()} style={styles.navBtn}>
          <Ionicons name="arrow-back" size={20} color={Colors.ivory} />
        </Pressable>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable onPress={handleShare} style={styles.navBtn}>
            <Ionicons name="share-outline" size={19} color={Colors.ivory} />
          </Pressable>
          <Pressable onPress={handleToggleSave} style={styles.navBtn}>
            <Ionicons
              name={saved ? 'bookmark' : 'bookmark-outline'}
              size={19}
              color={saved ? Colors.mutedGold : Colors.ivory}
            />
          </Pressable>
        </View>
      </SafeAreaView>

      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
          useNativeDriver: false,
        })}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        <View style={styles.coverWrap}>
          <Image
            source={{ uri: resolveMediaUrl(event.coverImage) }}
            style={styles.coverImage}
            contentFit="cover"
          />
          <View style={styles.coverScrim} />
          <View style={styles.coverFooter}>
            <View style={styles.badgeRow}>
              <View style={styles.goldBadge}>
                <Text style={styles.goldBadgeText}>{event.category}</Text>
              </View>
              <View style={styles.typeBadge}>
                <Text style={styles.typeBadgeText}>{event.eventType}</Text>
              </View>
            </View>
            <Text style={styles.title}>{event.title}</Text>
            {event.subtitle ? <Text style={styles.subtitle}>{event.subtitle}</Text> : null}
          </View>
        </View>

        <View style={styles.body}>
          {/* Key Info Grid */}
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <View style={styles.infoIcon}>
                <Ionicons name="calendar-outline" size={18} color={Colors.forestGreen} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoLabel}>DATE & TIME</Text>
                <Text style={styles.infoValue}>
                  {formatEventDate(event.date)} · {event.time}
                </Text>
              </View>
            </View>

            <GoldDivider style={{ marginVertical: 12 }} />

            <View style={styles.infoRow}>
              <View style={styles.infoIcon}>
                <Ionicons name="location-outline" size={18} color={Colors.forestGreen} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoLabel}>VENUE</Text>
                <Text style={styles.infoValue}>{event.venue?.name}</Text>
                <Text style={styles.infoSub}>
                  {event.venue?.address}, {event.venue?.city}
                </Text>
              </View>
              <Pressable onPress={openDirections} style={styles.mapPill}>
                <Text style={styles.mapPillText}>Directions</Text>
              </Pressable>
            </View>

            {event.dressCode ? (
              <>
                <GoldDivider style={{ marginVertical: 12 }} />
                <View style={styles.infoRow}>
                  <View style={styles.infoIcon}>
                    <Ionicons name="ribbon-outline" size={18} color={Colors.forestGreen} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.infoLabel}>ATTIRE & ENTRY</Text>
                    <Text style={styles.infoValue}>
                      {event.dressCode} · {event.ageLimit || '18+'}
                    </Text>
                  </View>
                </View>
              </>
            ) : null}
          </View>

          {/* Organizer Card */}
          <View style={styles.organizerCard}>
            <View style={styles.orgBadge}>
              <Text style={styles.orgInitial}>
                {(event.organizerProfile?.organizationName || event.organizer?.name || 'E')
                  .slice(0, 1)
                  .toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={styles.orgName}>
                  {event.organizerProfile?.organizationName || event.organizer?.name}
                </Text>
                {event.organizerProfile?.verified ? (
                  <Ionicons name="checkmark-circle" size={15} color={Colors.mutedGold} />
                ) : null}
              </View>
              <Text style={styles.orgTag} numberOfLines={2}>
                {event.organizerProfile?.tagline || 'Curated EventSphere Host'}
              </Text>
            </View>
            <View style={styles.ratingPill}>
              <Ionicons name="star" size={12} color={Colors.mutedGold} />
              <Text style={styles.ratingText}>
                {event.organizerProfile?.rating || '4.9'}
              </Text>
            </View>
          </View>

          {/* Description */}
          <Text style={styles.sectionTitle}>About This Gathering</Text>
          <Text style={styles.description}>{event.description}</Text>

          {/* Highlights */}
          {event.highlights?.length > 0 ? (
            <View style={styles.sectionBlock}>
              <Text style={styles.sectionTitle}>Distinguished Highlights</Text>
              {event.highlights.map((h, i) => (
                <View key={i} style={styles.highlightRow}>
                  <Ionicons name="sparkles" size={14} color={Colors.mutedGold} />
                  <Text style={styles.highlightText}>{h}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {/* Schedule */}
          {event.schedule?.length > 0 ? (
            <View style={styles.sectionBlock}>
              <Text style={styles.sectionTitle}>Evening Programme</Text>
              <View style={styles.scheduleCard}>
                {event.schedule.map((item, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.scheduleRow,
                      idx < event.schedule.length - 1 && styles.scheduleBorder,
                    ]}
                  >
                    <Text style={styles.scheduleTime}>{item.time}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.scheduleTitle}>{item.title}</Text>
                      {item.description ? (
                        <Text style={styles.scheduleDesc}>{item.description}</Text>
                      ) : null}
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {/* Map Integration */}
          <View style={styles.sectionBlock}>
            <View style={styles.mapHeader}>
              <Text style={styles.sectionTitle}>Location & Arrival</Text>
              <Pressable onPress={openDirections}>
                <Text style={styles.openMapLink}>Open Google Maps →</Text>
              </Pressable>
            </View>
            <View style={styles.mapFrame}>
              {MapViewComponent && event.venue?.latitude && event.venue?.longitude ? (
                <MapViewComponent
                  style={styles.map}
                  initialRegion={{
                    latitude: Number(event.venue.latitude),
                    longitude: Number(event.venue.longitude),
                    latitudeDelta: 0.015,
                    longitudeDelta: 0.015,
                  }}
                >
                  <MarkerComponent
                    coordinate={{
                      latitude: Number(event.venue.latitude),
                      longitude: Number(event.venue.longitude),
                    }}
                    title={event.venue.name}
                    description={event.venue.address}
                  />
                </MapViewComponent>
              ) : (
                <Pressable onPress={openDirections} style={styles.mapFallback}>
                  <Ionicons name="map-outline" size={28} color={Colors.mutedGold} />
                  <Text style={styles.mapFallbackTitle}>{event.venue?.name}</Text>
                  <Text style={styles.mapFallbackSub}>Tap to open venue pin in Maps</Text>
                </Pressable>
              )}
            </View>
          </View>

          {/* Ticket Tiers */}
          <View style={styles.sectionBlock}>
            <Text style={styles.sectionTitle}>Select Passes</Text>
            {event.ticketTiers?.map((tier) => {
              const qty = quantities[tier.name] || 0;
              const soldOut = tier.availableQuantity <= 0;
              return (
                <View key={tier.name} style={[styles.tierCard, qty > 0 && styles.tierCardSelected]}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text style={styles.tierName}>{tier.name}</Text>
                      <Text style={styles.tierAvail}>
                        {soldOut ? 'Sold Out' : `${tier.availableQuantity} remaining`}
                      </Text>
                    </View>
                    {tier.description ? (
                      <Text style={styles.tierDesc}>{tier.description}</Text>
                    ) : null}
                    {tier.perks?.length > 0 ? (
                      <Text style={styles.tierPerks}>{tier.perks.join(' · ')}</Text>
                    ) : null}
                    <Text style={styles.tierPrice}>{formatINR(tier.price)}</Text>
                  </View>

                  <View style={styles.stepper}>
                    <Pressable
                      onPress={() => adjustTier(tier, -1)}
                      disabled={qty === 0}
                      style={[styles.stepBtn, qty === 0 && { opacity: 0.35 }]}
                    >
                      <Ionicons name="remove" size={16} color={Colors.forestGreen} />
                    </Pressable>
                    <Text style={styles.stepValue}>{qty}</Text>
                    <Pressable
                      onPress={() => adjustTier(tier, 1)}
                      disabled={soldOut || qty >= tier.availableQuantity}
                      style={[
                        styles.stepBtn,
                        (soldOut || qty >= tier.availableQuantity) && { opacity: 0.35 },
                      ]}
                    >
                      <Ionicons name="add" size={16} color={Colors.forestGreen} />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>

          {/* Similar Events */}
          {similarEvents.length > 0 ? (
            <View style={styles.sectionBlock}>
              <Text style={styles.sectionTitle}>You May Also Appreciate</Text>
              <Animated.FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                data={similarEvents}
                keyExtractor={(item) => item._id}
                renderItem={({ item, index }) => (
                  <EventCard event={item} variant="horizontal" index={index} />
                )}
              />
            </View>
          ) : null}
        </View>
      </Animated.ScrollView>

      {/* Sticky Bottom Booking Bar */}
      <SafeAreaView edges={['bottom']} style={styles.bottomBar}>
        <View>
          <Text style={styles.bottomCaption}>
            {totalCount > 0 ? `${totalCount} Pass${totalCount > 1 ? 'es' : ''} Selected` : 'Starting From'}
          </Text>
          <Text style={styles.bottomAmount}>
            {totalCount > 0 ? formatINR(subtotal) : formatINR(event.minPrice)}
          </Text>
        </View>
        <LuxuryButton
          title="Book Tickets"
          variant="primary"
          onPress={handleProceedToBook}
          disabled={event.ticketTiers?.every((t) => t.availableQuantity <= 0)}
          style={{ minWidth: 170 }}
        />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.ivory },
  safe: { flex: 1, backgroundColor: Colors.ivory },
  stickyBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    backgroundColor: Colors.forestGreen,
    borderBottomWidth: 1,
    borderBottomColor: Colors.mutedGold,
  },
  stickyInner: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },
  stickyTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: Fonts.serifSemiBold,
    fontSize: 17,
    color: Colors.ivory,
  },
  floatingNav: {
    position: 'absolute',
    top: 8,
    left: 16,
    right: 16,
    zIndex: 30,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  navBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(36, 53, 43, 0.78)',
    borderWidth: 1,
    borderColor: Colors.borderGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverWrap: {
    height: 360,
    position: 'relative',
    backgroundColor: Colors.forestGreen,
  },
  coverImage: {
    ...StyleSheet.absoluteFillObject,
  },
  coverScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(20, 31, 24, 0.56)',
  },
  coverFooter: {
    marginTop: 'auto',
    padding: 20,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  goldBadge: {
    backgroundColor: Colors.mutedGold,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.xs,
  },
  goldBadgeText: {
    fontFamily: Fonts.sansBold,
    fontSize: 10,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: Colors.forestGreen,
  },
  typeBadge: {
    backgroundColor: 'rgba(36, 53, 43, 0.85)',
    borderWidth: 1,
    borderColor: Colors.mutedGold,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.xs,
  },
  typeBadgeText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: Colors.ivory,
  },
  title: {
    fontFamily: Fonts.serifBold,
    fontSize: 28,
    lineHeight: 34,
    color: Colors.ivory,
  },
  subtitle: {
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
    color: Colors.champagne,
    marginTop: 6,
  },
  body: {
    padding: 18,
  },
  infoCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    padding: 16,
    marginBottom: 16,
    ...Shadows.subtle,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.ivory,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: Colors.warmBrown,
  },
  infoValue: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    color: Colors.textDark,
    marginTop: 2,
  },
  infoSub: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  mapPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.mutedGold,
    backgroundColor: Colors.surfaceElevated,
  },
  mapPillText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    color: Colors.forestGreen,
  },
  organizerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.forestGreen,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.mutedGold,
    padding: 14,
    gap: 12,
    marginBottom: 22,
  },
  orgBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.deepOlive,
    borderWidth: 1,
    borderColor: Colors.mutedGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orgInitial: {
    fontFamily: Fonts.serifBold,
    fontSize: 18,
    color: Colors.mutedGold,
  },
  orgName: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 16,
    color: Colors.ivory,
  },
  orgTag: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12,
    color: Colors.champagne,
    marginTop: 2,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.deepOlive,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.xs,
  },
  ratingText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    color: Colors.ivory,
  },
  sectionBlock: {
    marginTop: 24,
  },
  sectionTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 21,
    color: Colors.textDark,
    marginBottom: 10,
  },
  description: {
    fontFamily: Fonts.sansRegular,
    fontSize: 15,
    lineHeight: 23,
    color: Colors.textDark,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 8,
  },
  highlightText: {
    flex: 1,
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.textDark,
  },
  scheduleCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    paddingHorizontal: 16,
  },
  scheduleRow: {
    flexDirection: 'row',
    paddingVertical: 14,
    gap: 14,
  },
  scheduleBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.champagne,
  },
  scheduleTime: {
    fontFamily: Fonts.sansBold,
    fontSize: 13,
    color: Colors.mutedGold,
    width: 54,
  },
  scheduleTitle: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    color: Colors.textDark,
  },
  scheduleDesc: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12.5,
    color: Colors.textMuted,
    marginTop: 2,
  },
  mapHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  openMapLink: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    color: Colors.forestGreen,
    marginBottom: 8,
  },
  mapFrame: {
    height: 170,
    borderRadius: Radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderGold,
    backgroundColor: Colors.surfaceElevated,
  },
  map: {
    flex: 1,
  },
  mapFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  mapFallbackTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 16,
    color: Colors.textDark,
    marginTop: 8,
  },
  mapFallbackSub: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 3,
  },
  tierCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    padding: 15,
    marginBottom: 12,
  },
  tierCardSelected: {
    borderColor: Colors.forestGreen,
    backgroundColor: '#FFFDF8',
  },
  tierName: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 17,
    color: Colors.textDark,
  },
  tierAvail: {
    fontFamily: Fonts.sansMedium,
    fontSize: 11,
    color: Colors.warmBrown,
    backgroundColor: Colors.champagne,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  tierDesc: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 4,
  },
  tierPerks: {
    fontFamily: Fonts.sansMedium,
    fontSize: 11.5,
    color: Colors.deepOlive,
    marginTop: 4,
  },
  tierPrice: {
    fontFamily: Fonts.serifBold,
    fontSize: 18,
    color: Colors.forestGreen,
    marginTop: 8,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.ivory,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    padding: 4,
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: Radius.xs,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
    minWidth: 18,
    textAlign: 'center',
    color: Colors.textDark,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.borderGold,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...Shadows.card,
  },
  bottomCaption: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: Colors.warmBrown,
  },
  bottomAmount: {
    fontFamily: Fonts.serifBold,
    fontSize: 22,
    color: Colors.forestGreen,
  },
});
