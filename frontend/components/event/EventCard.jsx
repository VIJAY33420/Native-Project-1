import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import Colors from '../../constants/Colors';
import { Fonts, Radius, Shadows } from '../../constants/Theme';
import { resolveMediaUrl } from '../../constants/Config';
import { formatEventDate, formatINR, formatShortDate } from '../../utils/formatters';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';

export default function EventCard({ event, variant = 'horizontal', index = 0, style }) {
  const { isSaved, toggleSave } = useWishlist();
  const { isAuthenticated } = useAuth();
  const saved = isSaved(event._id);

  const fade = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 380,
        delay: Math.min(index * 55, 250),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 380,
        delay: Math.min(index * 55, 250),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fade, translateY, index]);

  const handleOpen = () => {
    Haptics.selectionAsync().catch(() => {});
    router.push(`/event/${event._id}`);
  };

  const handleSave = async () => {
    if (!isAuthenticated) {
      router.push('/(auth)/login');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      await toggleSave(event);
    } catch (_) {}
  };

  if (variant === 'hero') {
    return (
      <Animated.View style={[{ opacity: fade, transform: [{ translateY }] }, style]}>
        <Pressable onPress={handleOpen} style={styles.heroCard}>
          <Image
            source={{ uri: resolveMediaUrl(event.coverImage) }}
            style={styles.heroImage}
            contentFit="cover"
            transition={300}
          />
          <View style={styles.heroScrim} />
          <View style={styles.heroTopRow}>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>FEATURED SALON</Text>
            </View>
            <Pressable onPress={handleSave} style={styles.saveCircle} hitSlop={8}>
              <Ionicons
                name={saved ? 'bookmark' : 'bookmark-outline'}
                size={18}
                color={saved ? Colors.mutedGold : Colors.ivory}
              />
            </Pressable>
          </View>
          <View style={styles.heroBody}>
            <Text style={styles.heroCategory}>{event.category}</Text>
            <Text style={styles.heroTitle} numberOfLines={2}>
              {event.title}
            </Text>
            <Text style={styles.heroMeta} numberOfLines={1}>
              {formatEventDate(event.date)} · {event.venue?.city}
            </Text>
            <View style={styles.heroCtaRow}>
              <View style={styles.heroExploreBtn}>
                <Text style={styles.heroExploreText}>Explore Event</Text>
                <Ionicons name="arrow-forward" size={14} color={Colors.forestGreen} />
              </View>
              <Text style={styles.heroPrice}>From {formatINR(event.minPrice)}</Text>
            </View>
          </View>
        </Pressable>
      </Animated.View>
    );
  }

  if (variant === 'list') {
    return (
      <Animated.View style={[{ opacity: fade, transform: [{ translateY }] }, style]}>
        <Pressable onPress={handleOpen} style={styles.listCard}>
          <Image
            source={{ uri: resolveMediaUrl(event.coverImage) }}
            style={styles.listImage}
            contentFit="cover"
            transition={250}
          />
          <View style={styles.listContent}>
            <View style={styles.listTopRow}>
              <Text style={styles.categoryTag}>{event.category}</Text>
              <Pressable onPress={handleSave} hitSlop={8}>
                <Ionicons
                  name={saved ? 'bookmark' : 'bookmark-outline'}
                  size={18}
                  color={saved ? Colors.mutedGold : Colors.warmBrown}
                />
              </Pressable>
            </View>
            <Text style={styles.listTitle} numberOfLines={2}>
              {event.title}
            </Text>
            <View style={styles.metaRow}>
              <Ionicons name="calendar-outline" size={13} color={Colors.warmBrown} />
              <Text style={styles.metaText} numberOfLines={1}>
                {formatShortDate(event.date)} · {event.time}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Ionicons name="location-outline" size={13} color={Colors.warmBrown} />
              <Text style={styles.metaText} numberOfLines={1}>
                {event.venue?.name}, {event.venue?.city}
              </Text>
            </View>
            <View style={styles.listFooter}>
              <Text style={styles.priceText}>{formatINR(event.minPrice)}</Text>
              <Text style={styles.onwards}>onwards</Text>
            </View>
          </View>
        </Pressable>
      </Animated.View>
    );
  }

  const isGrid = variant === 'grid';

  return (
    <Animated.View
      style={[
        { opacity: fade, transform: [{ translateY }] },
        isGrid ? styles.gridWrap : styles.horizontalWrap,
        style,
      ]}
    >
      <Pressable onPress={handleOpen} style={styles.card}>
        <View style={[styles.imageWrap, isGrid && { height: 145 }]}>
          <Image
            source={{ uri: resolveMediaUrl(event.coverImage) }}
            style={styles.cardImage}
            contentFit="cover"
            transition={250}
          />
          <View style={styles.datePill}>
            <Text style={styles.datePillText}>{formatShortDate(event.date)}</Text>
          </View>
          <Pressable onPress={handleSave} style={styles.saveCircleSmall} hitSlop={8}>
            <Ionicons
              name={saved ? 'bookmark' : 'bookmark-outline'}
              size={16}
              color={saved ? Colors.mutedGold : Colors.ivory}
            />
          </Pressable>
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.categoryTag}>{event.category}</Text>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {event.title}
          </Text>
          <View style={styles.metaRow}>
            <Ionicons name="location-outline" size={13} color={Colors.warmBrown} />
            <Text style={styles.metaText} numberOfLines={1}>
              {event.venue?.name}, {event.venue?.city}
            </Text>
          </View>
          <View style={styles.cardFooter}>
            <Text style={styles.priceText}>{formatINR(event.minPrice)}</Text>
            <Text style={styles.viewDetail}>Reserve →</Text>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    height: 350,
    borderRadius: Radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.mutedGold,
    backgroundColor: Colors.forestGreen,
    ...Shadows.card,
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
  },
  heroScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(20, 32, 24, 0.56)',
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  heroBadge: {
    backgroundColor: 'rgba(36, 53, 43, 0.88)',
    borderWidth: 1,
    borderColor: Colors.mutedGold,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.xs,
  },
  heroBadgeText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: Colors.mutedGold,
  },
  saveCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(36, 53, 43, 0.82)',
    borderWidth: 1,
    borderColor: Colors.borderGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBody: {
    marginTop: 'auto',
    padding: 20,
    backgroundColor: 'rgba(24, 36, 29, 0.78)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(197, 164, 109, 0.3)',
  },
  heroCategory: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: Colors.mutedGold,
    marginBottom: 4,
  },
  heroTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 25,
    lineHeight: 31,
    color: Colors.ivory,
  },
  heroMeta: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13,
    color: Colors.champagne,
    marginTop: 6,
  },
  heroCtaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  heroExploreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.mutedGold,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radius.xs,
  },
  heroExploreText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    color: Colors.forestGreen,
  },
  heroPrice: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 16,
    color: Colors.champagne,
  },
  horizontalWrap: {
    width: 248,
    marginRight: 14,
  },
  gridWrap: {
    flex: 1,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    overflow: 'hidden',
    ...Shadows.subtle,
  },
  imageWrap: {
    height: 160,
    position: 'relative',
    backgroundColor: Colors.champagne,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  datePill: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    backgroundColor: 'rgba(36, 53, 43, 0.9)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.mutedGold,
  },
  datePillText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    color: Colors.ivory,
  },
  saveCircleSmall: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(36, 53, 43, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    padding: 13,
  },
  categoryTag: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: Colors.mutedGold,
    marginBottom: 4,
  },
  cardTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 17,
    lineHeight: 22,
    color: Colors.textDark,
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 3,
  },
  metaText: {
    flex: 1,
    fontFamily: Fonts.sansRegular,
    fontSize: 12,
    color: Colors.textMuted,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.champagne,
  },
  priceText: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 16,
    color: Colors.forestGreen,
  },
  viewDetail: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    color: Colors.warmBrown,
  },
  listCard: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    overflow: 'hidden',
    marginBottom: 14,
    ...Shadows.subtle,
  },
  listImage: {
    width: 116,
    height: '100%',
    minHeight: 136,
    backgroundColor: Colors.champagne,
  },
  listContent: {
    flex: 1,
    padding: 12,
    justifyContent: 'space-between',
  },
  listTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  listTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 16,
    lineHeight: 21,
    color: Colors.textDark,
    marginVertical: 4,
  },
  listFooter: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
    marginTop: 6,
  },
  onwards: {
    fontFamily: Fonts.sansRegular,
    fontSize: 11,
    color: Colors.textMuted,
  },
});
