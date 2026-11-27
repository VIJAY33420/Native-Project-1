import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import Colors from '../../constants/Colors';
import { Fonts, Radius } from '../../constants/Theme';
import { eventService } from '../../services/endpoints';
import useDebounce from '../../hooks/useDebounce';
import CategoryStrip from '../../components/event/CategoryStrip';
import EventCard from '../../components/event/EventCard';
import FilterSheetModal from '../../components/event/FilterSheetModal';
import SkeletonCard from '../../components/common/SkeletonCard';
import EmptyState from '../../components/common/EmptyState';

export default function ExploreScreen() {
  const params = useLocalSearchParams();

  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 350);
  const [category, setCategory] = useState(params.category || 'All');
  const [layoutMode, setLayoutMode] = useState('list'); // list | grid
  const [filterVisible, setFilterVisible] = useState(false);
  const [filters, setFilters] = useState({
    city: 'All',
    eventType: 'All',
    maxPrice: '',
    dateWindow: 'all',
    sort: 'popular',
  });

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (params.category) {
      setCategory(params.category);
    }
  }, [params.category]);

  const fetchEvents = useCallback(
    async (isRefresh = false) => {
      if (!isRefresh) setLoading(true);
      setError('');
      try {
        const queryParams = {
          q: debouncedQuery || undefined,
          category: category !== 'All' ? category : undefined,
          city: filters.city !== 'All' ? filters.city : undefined,
          eventType: filters.eventType !== 'All' ? filters.eventType : undefined,
          maxPrice: filters.maxPrice || undefined,
          sort: filters.sort,
          limit: 30,
        };

        if (filters.dateWindow === 'week') {
          queryParams.startDate = new Date().toISOString();
          queryParams.endDate = new Date(Date.now() + 7 * 86400000).toISOString();
        } else if (filters.dateWindow === 'month') {
          queryParams.startDate = new Date().toISOString();
          queryParams.endDate = new Date(Date.now() + 30 * 86400000).toISOString();
        }

        const res = await eventService.getEvents(queryParams);
        setEvents(res.events || []);
      } catch (err) {
        setError(err.friendlyMessage || 'Failed to load events.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [debouncedQuery, category, filters]
  );

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const activeFilterCount =
    (filters.city !== 'All' ? 1 : 0) +
    (filters.eventType !== 'All' ? 1 : 0) +
    (filters.maxPrice ? 1 : 0) +
    (filters.dateWindow !== 'all' ? 1 : 0) +
    (filters.sort !== 'popular' ? 1 : 0);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topSection}>
        <View style={styles.titleRow}>
          <View>
            <Text style={styles.eyebrow}>CURATED DIRECTORY</Text>
            <Text style={styles.heading}>Explore Events</Text>
          </View>
          <View style={styles.layoutToggle}>
            <Pressable
              onPress={() => setLayoutMode('list')}
              style={[styles.toggleBtn, layoutMode === 'list' && styles.toggleActive]}
            >
              <Ionicons
                name="list-outline"
                size={18}
                color={layoutMode === 'list' ? Colors.ivory : Colors.forestGreen}
              />
            </Pressable>
            <Pressable
              onPress={() => setLayoutMode('grid')}
              style={[styles.toggleBtn, layoutMode === 'grid' && styles.toggleActive]}
            >
              <Ionicons
                name="grid-outline"
                size={17}
                color={layoutMode === 'grid' ? Colors.ivory : Colors.forestGreen}
              />
            </Pressable>
          </View>
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search-outline" size={18} color={Colors.warmBrown} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search salons, cities, artists..."
              placeholderTextColor="#9A9384"
              style={styles.searchInput}
            />
            {query ? (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={Colors.warmBrown} />
              </Pressable>
            ) : null}
          </View>

          <Pressable onPress={() => setFilterVisible(true)} style={styles.filterBtn}>
            <Ionicons name="options-outline" size={20} color={Colors.ivory} />
            {activeFilterCount > 0 ? (
              <View style={styles.filterCount}>
                <Text style={styles.filterCountText}>{activeFilterCount}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>

        <CategoryStrip selected={category} onSelect={setCategory} />
      </View>

      {loading ? (
        <View style={styles.loadingWrap}>
          <SkeletonCard height={150} />
          <SkeletonCard height={150} />
          <SkeletonCard height={150} />
        </View>
      ) : error ? (
        <View style={styles.loadingWrap}>
          <EmptyState
            icon="alert-circle-outline"
            title="Could Not Load Directory"
            subtitle={error}
            actionLabel="Retry"
            onAction={() => fetchEvents()}
          />
        </View>
      ) : (
        <FlatList
          key={layoutMode}
          data={events}
          numColumns={layoutMode === 'grid' ? 2 : 1}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          columnWrapperStyle={layoutMode === 'grid' ? { gap: 12, marginBottom: 12 } : undefined}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchEvents(true);
              }}
              tintColor={Colors.forestGreen}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="compass-outline"
              title="No Matching Events"
              subtitle="Try adjusting your city, category, or price ceiling to reveal more curated experiences."
              actionLabel="Clear Filters"
              onAction={() => {
                setQuery('');
                setCategory('All');
                setFilters({
                  city: 'All',
                  eventType: 'All',
                  maxPrice: '',
                  dateWindow: 'all',
                  sort: 'popular',
                });
              }}
            />
          }
          renderItem={({ item, index }) => (
            <EventCard
              event={item}
              variant={layoutMode === 'grid' ? 'grid' : 'list'}
              index={index}
            />
          )}
        />
      )}

      <FilterSheetModal
        visible={filterVisible}
        filters={filters}
        onApply={setFilters}
        onClose={() => setFilterVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.ivory,
  },
  topSection: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderGold,
    gap: 12,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  },
  layoutToggle: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    padding: 3,
  },
  toggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.xs,
  },
  toggleActive: {
    backgroundColor: Colors.forestGreen,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
    color: Colors.textDark,
  },
  filterBtn: {
    width: 46,
    height: 46,
    borderRadius: Radius.sm,
    backgroundColor: Colors.forestGreen,
    borderWidth: 1,
    borderColor: Colors.mutedGold,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  filterCount: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.mutedGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterCountText: {
    fontFamily: Fonts.sansBold,
    fontSize: 10,
    color: Colors.forestGreen,
  },
  loadingWrap: {
    padding: 18,
    gap: 14,
  },
  listContent: {
    padding: 18,
    paddingBottom: 32,
  },
});
