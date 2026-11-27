import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import Colors from '../../constants/Colors';
import { CATEGORIES, EVENT_TYPES, resolveMediaUrl } from '../../constants/Config';
import { Fonts, Radius } from '../../constants/Theme';
import { eventService } from '../../services/endpoints';
import HeaderBar from '../../components/navigation/HeaderBar';
import LuxuryInput from '../../components/common/LuxuryInput';
import LuxuryButton from '../../components/common/LuxuryButton';

const DEFAULT_TIERS = [
  { name: 'General Admission', price: '1800', totalQuantity: '100', description: 'Standard gallery seating' },
  { name: 'VIP', price: '6500', totalQuantity: '25', description: 'Private lounge & priority entry' },
];

const TIER_NAMES = ['General Admission', 'Standard', 'Premium', 'VIP'];

export default function CreateEventScreen() {
  const { eventId } = useLocalSearchParams();
  const isEditing = Boolean(eventId);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Music');
  const [eventType, setEventType] = useState('In-Person');
  const [dateStr, setDateStr] = useState(() => {
    const d = new Date(Date.now() + 14 * 86400000);
    return d.toISOString().split('T')[0];
  });
  const [time, setTime] = useState('19:30');
  const [venueName, setVenueName] = useState('');
  const [venueAddress, setVenueAddress] = useState('');
  const [venueCity, setVenueCity] = useState('Mumbai');
  const [dressCode, setDressCode] = useState('Smart Tailored / Cocktail');
  const [highlightsText, setHighlightsText] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState(
    'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?auto=format&fit=crop&w=1200&q=80'
  );
  const [pickedImage, setPickedImage] = useState(null);
  const [tiers, setTiers] = useState(DEFAULT_TIERS);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!eventId) return;
    eventService
      .getById(eventId)
      .then((res) => {
        const ev = res.event;
        if (!ev) return;
        setTitle(ev.title || '');
        setSubtitle(ev.subtitle || '');
        setDescription(ev.description || '');
        setCategory(ev.category || 'Music');
        setEventType(ev.eventType || 'In-Person');
        setDateStr(ev.date ? new Date(ev.date).toISOString().split('T')[0] : dateStr);
        setTime(ev.time || '19:30');
        setVenueName(ev.venue?.name || '');
        setVenueAddress(ev.venue?.address || '');
        setVenueCity(ev.venue?.city || 'Mumbai');
        setDressCode(ev.dressCode || '');
        setHighlightsText((ev.highlights || []).join('\n'));
        setCoverImageUrl(ev.coverImage || '');
        if (ev.ticketTiers?.length) {
          setTiers(
            ev.ticketTiers.map((t) => ({
              name: t.name,
              price: String(t.price),
              totalQuantity: String(t.totalQuantity),
              availableQuantity: t.availableQuantity,
              soldQuantity: t.soldQuantity,
              description: t.description || '',
            }))
          );
        }
      })
      .catch(() => {});
  }, [eventId]);

  const handlePickCover = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission Needed', 'Please allow photo library access.');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [16, 10],
        quality: 0.8,
      });
      if (!res.canceled && res.assets?.[0]) {
        setPickedImage(res.assets[0]);
      }
    } catch (_) {}
  };

  const updateTier = (idx, key, val) => {
    setTiers((prev) => prev.map((t, i) => (i === idx ? { ...t, [key]: val } : t)));
  };

  const addTier = () => {
    const used = new Set(tiers.map((t) => t.name));
    const nextName = TIER_NAMES.find((n) => !used.has(n));
    if (!nextName) {
      Alert.alert('All Tiers Added', 'Maximum 4 ticket tiers (General Admission, Standard, Premium, VIP).');
      return;
    }
    setTiers((prev) => [
      ...prev,
      { name: nextName, price: '3500', totalQuantity: '50', description: '' },
    ]);
  };

  const removeTier = (idx) => {
    if (tiers.length <= 1) return;
    setTiers((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim() || !venueName.trim() || !venueCity.trim()) {
      Alert.alert('Required Fields', 'Please enter event title, description, venue name, and city.');
      return;
    }

    const parsedDate = new Date(`${dateStr}T${time.length === 5 ? time : '19:30'}:00`);
    if (Number.isNaN(parsedDate.getTime())) {
      Alert.alert('Invalid Date', 'Use YYYY-MM-DD format for date and HH:MM for time.');
      return;
    }

    const formattedTiers = tiers.map((t) => ({
      name: t.name,
      description: t.description,
      price: Math.max(0, Number(t.price) || 0),
      totalQuantity: Math.max(1, Number(t.totalQuantity) || 1),
      ...(t.availableQuantity !== undefined ? { availableQuantity: t.availableQuantity } : {}),
      ...(t.soldQuantity !== undefined ? { soldQuantity: t.soldQuantity } : {}),
    }));

    const venuePayload = {
      name: venueName.trim(),
      address: venueAddress.trim() || venueCity.trim(),
      city: venueCity.trim(),
      country: 'India',
      latitude: 19.076,
      longitude: 72.8777,
    };

    const highlights = highlightsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      let payload;
      if (pickedImage) {
        const form = new FormData();
        form.append('title', title.trim());
        form.append('subtitle', subtitle.trim());
        form.append('description', description.trim());
        form.append('category', category);
        form.append('eventType', eventType);
        form.append('date', parsedDate.toISOString());
        form.append('time', time.trim());
        form.append('dressCode', dressCode.trim());
        form.append('venue', JSON.stringify(venuePayload));
        form.append('ticketTiers', JSON.stringify(formattedTiers));
        form.append('highlights', JSON.stringify(highlights));
        form.append('coverImage', {
          uri: pickedImage.uri,
          name: pickedImage.fileName || `event-${Date.now()}.jpg`,
          type: pickedImage.mimeType || 'image/jpeg',
        });
        payload = form;
      } else {
        payload = {
          title: title.trim(),
          subtitle: subtitle.trim(),
          description: description.trim(),
          category,
          eventType,
          date: parsedDate.toISOString(),
          time: time.trim(),
          dressCode: dressCode.trim(),
          coverImage: coverImageUrl.trim(),
          venue: venuePayload,
          ticketTiers: formattedTiers,
          highlights,
        };
      }

      if (isEditing) {
        await eventService.updateEvent(eventId, payload);
        Alert.alert('Updated', 'Event details updated and guests notified.');
      } else {
        await eventService.createEvent(payload);
        Alert.alert('Published', 'Your event is now live on EventSphere.');
      }
      router.replace('/organizer/manage-events');
    } catch (err) {
      Alert.alert('Error', err.friendlyMessage || 'Could not save event.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <HeaderBar
        title={isEditing ? 'Edit Gathering' : 'Create Gathering'}
        subtitle="Organizer Studio"
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Cover Preview & Upload */}
          <Pressable onPress={handlePickCover} style={styles.coverPicker}>
            <Image
              source={{
                uri: pickedImage ? pickedImage.uri : resolveMediaUrl(coverImageUrl),
              }}
              style={styles.coverImg}
              contentFit="cover"
            />
            <View style={styles.coverOverlay}>
              <Ionicons name="camera-outline" size={22} color={Colors.ivory} />
              <Text style={styles.coverOverlayText}>Tap to Upload Cover Photograph</Text>
            </View>
          </Pressable>

          <LuxuryInput
            label="Or Cover Image URL"
            value={coverImageUrl}
            onChangeText={setCoverImageUrl}
            placeholder="https://images.unsplash.com/..."
          />

          <LuxuryInput
            label="Event Title"
            value={title}
            onChangeText={setTitle}
            placeholder="The Candlelit Chamber Soirée"
            autoCapitalize="words"
          />

          <LuxuryInput
            label="Subtitle"
            value={subtitle}
            onChangeText={setSubtitle}
            placeholder="An evening of strings & heritage hospitality"
            autoCapitalize="sentences"
          />

          <Text style={styles.label}>Category</Text>
          <View style={styles.chipWrap}>
            {CATEGORIES.map((c) => {
              const active = category === c.name;
              return (
                <Pressable
                  key={c.name}
                  onPress={() => setCategory(c.name)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{c.name}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Format</Text>
          <View style={styles.chipWrap}>
            {EVENT_TYPES.filter((t) => t !== 'All').map((t) => {
              const active = eventType === t;
              return (
                <Pressable
                  key={t}
                  onPress={() => setEventType(t)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{t}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <LuxuryInput
              label="Date (YYYY-MM-DD)"
              value={dateStr}
              onChangeText={setDateStr}
              placeholder="2026-12-15"
              style={{ flex: 1 }}
            />
            <LuxuryInput
              label="Time (HH:MM)"
              value={time}
              onChangeText={setTime}
              placeholder="19:30"
              style={{ flex: 1 }}
            />
          </View>

          <LuxuryInput
            label="Venue Name"
            value={venueName}
            onChangeText={setVenueName}
            placeholder="The Crystal Ballroom"
            autoCapitalize="words"
          />
          <LuxuryInput
            label="Street Address"
            value={venueAddress}
            onChangeText={setVenueAddress}
            placeholder="Apollo Bunder, Colaba"
            autoCapitalize="words"
          />
          <LuxuryInput
            label="City"
            value={venueCity}
            onChangeText={setVenueCity}
            placeholder="Mumbai"
            autoCapitalize="words"
          />
          <LuxuryInput
            label="Dress Code"
            value={dressCode}
            onChangeText={setDressCode}
            placeholder="Black Tie Optional"
            autoCapitalize="words"
          />
          <LuxuryInput
            label="Description"
            value={description}
            onChangeText={setDescription}
            placeholder="Describe the atmosphere, curation, and experience..."
            multiline
            autoCapitalize="sentences"
          />
          <LuxuryInput
            label="Highlights (one per line)"
            value={highlightsText}
            onChangeText={setHighlightsText}
            placeholder="Live quartet recital&#10;Welcome champagne reception"
            multiline
            autoCapitalize="sentences"
          />

          {/* Ticket Tiers */}
          <View style={styles.tierHeader}>
            <Text style={styles.sectionTitle}>Ticket Tiers (INR)</Text>
            <Pressable onPress={addTier} style={styles.addTierBtn}>
              <Ionicons name="add" size={16} color={Colors.forestGreen} />
              <Text style={styles.addTierText}>Add Tier</Text>
            </Pressable>
          </View>

          {tiers.map((tier, idx) => (
            <View key={tier.name} style={styles.tierCard}>
              <View style={styles.tierTop}>
                <Text style={styles.tierName}>{tier.name}</Text>
                {tiers.length > 1 ? (
                  <Pressable onPress={() => removeTier(idx)} hitSlop={8}>
                    <Ionicons name="trash-outline" size={18} color={Colors.error} />
                  </Pressable>
                ) : null}
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <LuxuryInput
                  label="Price (₹)"
                  value={tier.price}
                  onChangeText={(v) => updateTier(idx, 'price', v)}
                  keyboardType="numeric"
                  style={{ flex: 1, marginBottom: 8 }}
                />
                <LuxuryInput
                  label="Capacity"
                  value={tier.totalQuantity}
                  onChangeText={(v) => updateTier(idx, 'totalQuantity', v)}
                  keyboardType="numeric"
                  style={{ flex: 1, marginBottom: 8 }}
                />
              </View>
              <LuxuryInput
                label="Tier Note"
                value={tier.description}
                onChangeText={(v) => updateTier(idx, 'description', v)}
                placeholder="Seating & perks"
                autoCapitalize="sentences"
                style={{ marginBottom: 0 }}
              />
            </View>
          ))}

          <LuxuryButton
            title={isEditing ? 'Save Event Changes' : 'Publish Event'}
            onPress={handleSubmit}
            loading={saving}
            size="lg"
            style={{ marginTop: 14 }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.ivory },
  scroll: { padding: 18, paddingBottom: 40 },
  coverPicker: {
    height: 170,
    borderRadius: Radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.mutedGold,
    marginBottom: 16,
    position: 'relative',
    backgroundColor: Colors.forestGreen,
  },
  coverImg: { width: '100%', height: '100%' },
  coverOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(20, 30, 24, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  coverOverlayText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    color: Colors.ivory,
  },
  label: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: Colors.warmBrown,
    marginBottom: 8,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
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
    fontSize: 12.5,
    color: Colors.textDark,
  },
  chipTextActive: {
    color: Colors.ivory,
  },
  tierHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 10,
  },
  sectionTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 19,
    color: Colors.textDark,
  },
  addTierBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.mutedGold,
    backgroundColor: Colors.white,
  },
  addTierText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    color: Colors.forestGreen,
  },
  tierCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    padding: 14,
    marginBottom: 12,
  },
  tierTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  tierName: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 17,
    color: Colors.forestGreen,
  },
});
