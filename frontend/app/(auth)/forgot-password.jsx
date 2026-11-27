import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Colors from '../../constants/Colors';
import { Fonts, Radius } from '../../constants/Theme';
import HeaderBar from '../../components/navigation/HeaderBar';
import LuxuryInput from '../../components/common/LuxuryInput';
import LuxuryButton from '../../components/common/LuxuryButton';
import { authService } from '../../services/endpoints';
import { saveToken } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function ForgotPasswordScreen() {
  const { refreshProfile } = useAuth();
  const [step, setStep] = useState(1); // 1: Request Code, 2: Reset Password
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [devCodeHint, setDevCodeHint] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestCode = async () => {
    setError('');
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.forgotPassword(email.trim());
      if (res.devResetCode) {
        setDevCodeHint(res.devResetCode);
        setToken(res.devResetCode);
      }
      setStep(2);
    } catch (err) {
      setError(err.friendlyMessage || 'Could not process request.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    setError('');
    if (!token.trim()) {
      setError('Please enter the 6-digit reset code.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.resetPassword({
        email: email.trim(),
        token: token.trim(),
        newPassword,
      });
      await saveToken(res.token);
      await refreshProfile();
      router.replace('/(tabs)');
    } catch (err) {
      setError(err.friendlyMessage || 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <HeaderBar
        title="Restore Access"
        subtitle={step === 1 ? 'Step 1 of 2' : 'Step 2 of 2'}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <Text style={styles.heading}>
              {step === 1 ? 'Forgot Your Password?' : 'Enter Verification Code'}
            </Text>
            <Text style={styles.sub}>
              {step === 1
                ? 'Provide your registered email address and we will issue a 6-digit recovery code.'
                : `Enter the recovery code issued for ${email} along with your new password.`}
            </Text>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {devCodeHint ? (
              <View style={styles.devBox}>
                <Text style={styles.devLabel}>DEVELOPMENT RESET CODE</Text>
                <Text style={styles.devCode}>{devCodeHint}</Text>
              </View>
            ) : null}

            {step === 1 ? (
              <>
                <LuxuryInput
                  label="Registered Email"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="name@domain.com"
                  keyboardType="email-address"
                  leftIcon="mail-outline"
                />
                <LuxuryButton
                  title="Send Recovery Code"
                  onPress={handleRequestCode}
                  loading={loading}
                  size="lg"
                />
              </>
            ) : (
              <>
                <LuxuryInput
                  label="6-Digit Reset Code"
                  value={token}
                  onChangeText={setToken}
                  placeholder="123456"
                  keyboardType="number-pad"
                  leftIcon="key-outline"
                />
                <LuxuryInput
                  label="New Password"
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="Minimum 6 characters"
                  secureTextEntry
                  leftIcon="lock-closed-outline"
                />
                <LuxuryInput
                  label="Confirm New Password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Re-enter new password"
                  secureTextEntry
                  leftIcon="shield-checkmark-outline"
                />
                <LuxuryButton
                  title="Update Password & Sign In"
                  onPress={handleReset}
                  loading={loading}
                  size="lg"
                />
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.ivory },
  scroll: { padding: 20 },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    padding: 22,
  },
  heading: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 24,
    color: Colors.textDark,
  },
  sub: {
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.textMuted,
    marginTop: 8,
    marginBottom: 20,
  },
  errorBox: {
    backgroundColor: Colors.errorSoft,
    borderWidth: 1,
    borderColor: Colors.error,
    borderRadius: Radius.xs,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    color: Colors.error,
  },
  devBox: {
    backgroundColor: Colors.warningSoft,
    borderWidth: 1,
    borderColor: Colors.mutedGold,
    borderRadius: Radius.xs,
    padding: 12,
    marginBottom: 16,
    alignItems: 'center',
  },
  devLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: Colors.warmBrown,
  },
  devCode: {
    fontFamily: Fonts.serifBold,
    fontSize: 22,
    letterSpacing: 4,
    color: Colors.forestGreen,
    marginTop: 4,
  },
});
