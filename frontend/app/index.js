import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import Colors from '../constants/Colors';
import { Fonts } from '../constants/Theme';
import BrandEmblem from '../components/common/BrandEmblem';
import { useAuth } from '../context/AuthContext';

export default function SplashRoute() {
  const { isAuthenticated, isLoading, hasOnboarded } = useAuth();

  const logoScale = useRef(new Animated.Value(0.84)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const ruleWidth = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 7,
          tension: 45,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(ruleWidth, {
          toValue: 1,
          duration: 500,
          useNativeDriver: false,
        }),
      ]),
    ]).start();
  }, [logoOpacity, logoScale, textOpacity, ruleWidth]);

  useEffect(() => {
    if (isLoading) return;
    const timer = setTimeout(() => {
      if (isAuthenticated) {
        router.replace('/(tabs)');
      } else if (hasOnboarded) {
        router.replace('/(auth)/login');
      } else {
        router.replace('/(auth)/welcome');
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [isLoading, isAuthenticated, hasOnboarded]);

  const animatedLineWidth = ruleWidth.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 110],
  });

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor={Colors.forestGreen} />
      <View style={styles.inner}>
        <Animated.View
          style={{
            opacity: logoOpacity,
            transform: [{ scale: logoScale }],
            marginBottom: 24,
          }}
        >
          <BrandEmblem size={96} color={Colors.mutedGold} />
        </Animated.View>

        <Animated.View style={{ opacity: textOpacity, alignItems: 'center' }}>
          <Text style={styles.brandTitle}>EventSphere</Text>
          <Animated.View style={[styles.goldRule, { width: animatedLineWidth }]} />
          <Text style={styles.tagline}>PRIVATE SALONS & CURATED EXPERIENCES</Text>
        </Animated.View>
      </View>

      <Text style={styles.footer}>EST. MMXXVI · MEMBERS EDITION</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.forestGreen,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  inner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 38,
    letterSpacing: 1.2,
    color: Colors.ivory,
  },
  goldRule: {
    height: 1.5,
    backgroundColor: Colors.mutedGold,
    marginVertical: 14,
  },
  tagline: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10.5,
    letterSpacing: 2.2,
    color: Colors.champagne,
    textAlign: 'center',
  },
  footer: {
    position: 'absolute',
    bottom: 44,
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10,
    letterSpacing: 2,
    color: 'rgba(197, 164, 109, 0.72)',
  },
});
