import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Colors from '../../constants/Colors';
import { Fonts, Radius } from '../../constants/Theme';
import LuxuryInput from '../../components/common/LuxuryInput';
import LuxuryButton from '../../components/common/LuxuryButton';
import HeaderBar from '../../components/navigation/HeaderBar';
import { useAuth } from '../../context/AuthContext';

export default function RegisterScreen() {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Mumbai');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isOrganizer, setIsOrganizer] = useState(false);
  const [organizationName, setOrganizationName] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const next = {};
    if (name.trim().length < 2) next.name = 'Full name is required.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Valid email address is required.';
    if (phone.trim().length < 7) next.phone = 'Valid phone number is required.';
    if (password.length < 6) next.password = 'Password must be at least 6 characters.';
    if (password !== confirmPassword) next.confirmPassword = 'Passwords do not match.';
    if (isOrganizer && organizationName.trim().length < 2) {
      next.organizationName = 'Organization or guild name is required.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleRegister = async () => {
    setServerError('');
    if (!validate()) return;
    setLoading(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        city: city.trim() || 'Mumbai',
        password,
        role: isOrganizer ? 'organizer' : 'user',
        organizationName: isOrganizer ? organizationName.trim() : undefined,
      });
      router.replace('/(tabs)');
    } catch (err) {
      setServerError(err.friendlyMessage || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <HeaderBar title="Membership Application" subtitle="Join EventSphere" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            {serverError ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{serverError}</Text>
              </View>
            ) : null}

            <LuxuryInput
              label="Full Name"
              value={name}
              onChangeText={setName}
              placeholder="Aarav Singhania"
              autoCapitalize="words"
              leftIcon="person-outline"
              error={errors.name}
            />

            <LuxuryInput
              label="Email Address"
              value={email}
              onChangeText={setEmail}
              placeholder="name@domain.com"
              keyboardType="email-address"
              leftIcon="mail-outline"
              error={errors.email}
            />

            <LuxuryInput
              label="Phone Number"
              value={phone}
              onChangeText={setPhone}
              placeholder="+91 98201 11001"
              keyboardType="phone-pad"
              leftIcon="call-outline"
              error={errors.phone}
            />

            <LuxuryInput
              label="Primary City"
              value={city}
              onChangeText={setCity}
              placeholder="Mumbai"
              autoCapitalize="words"
              leftIcon="location-outline"
            />

            <LuxuryInput
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Minimum 6 characters"
              secureTextEntry
              leftIcon="lock-closed-outline"
              error={errors.password}
            />

            <LuxuryInput
              label="Confirm Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter password"
              secureTextEntry
              leftIcon="shield-checkmark-outline"
              error={errors.confirmPassword}
            />

            <View style={styles.orgToggleRow}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={styles.orgTitle}>Register as an Event Organizer</Text>
                <Text style={styles.orgSub}>
                  Host private salons, publish events, and verify QR tickets.
                </Text>
              </View>
              <Switch
                value={isOrganizer}
                onValueChange={setIsOrganizer}
                trackColor={{ false: Colors.champagne, true: Colors.forestGreen }}
                thumbColor={isOrganizer ? Colors.mutedGold : Colors.white}
              />
            </View>

            {isOrganizer ? (
              <LuxuryInput
                label="Organization / Atelier Name"
                value={organizationName}
                onChangeText={setOrganizationName}
                placeholder="Maison Heritage Events"
                autoCapitalize="words"
                leftIcon="business-outline"
                error={errors.organizationName}
              />
            ) : null}

            <LuxuryButton
              title="Create Account"
              onPress={handleRegister}
              loading={loading}
              size="lg"
              style={{ marginTop: 6 }}
            />
          </View>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Already a member? </Text>
            <Pressable onPress={() => router.back()} hitSlop={8}>
              <Text style={styles.footerLink}>Sign In</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.ivory,
  },
  scroll: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    padding: 20,
  },
  errorBanner: {
    backgroundColor: Colors.errorSoft,
    borderWidth: 1,
    borderColor: Colors.error,
    borderRadius: Radius.xs,
    padding: 12,
    marginBottom: 16,
  },
  errorBannerText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    color: Colors.error,
  },
  orgToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    borderRadius: Radius.sm,
    padding: 14,
    marginBottom: 16,
  },
  orgTitle: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    color: Colors.textDark,
  },
  orgSub: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },
  footerText: {
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
    color: Colors.textMuted,
  },
  footerLink: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    color: Colors.forestGreen,
    textDecorationLine: 'underline',
  },
});
