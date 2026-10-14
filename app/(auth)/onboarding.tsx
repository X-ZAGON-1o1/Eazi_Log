import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

const { width } = Dimensions.get('window');

export default function OnboardingScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      {/* Main Content Area */}
      <View style={styles.content}>
        {/* Hero Illustration */}
        <View style={styles.imageContainer}>
          <Image
            source={require('../../assets/images/onboarding-hero.png')}
            style={styles.heroImage}
            resizeMode="contain"
          />
        </View>

        {/* Text Details */}
        <View style={styles.textContainer}>
          {/* Tag Badge */}
          <View style={styles.tagBadge}>
            <Text style={styles.tagBadgeText}>Built for small business</Text>
          </View>

          {/* Heading */}
          <Text style={styles.heading}>
            Run your shop with confidence.
          </Text>

          {/* Subheading */}
          <Text style={styles.subheading}>
            Sales, stock, suppliers and your team — organized in one simple place.
          </Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.buttonContainer}>
        {/* Get Started Button */}
        <TouchableOpacity
          style={styles.primaryButton}
          activeOpacity={0.85}
          onPress={() => router.push('/(auth)/register' as any)}
        >
          <Text style={styles.primaryButtonText}>Get Started</Text>
        </TouchableOpacity>

        {/* Log In Button */}
        <TouchableOpacity
          style={styles.secondaryButton}
          activeOpacity={0.7}
          onPress={() => router.push('/(auth)/login')}
        >
          <Text style={styles.secondaryButtonText}>Log In</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'space-between',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  imageContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    height: width * 0.85,
    marginBottom: 20,
  },
  heroImage: {
    width: width * 0.88,
    height: '100%',
  },
  textContainer: {
    alignItems: 'flex-start',
    marginTop: 10,
  },
  tagBadge: {
    backgroundColor: '#DCEBFE',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    marginBottom: 16,
  },
  tagBadgeText: {
    color: '#1D4ED8',
    fontSize: 13,
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  heading: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '800',
    color: '#0F264C',
    letterSpacing: -0.5,
    marginBottom: 12,
  },
  subheading: {
    fontSize: 16,
    lineHeight: 24,
    color: '#4B5563',
    fontWeight: '400',
    maxWidth: '95%',
  },
  buttonContainer: {
    paddingHorizontal: 24,
    paddingBottom: 20,
    gap: 12,
  },
  primaryButton: {
    backgroundColor: '#0F3764',
    height: 52,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  secondaryButton: {
    backgroundColor: '#FFFFFF',
    height: 52,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#0F3764',
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#0F3764',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
});