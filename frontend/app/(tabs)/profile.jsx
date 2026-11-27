import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Colors from '../../constants/Colors';
import { CATEGORIES, resolveMediaUrl } from '../../constants/Config';
import { Fonts, Radius } from '../../constants/Theme';
import { useAuth } from '../../context/AuthContext';
import MenuRow from '../../components/profile/MenuRow';
import LuxuryButton from '../../components/common/LuxuryButton';
import LuxuryInput from '../../components/common/LuxuryInput';

export default function ProfileScreen() {
  const {
    user,
    organizerProfile,
    isAuthenticated,
    isOrganizer,
    logout,
    updateProfile,
    becomeOrganizer,
  } = useAuth();

  const [editVisible, setEditVisible] = useState(false);
  const [interestsVisible, setInterestsVisible] = useState(false);
  const [notifVisible, setNotifVisible] = useState(false);
  const [organizerModalVisible, setOrganizerModalVisible] = useState(false);
  const [infoModal, setInfoModal] = useState(null); // { title, body }

  const [editName, setEditName] = useState(user?.name || '');
  const [editPhone, setEditPhone] = useState(user?.phone || '');
  const [editCity, setEditCity] = useState(user?.city || '');
  const [orgName, setOrgName] = useState('');
  const [orgTagline, setOrgTagline] = useState('');
  const [saving, setSaving] = useState(false);

  const openEdit = () => {
    setEditName(user?.name || '');
    setEditPhone(user?.phone || '');
    setEditCity(user?.city || '');
    setEditVisible(true);
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      await updateProfile({ name: editName, phone: editPhone, city: editCity });
      setEditVisible(false);
    } catch (err) {
      Alert.alert('Update Failed', err.friendlyMessage || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handlePickAvatar = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission Needed', 'Please allow photo library access to update your avatar.');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.75,
      });
      if (res.canceled || !res.assets?.[0]) return;
      const asset = res.assets[0];
      const formData = new FormData();
      formData.append('avatar', {
        uri: asset.uri,
        name: asset.fileName || `avatar-${Date.now()}.jpg`,
        type: asset.mimeType || 'image/jpeg',
      });
      await updateProfile(formData);
    } catch (err) {
      Alert.alert('Upload Failed', err.friendlyMessage || 'Could not upload photo.');
    }
  };

  const toggleInterest = async (catName) => {
    const curr = user?.interests || [];
    const next = curr.includes(catName)
      ? curr.filter((c) => c !== catName)
      : [...curr, catName];
    try {
      await updateProfile({ interests: next });
    } catch (_) {}
  };

  const toggleNotifPref = async (key) => {
    const curr = user?.notificationPreferences || {};
    const next = { ...curr, [key]: !curr[key] };
    try {
      await updateProfile({ notificationPreferences: next });
    } catch (_) {}
  };

  const handleBecomeOrganizer = async () => {
    if (!orgName.trim()) {
      Alert.alert('Required', 'Please enter your organization or guild name.');
      return;
    }
    setSaving(true);
    try {
      await becomeOrganizer({
        organizationName: orgName.trim(),
        tagline: orgTagline.trim() || undefined,
      });
      setOrganizerModalVisible(false);
      router.push('/organizer/dashboard');
    } catch (err) {
      Alert.alert('Error', err.friendlyMessage || 'Could not activate organizer access.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.guestWrap}>
          <Text style={styles.eyebrow}>MEMBERSHIP</Text>
          <Text style={styles.guestTitle}>Your EventSphere Account</Text>
          <Text style={styles.guestSub}>
            Sign in or request membership to manage tickets, saved salons, and organizer tools.
          </Text>
          <LuxuryButton
            title="Sign In"
            onPress={() => router.push('/(auth)/login')}
            size="lg"
            style={{ width: '100%', marginTop: 22 }}
          />
          <LuxuryButton
            title="Create Account"
            variant="outline"
            onPress={() => router.push('/(auth)/register')}
            size="lg"
            style={{ width: '100%', marginTop: 12 }}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Member Card */}
        <View style={styles.memberCard}>
          <Pressable onPress={handlePickAvatar} style={styles.avatarRing}>
            {user?.avatar ? (
              <Image
                source={{ uri: resolveMediaUrl(user.avatar) }}
                style={styles.avatarImg}
                contentFit="cover"
              />
            ) : (
              <Text style={styles.avatarText}>
                {(user?.name || 'M').slice(0, 1).toUpperCase()}
              </Text>
            )}
            <View style={styles.cameraDot}>
              <Ionicons name="camera" size={12} color={Colors.forestGreen} />
            </View>
          </Pressable>

          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.contact}>{user?.email}</Text>
          <Text style={styles.contact}>{user?.phone} · {user?.city || 'Mumbai'}</Text>

          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>
              {isOrganizer
                ? `ORGANIZER · ${organizerProfile?.organizationName || 'VERIFIED HOST'}`
                : 'DISTINGUISHED MEMBER'}
            </Text>
          </View>
        </View>

        {/* Organizer Portal Banner */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>HOST & ORGANIZER STUDIO</Text>
          <View style={styles.menuGroup}>
            {isOrganizer ? (
              <MenuRow
                icon="briefcase-outline"
                title="Organizer Dashboard"
                subtitle="Analytics, create events & scan QR passes"
                onPress={() => router.push('/organizer/dashboard')}
                showBorder={false}
              />
            ) : (
              <MenuRow
                icon="ribbon-outline"
                title="Become an Event Organizer"
                subtitle="Publish private salons, sell tickets & scan QR passes"
                onPress={() => setOrganizerModalVisible(true)}
                showBorder={false}
              />
            )}
          </View>
        </View>

        {/* Account */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>ACCOUNT & PREFERENCES</Text>
          <View style={styles.menuGroup}>
            <MenuRow
              icon="create-outline"
              title="Edit Profile"
              subtitle="Update name, phone number, and city"
              onPress={openEdit}
            />
            <MenuRow
              icon="ticket-outline"
              title="My Tickets"
              subtitle="Upcoming & past digital passes"
              onPress={() => router.push('/(tabs)/tickets')}
            />
            <MenuRow
              icon="bookmark-outline"
              title="Saved Events"
              subtitle="Your curated wishlist"
              onPress={() => router.push('/(tabs)/saved')}
            />
            <MenuRow
              icon="sparkles-outline"
              title="My Interests"
              subtitle={`${(user?.interests || []).length} selected chapters`}
              onPress={() => setInterestsVisible(true)}
            />
            <MenuRow
              icon="notifications-outline"
              title="Notification Preferences"
              subtitle="Booking alerts & reminders"
              onPress={() => setNotifVisible(true)}
              showBorder={false}
            />
          </View>
        </View>

        {/* Legal & Support */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>CONCIERGE & GOVERNANCE</Text>
          <View style={styles.menuGroup}>
            <MenuRow
              icon="help-buoy-outline"
              title="Help & Support"
              onPress={() =>
                setInfoModal({
                  title: 'Concierge Support',
                  body: 'For reservation changes, private group tables, or organizer onboarding, write to concierge@eventsphere.in or call +91 22 4000 8800 (Mon–Sun, 9 AM – 10 PM IST).',
                })
              }
            />
            <MenuRow
              icon="shield-checkmark-outline"
              title="Privacy Policy"
              onPress={() =>
                setInfoModal({
                  title: 'Privacy Policy',
                  body: 'EventSphere stores only the profile, reservation, and cryptographic pass details necessary to fulfill your event bookings. Payment instruments are processed securely via Razorpay and card numbers are never stored on our servers.',
                })
              }
            />
            <MenuRow
              icon="document-text-outline"
              title="Terms & Conditions"
              onPress={() =>
                setInfoModal({
                  title: 'Terms & Conditions',
                  body: 'Digital QR passes are valid for single admission per ticket code. Cancelled bookings release seat inventory immediately and initiate refunds per the organizer’s policy.',
                })
              }
              showBorder={false}
            />
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.menuGroup}>
            <MenuRow
              icon="log-out-outline"
              title="Sign Out"
              danger
              onPress={handleLogout}
              showBorder={false}
            />
          </View>
        </View>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal visible={editVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Profile</Text>
            <LuxuryInput label="Full Name" value={editName} onChangeText={setEditName} autoCapitalize="words" />
            <LuxuryInput label="Phone Number" value={editPhone} onChangeText={setEditPhone} keyboardType="phone-pad" />
            <LuxuryInput label="City" value={editCity} onChangeText={setEditCity} autoCapitalize="words" />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <LuxuryButton title="Cancel" variant="outline" onPress={() => setEditVisible(false)} style={{ flex: 1 }} />
              <LuxuryButton title="Save" onPress={handleSaveProfile} loading={saving} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>

      {/* Interests Modal */}
      <Modal visible={interestsVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Curated Interests</Text>
            <Text style={styles.modalSub}>
              Select chapters to tailor your Recommended for You stream.
            </Text>
            <View style={styles.chipWrap}>
              {CATEGORIES.map((c) => {
                const active = (user?.interests || []).includes(c.name);
                return (
                  <Pressable
                    key={c.name}
                    onPress={() => toggleInterest(c.name)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{c.name}</Text>
                  </Pressable>
                );
              })}
            </View>
            <LuxuryButton title="Done" onPress={() => setInterestsVisible(false)} style={{ marginTop: 18 }} />
          </View>
        </View>
      </Modal>

      {/* Notification Preferences Modal */}
      <Modal visible={notifVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Notification Preferences</Text>
            {[
              { key: 'bookingUpdates', label: 'Booking & QR Pass Updates' },
              { key: 'eventReminders', label: '24-Hour Event Reminders' },
              { key: 'eventUpdates', label: 'Organizer Schedule Changes' },
              { key: 'promotions', label: 'Private Invitation Previews' },
            ].map((item) => (
              <View key={item.key} style={styles.prefRow}>
                <Text style={styles.prefLabel}>{item.label}</Text>
                <Switch
                  value={Boolean(user?.notificationPreferences?.[item.key])}
                  onValueChange={() => toggleNotifPref(item.key)}
                  trackColor={{ false: Colors.champagne, true: Colors.forestGreen }}
                  thumbColor={Colors.mutedGold}
                />
              </View>
            ))}
            <LuxuryButton title="Close" onPress={() => setNotifVisible(false)} style={{ marginTop: 16 }} />
          </View>
        </View>
      </Modal>

      {/* Become Organizer Modal */}
      <Modal visible={organizerModalVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Organizer Accreditation</Text>
            <Text style={styles.modalSub}>
              Activate host privileges to publish events, manage attendee lists, and verify QR tickets.
            </Text>
            <LuxuryInput
              label="Organization / Atelier Name"
              value={orgName}
              onChangeText={setOrgName}
              placeholder="Maison Heritage Events"
              autoCapitalize="words"
            />
            <LuxuryInput
              label="Tagline"
              value={orgTagline}
              onChangeText={setOrgTagline}
              placeholder="Private Salons & Cultural Evenings"
              autoCapitalize="sentences"
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <LuxuryButton title="Cancel" variant="outline" onPress={() => setOrganizerModalVisible(false)} style={{ flex: 1 }} />
              <LuxuryButton title="Activate" onPress={handleBecomeOrganizer} loading={saving} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>

      {/* Info Modal */}
      <Modal visible={Boolean(infoModal)} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{infoModal?.title}</Text>
            <Text style={styles.modalSub}>{infoModal?.body}</Text>
            <LuxuryButton title="Close" onPress={() => setInfoModal(null)} style={{ marginTop: 18 }} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.ivory },
  scroll: { padding: 18, paddingBottom: 40 },
  guestWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 28,
  },
  eyebrow: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.8,
    color: Colors.mutedGold,
  },
  guestTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 28,
    color: Colors.textDark,
    marginTop: 8,
    textAlign: 'center',
  },
  guestSub: {
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 8,
  },
  memberCard: {
    backgroundColor: Colors.forestGreen,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.mutedGold,
    padding: 22,
    alignItems: 'center',
    marginBottom: 22,
  },
  avatarRing: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 2,
    borderColor: Colors.mutedGold,
    backgroundColor: Colors.deepOlive,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    position: 'relative',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
    borderRadius: 40,
  },
  avatarText: {
    fontFamily: Fonts.serifBold,
    fontSize: 32,
    color: Colors.ivory,
  },
  cameraDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.mutedGold,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.forestGreen,
  },
  name: {
    fontFamily: Fonts.serifBold,
    fontSize: 24,
    color: Colors.ivory,
  },
  contact: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13,
    color: Colors.champagne,
    marginTop: 3,
  },
  roleBadge: {
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radius.xs,
    backgroundColor: 'rgba(197, 164, 109, 0.16)',
    borderWidth: 1,
    borderColor: Colors.mutedGold,
  },
  roleText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.3,
    color: Colors.mutedGold,
  },
  section: {
    marginBottom: 20,
  },
  sectionLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10.5,
    letterSpacing: 1.4,
    color: Colors.warmBrown,
    marginBottom: 8,
  },
  menuGroup: {
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    overflow: 'hidden',
    backgroundColor: Colors.white,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 30, 24, 0.6)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: Colors.ivory,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.mutedGold,
    padding: 20,
  },
  modalTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 22,
    color: Colors.textDark,
    marginBottom: 8,
  },
  modalSub: {
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.textMuted,
    marginBottom: 14,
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
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.champagne,
  },
  prefLabel: {
    fontFamily: Fonts.sansMedium,
    fontSize: 14,
    color: Colors.textDark,
    flex: 1,
    paddingRight: 10,
  },
});
