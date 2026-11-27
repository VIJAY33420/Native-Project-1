import React from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Colors from '../../constants/Colors';
import { Fonts } from '../../constants/Theme';
import { useAuth } from '../../context/AuthContext';
import { useWishlist } from '../../context/WishlistContext';
import EventCard from '../../components/event/EventCard';
import EmptyState from '../../components/common/EmptyState';
import SkeletonCard from '../../components/common/SkeletonCard';

export default function SavedScreen() {
  const { isAuthenticated } = useAuth();
  const { savedEvents, loading, refreshWishlist } = useWishlist();

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>PRIVATE ARCHIVE</Text>
          <Text style={styles.heading}>Saved Events</Text>
        </View>
        <View style={styles.pad}>
          <EmptyState
            icon="bookmark-outline"
            title="Sign In to Save Events"
            subtitle="Bookmark curated salons, concerts, and exhibitions across devices."
            actionLabel="Sign In"
            onAction={() => router.push('/(auth)/login')}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>PRIVATE ARCHIVE</Text>
        <Text style={styles.heading}>Saved Events</Text>
      </View>

      {loading && savedEvents.length === 0 ? (
        <View style={styles.pad}>
          <SkeletonCard height={150} />
          <SkeletonCard height={150} style={{ marginTop: 14 }} />
        </View>
      ) : (
        <FlatList
          data={savedEvents}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={refreshWishlist}
              tintColor={Colors.forestGreen}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="bookmark-outline"
              title="No Saved Events Yet"
              subtitle="Tap the bookmark icon on any event to curate your personal calendar."
              actionLabel="Explore Events"
              onAction={() => router.push('/(tabs)/explore')}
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
  header: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderGold,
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
  pad: { padding: 18 },
  list: { padding: 18, paddingBottom: 32 },
});
