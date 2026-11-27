import React, { useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Colors from '../constants/Colors';
import { Fonts, Radius } from '../constants/Theme';
import { eventService } from '../services/endpoints';
import useDebounce from '../hooks/useDebounce';
import EventCard from '../components/event/EventCard';
import EmptyState from '../components/common/EmptyState';
import SkeletonCard from '../components/common/SkeletonCard';

const SUGGESTIONS = [
  'Jazz',
  'Mumbai',
  'New Delhi',
  'VIP Gala',
  'Founders',
  'Photography',
  'Polo',
  'Symphony',
];

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 300);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const runSearch = async () => {
      if (!debouncedQuery.trim()) {
        setResults([]);
        return;
      }
      setLoading(true);
      try {
        const res = await eventService.getEvents({ q: debouncedQuery.trim(), limit: 20 });
        if (active) setResults(res.events || []);
      } catch (_) {
        if (active) setResults([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    runSearch();
    return () => {
      active = false;
    };
  }, [debouncedQuery]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.searchHeader}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="arrow-back" size={20} color={Colors.forestGreen} />
        </Pressable>
        <View style={styles.inputBox}>
          <Ionicons name="search-outline" size={18} color={Colors.warmBrown} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search by event, city, or category..."
            placeholderTextColor="#9A9384"
            autoFocus
            style={styles.input}
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={Colors.warmBrown} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {!debouncedQuery.trim() ? (
        <View style={styles.suggestionsWrap}>
          <Text style={styles.label}>POPULAR SEARCHES</Text>
          <View style={styles.chips}>
            {SUGGESTIONS.map((s) => (
              <Pressable key={s} onPress={() => setQuery(s)} style={styles.chip}>
                <Text style={styles.chipText}>{s}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : loading ? (
        <View style={{ padding: 18, gap: 14 }}>
          <SkeletonCard height={140} />
          <SkeletonCard height={140} />
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ padding: 18, paddingBottom: 32 }}
          ListEmptyComponent={
            <EmptyState
              icon="search-outline"
              title="No Results Found"
              subtitle={`No curated events matched "${debouncedQuery}".`}
            />
          }
          renderItem={({ item, index }) => (
            <EventCard event={item} variant="list" index={index} />
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.ivory },
  searchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderGold,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.mutedGold,
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  input: {
    flex: 1,
    fontFamily: Fonts.sansRegular,
    fontSize: 15,
    color: Colors.textDark,
  },
  suggestionsWrap: {
    padding: 20,
  },
  label: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.4,
    color: Colors.warmBrown,
    marginBottom: 12,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    color: Colors.forestGreen,
  },
});
