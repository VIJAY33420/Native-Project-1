import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../constants/Colors';
import { CITIES, EVENT_TYPES } from '../../constants/Config';
import { Fonts, Radius } from '../../constants/Theme';
import LuxuryButton from '../common/LuxuryButton';

const SORT_OPTIONS = [
  { key: 'popular', label: 'Most Popular' },
  { key: 'date', label: 'Upcoming Date' },
  { key: 'newest', label: 'Newest Added' },
  { key: 'price_asc', label: 'Price: Low to High' },
  { key: 'price_desc', label: 'Price: High to Low' },
];

const PRICE_CAPS = [
  { label: 'Any Price', value: '' },
  { label: 'Under ₹2,500', value: '2500' },
  { label: 'Under ₹5,000', value: '5000' },
  { label: 'Under ₹10,000', value: '10000' },
];

const DATE_WINDOWS = [
  { key: 'all', label: 'Any Date' },
  { key: 'week', label: 'Next 7 Days' },
  { key: 'month', label: 'Next 30 Days' },
];

export default function FilterSheetModal({ visible, filters, onApply, onClose }) {
  const [draft, setDraft] = useState(filters);
  const slideAnim = useRef(new Animated.Value(320)).current;

  useEffect(() => {
    setDraft(filters);
    if (visible) {
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        speed: 18,
        bounciness: 3,
      }).start();
    } else {
      slideAnim.setValue(320);
    }
  }, [visible, filters, slideAnim]);

  const handleReset = () => {
    const clean = {
      city: 'All',
      eventType: 'All',
      maxPrice: '',
      dateWindow: 'all',
      sort: 'popular',
    };
    setDraft(clean);
    onApply(clean);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropPress} onPress={onClose} />
        <Animated.View style={[styles.sheet, { transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>Refine Selection</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={22} color={Colors.textDark} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
            <Text style={styles.sectionLabel}>City</Text>
            <View style={styles.chipWrap}>
              {CITIES.map((city) => {
                const active = draft.city === city;
                return (
                  <Pressable
                    key={city}
                    onPress={() => setDraft((p) => ({ ...p, city }))}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{city}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>Experience Format</Text>
            <View style={styles.chipWrap}>
              {EVENT_TYPES.map((t) => {
                const active = draft.eventType === t;
                return (
                  <Pressable
                    key={t}
                    onPress={() => setDraft((p) => ({ ...p, eventType: t }))}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{t}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>Date Horizon</Text>
            <View style={styles.chipWrap}>
              {DATE_WINDOWS.map((dw) => {
                const active = draft.dateWindow === dw.key;
                return (
                  <Pressable
                    key={dw.key}
                    onPress={() => setDraft((p) => ({ ...p, dateWindow: dw.key }))}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{dw.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>Ticket Price Ceiling</Text>
            <View style={styles.chipWrap}>
              {PRICE_CAPS.map((pc) => {
                const active = draft.maxPrice === pc.value;
                return (
                  <Pressable
                    key={pc.label}
                    onPress={() => setDraft((p) => ({ ...p, maxPrice: pc.value }))}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{pc.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>Sort By</Text>
            <View style={styles.chipWrap}>
              {SORT_OPTIONS.map((opt) => {
                const active = draft.sort === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setDraft((p) => ({ ...p, sort: opt.key }))}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <LuxuryButton
              title="Reset"
              variant="outline"
              onPress={handleReset}
              style={{ flex: 1 }}
            />
            <LuxuryButton
              title="Apply Filters"
              variant="primary"
              onPress={() => {
                onApply(draft);
                onClose();
              }}
              style={{ flex: 2 }}
            />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 30, 24, 0.55)',
    justifyContent: 'flex-end',
  },
  backdropPress: {
    flex: 1,
  },
  sheet: {
    backgroundColor: Colors.ivory,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    borderTopWidth: 1,
    borderColor: Colors.mutedGold,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
    maxHeight: '82%',
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.mutedGold,
    alignSelf: 'center',
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 22,
    color: Colors.textDark,
  },
  sectionLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.3,
    textTransform: 'uppercase',
    color: Colors.warmBrown,
    marginTop: 16,
    marginBottom: 8,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    backgroundColor: Colors.white,
  },
  chipActive: {
    backgroundColor: Colors.forestGreen,
    borderColor: Colors.mutedGold,
  },
  chipText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    color: Colors.textDark,
  },
  chipTextActive: {
    color: Colors.ivory,
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.borderGold,
  },
});
