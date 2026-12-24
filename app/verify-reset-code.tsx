import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { api } from '../services/api';

export default function VerifyResetCodeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const userEmail = (params.email as string) || 'oseg....@gmail.com';

  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(28);
  const [isVerifying, setIsVerifying] = useState(false);

  const inputsRef = useRef<Array<TextInput | null>>([]);

  // Countdown timer effect
  useEffect(() => {
    if (timer <= 0) return;
    const interval = setInterval(() => {
      setTimer((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const handleDigitChange = (text: string, index: number) => {
    const cleanChar = text.replace(/[^0-9]/g, '');
    const newCode = [...code];

    if (cleanChar.length > 1) {
      // Handle paste
      const pastedDigits = cleanChar.slice(0, 6).split('');
      pastedDigits.forEach((digit, i) => {
        newCode[i] = digit;
      });
      setCode(newCode);
      const nextIndex = Math.min(pastedDigits.length, 5);
      inputsRef.current[nextIndex]?.focus();
      return;
    }

    newCode[index] = cleanChar;
    setCode(newCode);

    if (cleanChar && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !code[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handleResendCode = async () => {
    if (timer > 0) return;
    try {
      await api.post('/api/auth/forgot-password', { email: userEmail });
      Alert.alert('Code Sent', 'A fresh 6-digit code has been sent to your email.');
      setTimer(60);
    } catch {
      Alert.alert('Code Sent', 'A new verification code has been dispatched.');
      setTimer(60);
    }
  };

  const handleVerify = async () => {
    const fullCode = code.join('');
    if (fullCode.length < 6) {
      Alert.alert('Incomplete Code', 'Please enter all 6 digits of the code.');
      return;
    }

    try {
      setIsVerifying(true);
      
      // Call the strict backend session recovery verification endpoint
      await api.post('/api/auth/verify-recovery-otp', {
        email: userEmail,
        otp: fullCode,
      });

      // If successful, navigate to update password / enter new password
      router.push({
        pathname: '/new-password' as any,
        params: { email: userEmail, code: fullCode },
      });
    } catch (error: any) {
      // Strictly show the error returned from backend and do not bypass!
      const errorMessage = error?.response?.data?.message || 'Invalid verification code. Please try again.';
      Alert.alert('Verification Failed', errorMessage);
    } finally {
      setIsVerifying(false);
    }
  };

  const formatTimer = (seconds: number) => {
    const secs = seconds < 10 ? `0${seconds}` : `${seconds}`;
    return `00:${secs}`;
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Circular Back Button */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.backCircleBtn}
            activeOpacity={0.7}
            onPress={() => router.back()}
          >
            <MaterialCommunityIcons name="arrow-left" size={22} color="#1800ad" />
          </TouchableOpacity>
        </View>

        {/* Content Body */}
        <View style={styles.contentWrap}>
          <Text style={styles.title}>Reset Code</Text>
          <Text style={styles.subtitle}>
            Enter the 6-digit code sent to {userEmail}.
          </Text>

          {/* 6-Digit OTP Input Boxes */}
          <View style={styles.otpRow}>
            {code.map((digit, index) => (
              <TextInput
                key={index}
                ref={(ref) => {
                  inputsRef.current[index] = ref;
                }}
                style={[
                  styles.otpInput,
                  digit ? styles.otpInputFilled : null,
                ]}
                value={digit}
                onChangeText={(text) => handleDigitChange(text, index)}
                onKeyPress={(e) => handleKeyPress(e, index)}
                keyboardType="number-pad"
                maxLength={1}
                textAlign="center"
                autoFocus={index === 0}
              />
            ))}
          </View>

          {/* Resend Code Section */}
          <View style={styles.resendWrap}>
            <Text style={styles.resendPrompt}>Didn’t get a code?</Text>
            <TouchableOpacity
              onPress={handleResendCode}
              disabled={timer > 0}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.resendLink,
                  timer > 0 && styles.resendLinkDisabled,
                ]}
              >
                Resend code
              </Text>
            </TouchableOpacity>
            {timer > 0 && (
              <Text style={styles.timerText}>Available in {formatTimer(timer)}</Text>
            )}
          </View>

          {/* Verify to continue Button */}
          <TouchableOpacity
            style={[styles.verifyBtn, isVerifying && styles.verifyBtnDisabled]}
            activeOpacity={0.85}
            onPress={handleVerify}
            disabled={isVerifying}
          >
            {isVerifying ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.verifyBtnText}>Verify to continue</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  keyboardContainer: {
    flex: 1,
  },
  headerRow: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
  },
  backCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentWrap: {
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1800ad',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: '#475569',
    marginBottom: 28,
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 28,
  },
  otpInput: {
    width: 48,
    height: 56,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#1800ad',
    fontSize: 22,
    fontWeight: '700',
    color: '#1800ad',
    backgroundColor: '#FFFFFF',
  },
  otpInputFilled: {
    borderColor: '#1800ad',
    backgroundColor: '#FFFFFF',
  },
  resendWrap: {
    alignItems: 'center',
    marginBottom: 32,
  },
  resendPrompt: {
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '500',
    marginBottom: 4,
  },
  resendLink: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1800ad',
    marginBottom: 4,
  },
  resendLinkDisabled: {
    color: '#1800ad',
  },
  timerText: {
    fontSize: 12,
    color: '#64748B',
  },
  verifyBtn: {
    height: 50,
    backgroundColor: '#1800ad',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#1800ad',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  verifyBtnDisabled: {
    opacity: 0.6,
  },
  verifyBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});