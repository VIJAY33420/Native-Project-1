import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../constants/Colors';
import { Fonts } from '../../constants/Theme';

export default function MenuRow({
  icon,
  title,
  subtitle,
  onPress,
  rightText,
  danger = false,
  showBorder = true,
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        showBorder && styles.borderBottom,
        pressed && { backgroundColor: Colors.surfaceElevated },
      ]}
    >
      <View style={[styles.iconBox, danger && { backgroundColor: Colors.errorSoft }]}>
        <Ionicons
          name={icon}
          size={18}
          color={danger ? Colors.error : Colors.forestGreen}
        />
      </View>
      <View style={styles.textWrap}>
        <Text style={[styles.title, danger && { color: Colors.error }]}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {rightText ? <Text style={styles.rightText}>{rightText}</Text> : null}
      <Ionicons name="chevron-forward" size={17} color={Colors.warmBrown} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: Colors.white,
  },
  borderBottom: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.champagne,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.ivory,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 15,
    color: Colors.textDark,
  },
  subtitle: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  rightText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    color: Colors.warmBrown,
    marginRight: 6,
  },
});
