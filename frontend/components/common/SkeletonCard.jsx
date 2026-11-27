import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Colors from '../../constants/Colors';
import { Radius } from '../../constants/Theme';

export default function SkeletonCard({ width = '100%', height = 220, style }) {
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.9, duration: 750, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 750, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View style={[styles.card, { width, height, opacity }, style]}>
      <View style={styles.imageArea} />
      <View style={styles.lines}>
        <View style={styles.lineLg} />
        <View style={styles.lineSm} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.champagne,
    borderRadius: Radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderGold,
  },
  imageArea: {
    flex: 1,
    backgroundColor: '#DDD2BF',
  },
  lines: {
    padding: 14,
    gap: 8,
  },
  lineLg: {
    height: 14,
    width: '72%',
    backgroundColor: '#D4C7B0',
    borderRadius: 4,
  },
  lineSm: {
    height: 10,
    width: '48%',
    backgroundColor: '#D4C7B0',
    borderRadius: 4,
  },
});
