import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import Colors from '../../constants/Colors';
import { Fonts, Radius } from '../../constants/Theme';
import { resolveMediaUrl } from '../../constants/Config';
import { eventService } from '../../services/endpoints';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { getGreeting } from '../../utils/formatters';
import EventCard from '../../components/event/EventCard';
import CategoryStrip from '../../components/event/CategoryStrip';
import SkeletonCard from '../../components/common/SkeletonCard';
import EmptyState from '../../components/common/EmptyState';

export default function HomeScreen() {
  const { user, isAuthenticated } = useAuth();
  const { unreadCount } = useNotifications();

  const [featured, setFeatured] = useState([]);
  const [trending, setTrending] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [nearby, setNearby] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [currentCity, setCurrentCity] = useState(user?.city || 'Mumbai');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const detectLocation = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return null;
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const places = await Location.reverseGeocodeAsync(pos.coords);
      if (places?.[0]?.city) {
        setCurrentCity(places[0].city);
      }
      return pos.coords;
    } catch (_) {
      return null;
    }
  }, []);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    setError('');
    try {
      const coords = await detectLocation();
      const nearbyParams = coords
        ? { lat: coords.latitude, lng: coords.longitude }
        : { city: user?.city || 'Mumbai' };

      const [featRes, trendRes, recRes, nearRes] = await Promise.all([
        eventService.getFeatured(),
        eventService.getTrending(),
        eventService.getRecommended(),
        eventService.getNearby(nearbyParams),
      ]);

      setFeatured(featRes.events || []);
      setTrending(trendRes.events || []);
      setRecommended(recRes.events || []);
      setNearby(nearRes.events || []);
    } catch (err) {
      setError(err.friendlyMessage || 'Could not load curated events.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [detectLocation, user?.city]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleCategoryPress = (categoryName) => {
    setSelectedCategory(categoryName);
    if (categoryName !== 'All') {
      router.push({ pathname: '/(tabs)/explore', params: { category: categoryName } });
    }
  };

  const firstName = user?.name ? user.name.split(' ')[0] : 'Guest';
  const heroEvent = featured[0] || trending[0];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadDashboard(true);
            }}
            tintColor={Colors.forestGreen}
          />
        }
        contentContainerStyle={styles.scrollContent}
      >
        {/* Editorial Header */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <View style={styles.locationPill}>
              <Ionicons name="location-outline" size={13} color={Colors.mutedGold} />
              <Text style={styles.locationText}>{currentCity}</Text>
            </View>
            <Text style={styles.greeting}>
              {getGreeting()}, {firstName}
            </Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => router.push('/search')}
              style={styles.iconCircle}
              hitSlop={8}
            >
              <Ionicons name="search-outline" size={20} color={Colors.forestGreen} />
            </Pressable>

            <Pressable
              onPress={() =>
                router.push(isAuthenticated ? '/notifications' : '/(auth)/login')
              }
              style={styles.iconCircle}
              hitSlop={8}
            >
              <Ionicons name="notifications-outline" size={20} color={Colors.forestGreen} />
              {unreadCount > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                </View>
              ) : null}
            </Pressable>

            <Pressable
              onPress={() => router.push('/(tabs)/profile')}
              style={styles.avatarWrap}
            >
              {user?.avatar ? (
                <Image
                  source={{ uri: resolveMediaUrl(user.avatar) }}
                  style={styles.avatarImg}
                  contentFit="cover"
                />
              ) : (
                <Text style={styles.avatarInitial}>
                  {firstName.slice(0, 1).toUpperCase()}
                </Text>
              )}
            </Pressable>
          </View>
        </View>

        {error ? (
          <EmptyState
            icon="cloud-offline-outline"
            title="Unable to Reach Concierge"
            subtitle={error}
            actionLabel="Retry"
            onAction={() => loadDashboard()}
          />
        ) : loading ? (
          <View style={{ gap: 20 }}>
            <SkeletonCard height={340} />
            <SkeletonCard height={220} />
          </View>
        ) : (
          <>
            {/* Hero Featured Event */}
            {heroEvent ? (
              <View style={styles.section}>
                <EventCard event={heroEvent} variant="hero" />
              </View>
            ) : null}

            {/* Categories */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionLabel}>CURATED CHAPTERS</Text>
              </View>
              <CategoryStrip selected={selectedCategory} onSelect={handleCategoryPress} />
            </View>

            {/* Trending Events */}
            {trending.length > 0 ? (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <View>
                    <Text style={styles.sectionLabel}>IN HIGH DEMAND</Text>
                    <Text style={styles.sectionTitle}>Trending Gatherings</Text>
                  </View>
                  <Pressable onPress={() => router.push('/(tabs)/explore')}>
                    <Text style={styles.seeAll}>View All →</Text>
                  </Pressable>
                </View>
                <FlatList
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  data={trending}
                  keyExtractor={(item) => item._id}
                  renderItem={({ item, index }) => (
                    <EventCard event={item} variant="horizontal" index={index} />
                  )}
                />
              </View>
            ) : null}

            {/* Recommended for You */}
            {recommended.length > 0 ? (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <View>
                    <Text style={styles.sectionLabel}>TAILORED TASTE</Text>
                    <Text style={styles.sectionTitle}>Recommended for You</Text>
                  </View>
                </View>
                {recommended.slice(0, 4).map((item, idx) => (
                  <EventCard key={item._id} event={item} variant="list" index={idx} />
                ))}
              </View>
            ) : null}

            {/* Nearby Events */}
            {nearby.length > 0 ? (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <View>
                    <Text style={styles.sectionLabel}>NEAR {currentCity.toUpperCase()}</Text>
                    <Text style={styles.sectionTitle}>Nearby Experiences</Text>
                  </View>
                </View>
                <FlatList
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  data={nearby}
                  keyExtractor={(item) => `near-${item._id}`}
                  renderItem={({ item, index }) => (
                    <EventCard event={item} variant="horizontal" index={index} />
                  )}
                />
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.ivory,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 32,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    paddingBottom: 18,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  locationText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: Colors.warmBrown,
  },
  greeting: {
    fontFamily: Fonts.serifBold,
    fontSize: 25,
    color: Colors.textDark,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.mutedGold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontFamily: Fonts.sansBold,
    fontSize: 10,
    color: Colors.forestGreen,
  },
  avatarWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.forestGreen,
    borderWidth: 1.5,
    borderColor: Colors.mutedGold,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarInitial: {
    fontFamily: Fonts.serifBold,
    fontSize: 16,
    color: Colors.ivory,
  },
  section: {
    marginBottom: 26,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 12,
  },
  sectionLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10.5,
    letterSpacing: 1.5,
    color: Colors.mutedGold,
  },
  sectionTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 22,
    color: Colors.textDark,
    marginTop: 2,
  },
  seeAll: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    color: Colors.forestGreen,
  },
});
