import React, { useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import Colors from '../../constants/Colors';
import { Fonts, Radius } from '../../constants/Theme';
import LuxuryButton from '../../components/common/LuxuryButton';
import BrandEmblem from '../../components/common/BrandEmblem';
import { useAuth } from '../../context/AuthContext';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    key: '1',
    eyebrow: 'CURATED DISCOVERY',
    title: 'Discover Extraordinary Events.',
    description:
      'From candlelit chamber recitals and gallery previews to private club galas, explore experiences chosen for lasting taste.',
    image:
      'https://images.unsplash.com/photo-1511192336575-5a79af67a629?auto=format&fit=crop&w=1200&q=80',
  },
  {
    key: '2',
    eyebrow: 'DISTINGUISHED CIRCLES',
    title: 'Find Your Community.',
    description:
      'Connect with founders, patrons, artists, and connoisseurs across intimate salons, heritage walks, and invitationals.',
    image:
      'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?auto=format&fit=crop&w=1200&q=80',
  },
  {
    key: '3',
    eyebrow: 'EFFORTLESS ENTRY',
    title: 'Experience More, Book Easily.',
    description:
      'Select preferred seating tiers, complete encrypted checkout in seconds, and enter smoothly with cryptographic QR passes.',
    image:
      'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
  },
];

export default function WelcomeOnboardingScreen() {
  const { completeOnboarding } = useAuth();
  const listRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const finishOnboarding = async () => {
    await completeOnboarding();
    router.replace('/(auth)/login');
  };

  const handleNext = () => {
    if (activeIndex < SLIDES.length - 1) {
      listRef.current?.scrollToIndex({ index: activeIndex + 1, animated: true });
    } else {
      finishOnboarding();
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <FlatList
        ref={listRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.key}
        onMomentumScrollEnd={(e) => {
          const idx = Math.round(e.nativeEvent.contentOffset.x / width);
          setActiveIndex(idx);
        }}
        renderItem={({ item }) => (
          <View style={styles.slide}>
            <Image source={{ uri: item.image }} style={styles.bgImage} contentFit="cover" />
            <View style={styles.scrim} />
            <SafeAreaView style={styles.slideSafe} edges={['top']}>
              <View style={styles.topBar}>
                <View style={styles.brandRow}>
                  <BrandEmblem size={30} color={Colors.mutedGold} />
                  <Text style={styles.brandWord}>EventSphere</Text>
                </View>
                {activeIndex < SLIDES.length - 1 ? (
                  <Pressable onPress={finishOnboarding} hitSlop={10}>
                    <Text style={styles.skipText}>Skip</Text>
                  </Pressable>
                ) : null}
              </View>

              <View style={styles.copyCard}>
                <Text style={styles.eyebrow}>{item.eyebrow}</Text>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.desc}>{item.description}</Text>
              </View>
            </SafeAreaView>
          </View>
        )}
      />

      <SafeAreaView style={styles.footerWrap} edges={['bottom']}>
        <View style={styles.dots}>
          {SLIDES.map((s, idx) => (
            <View
              key={s.key}
              style={[styles.dot, idx === activeIndex && styles.dotActive]}
            />
          ))}
        </View>

        <LuxuryButton
          title={activeIndex === SLIDES.length - 1 ? 'Get Started' : 'Continue'}
          variant="gold"
          size="lg"
          onPress={handleNext}
          icon={activeIndex === SLIDES.length - 1 ? 'sparkles-outline' : 'arrow-forward'}
        />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.forestGreen,
  },
  slide: {
    width,
    flex: 1,
    position: 'relative',
  },
  bgImage: {
    ...StyleSheet.absoluteFillObject,
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(20, 32, 25, 0.68)',
  },
  slideSafe: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingBottom: 150,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandWord: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 19,
    color: Colors.ivory,
  },
  skipText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    letterSpacing: 0.6,
    color: Colors.champagne,
  },
  copyCard: {
    backgroundColor: 'rgba(36, 53, 43, 0.86)',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.mutedGold,
    padding: 24,
  },
  eyebrow: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.8,
    color: Colors.mutedGold,
    marginBottom: 10,
  },
  title: {
    fontFamily: Fonts.serifBold,
    fontSize: 30,
    lineHeight: 37,
    color: Colors.ivory,
    marginBottom: 12,
  },
  desc: {
    fontFamily: Fonts.sansRegular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.champagne,
  },
  footerWrap: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingBottom: 24,
    gap: 18,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(233, 224, 208, 0.35)',
  },
  dotActive: {
    width: 26,
    backgroundColor: Colors.mutedGold,
  },
});
