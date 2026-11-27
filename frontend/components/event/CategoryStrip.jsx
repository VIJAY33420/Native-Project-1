import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '../../constants/Colors';
import { CATEGORIES } from '../../constants/Config';
import { Fonts, Radius } from '../../constants/Theme';

export default function CategoryStrip({ selected = 'All', onSelect, includeAll = true }) {
  const items = includeAll
    ? [{ name: 'All', icon: 'apps-outline' }, ...CATEGORIES]
    : CATEGORIES;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
    >
      {items.map((cat) => {
        const active = selected === cat.name;
        return (
          <Pressable
            key={cat.name}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onSelect?.(cat.name);
            }}
            style={[styles.pill, active && styles.pillActive]}
          >
            <Ionicons
              name={cat.icon}
              size={15}
              color={active ? Colors.ivory : Colors.forestGreen}
              style={{ marginRight: 6 }}
            />
            <Text style={[styles.label, active && styles.labelActive]}>{cat.name}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingVertical: 4,
    gap: 10,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radius.pill,
  },
  pillActive: {
    backgroundColor: Colors.forestGreen,
    borderColor: Colors.mutedGold,
  },
  label: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    color: Colors.forestGreen,
  },
  labelActive: {
    fontFamily: Fonts.sansSemiBold,
    color: Colors.ivory,
  },
});
