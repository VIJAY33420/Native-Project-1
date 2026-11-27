import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Colors from '../../constants/Colors';
import { Fonts, Radius } from '../../constants/Theme';
import BrandEmblem from '../../components/common/BrandEmblem';
import LuxuryInput from '../../components/common/LuxuryInput';
import LuxuryButton from '../../components/common/LuxuryButton';
import GoldDivider from '../../components/common/GoldDivider';
import { useAuth } from '../../context/AuthContext';

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const next = {};
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!password || password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleLogin = async () => {
    setServerError('');
    if (!validate()) return;
    setLoading(true);
    try {
      await login(email.trim(), password);
      router.replace('/(tabs)');
    } catch (err) {
      setServerError(err.friendlyMessage || 'Unable to sign in. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Password@123');
    setErrors({});
    setServerError('');
    setLoading(true);
    try {
      await login(demoEmail, 'Password@123');
      router.replace('/(tabs)');
    } catch (err) {
      setServerError(err.friendlyMessage || 'Unable to reach EventSphere server. Ensure backend is running on port 5001.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <BrandEmblem size={60} color={Colors.mutedGold} />
            <Text style={styles.eyebrow}>MEMBER ACCESS</Text>
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.subtitle}>
              Sign in to access your reservations, saved salons, and private passes.
            </Text>
          </View>

          <View style={styles.card}>
            {serverError ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{serverError}</Text>
              </View>
            ) : null}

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
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              secureTextEntry
              leftIcon="lock-closed-outline"
              error={errors.password}
            />

            <Pressable
              onPress={() => router.push('/(auth)/forgot-password')}
              style={styles.forgotLink}
              hitSlop={8}
            >
              <Text style={styles.forgotText}>Forgot password?</Text>
            </Pressable>

            <LuxuryButton
              title="Sign In"
              onPress={handleLogin}
              loading={loading}
              size="lg"
              style={{ marginTop: 8 }}
            />

            <GoldDivider label="One-Tap Demo Access" />

            <View style={styles.demoRow}>
              <Pressable
                onPress={() => handleDemoLogin('aarav@eventsphere.in')}
                disabled={loading}
                style={styles.demoPill}
              >
                <Text style={styles.demoPillText}>Guest Demo</Text>
              </Pressable>
              <Pressable
                onPress={() => handleDemoLogin('organizer@eventsphere.in')}
                disabled={loading}
                style={styles.demoPill}
              >
                <Text style={styles.demoPillText}>Organizer Demo</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>New to EventSphere? </Text>
            <Pressable onPress={() => router.push('/(auth)/register')} hitSlop={8}>
              <Text style={styles.footerLink}>Request Membership</Text>
            </Pressable>
          </View>

          <Pressable
            onPress={() => router.replace('/(tabs)')}
            style={styles.browseGuest}
            hitSlop={8}
          >
            <Text style={styles.browseGuestText}>Continue browsing as guest →</Text>
          </Pressable>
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
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingVertical: 24,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  eyebrow: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.8,
    color: Colors.mutedGold,
    marginTop: 14,
  },
  title: {
    fontFamily: Fonts.serifBold,
    fontSize: 30,
    color: Colors.textDark,
    marginTop: 4,
  },
  subtitle: {
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 6,
    paddingHorizontal: 12,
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
  forgotLink: {
    alignSelf: 'flex-end',
    marginTop: -6,
    marginBottom: 12,
  },
  forgotText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    color: Colors.warmBrown,
  },
  demoRow: {
    flexDirection: 'row',
    gap: 10,
  },
  demoPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
  },
  demoPillText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    color: Colors.forestGreen,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 22,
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
  browseGuest: {
    alignItems: 'center',
    marginTop: 14,
  },
  browseGuestText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    color: Colors.warmBrown,
  },
});
