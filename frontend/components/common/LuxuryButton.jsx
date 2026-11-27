import React, { useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../constants/Colors';
import { Fonts, Radius } from '../../constants/Theme';

export default function LuxuryButton({
  title,
  onPress,
  variant = 'primary', // primary | gold | outline | ghost | danger
  size = 'md', // sm | md | lg
  loading = false,
  disabled = false,
  icon = null,
  style,
  textStyle,
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.975,
      useNativeDriver: true,
      speed: 35,
      bounciness: 0,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 35,
      bounciness: 4,
    }).start();
  };

  const handlePress = () => {
    if (disabled || loading) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onPress?.();
  };

  const variantStyle = styles[`btn_${variant}`] || styles.btn_primary;
  const labelStyle = styles[`text_${variant}`] || styles.text_primary;
  const sizeStyle = styles[`size_${size}`] || styles.size_md;

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || loading}
        style={[
          styles.base,
          sizeStyle,
          variantStyle,
          (disabled || loading) && styles.disabled,
        ]}
      >
        {loading ? (
          <ActivityIndicator
            size="small"
            color={variant === 'primary' || variant === 'danger' ? Colors.ivory : Colors.forestGreen}
          />
        ) : (
          <View style={styles.inner}>
            {icon ? (
              <Ionicons
                name={icon}
                size={18}
                color={
                  variant === 'primary' || variant === 'danger'
                    ? Colors.champagne
                    : Colors.forestGreen
                }
                style={{ marginRight: 8 }}
              />
            ) : null}
            <Text style={[styles.textBase, labelStyle, textStyle]}>{title}</Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  size_sm: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  size_md: {
    paddingVertical: 14,
    paddingHorizontal: 22,
  },
  size_lg: {
    paddingVertical: 17,
    paddingHorizontal: 28,
  },
  btn_primary: {
    backgroundColor: Colors.forestGreen,
    borderColor: Colors.mutedGold,
  },
  btn_gold: {
    backgroundColor: Colors.mutedGold,
    borderColor: Colors.mutedGold,
  },
  btn_outline: {
    backgroundColor: 'transparent',
    borderColor: Colors.mutedGold,
  },
  btn_ghost: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
  btn_danger: {
    backgroundColor: Colors.error,
    borderColor: Colors.error,
  },
  textBase: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    letterSpacing: 0.6,
  },
  text_primary: {
    color: Colors.ivory,
  },
  text_gold: {
    color: Colors.forestGreen,
  },
  text_outline: {
    color: Colors.forestGreen,
  },
  text_ghost: {
    color: Colors.forestGreen,
  },
  text_danger: {
    color: Colors.white,
  },
  disabled: {
    opacity: 0.55,
  },
});
