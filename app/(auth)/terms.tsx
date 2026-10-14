import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function TermsConditionsScreen() {
  const router = useRouter();

  const handleDownloadPdf = () => {
    Alert.alert('Download', 'Terms & Conditions PDF download initiated.');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Header Bar with Back Button */}
      <View style={styles.topHeader}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#0F264C" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* SW Monogram Logo Badge */}
        <View style={styles.logoBadge}>
          <Text style={styles.logoText}>SW</Text>
        </View>

        {/* Version & Published Date Row */}
        <View style={styles.metaRow}>
          <View style={styles.versionBadge}>
            <Text style={styles.versionText}>v.1.0.2</Text>
          </View>
          <Text style={styles.metaText}>
            Published on <Text style={styles.metaBold}>October 5, 2026</Text>
          </Text>
        </View>

        {/* Download as PDF Action */}
        <TouchableOpacity
          style={styles.downloadRow}
          onPress={handleDownloadPdf}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="download" size={16} color="#0F264C" />
          <Text style={styles.downloadText}>Download as PDF</Text>
        </TouchableOpacity>

        {/* Main Heading */}
        <Text style={styles.mainTitle}>Terms & Conditions</Text>
        <Text style={styles.introParagraph}>
          Welcome to StockWise Africa. These Terms and Conditions govern your
          use of the StockWise Africa inventory and sales management platform.
        </Text>

        {/* Section 1 */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeading}>1. About StockWise Africa</Text>
          <Text style={styles.sectionBody}>
            StockWise Africa provides businesses with tools to manage products,
            inventory, stock movements, sales, team access, alerts and reports.
          </Text>
        </View>

        {/* Section 2 */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeading}>2. Your Account</Text>
          <Text style={styles.sectionBody}>
            You must provide accurate information, keep your login credentials
            secure and notify us if you suspect unauthorized access to your
            account.
          </Text>
        </View>

        {/* Section 3 */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeading}>
            3. Business and Inventory Information
          </Text>
          <Text style={styles.sectionBody}>
            You are responsible for the accuracy of the information you enter
            into StockWise Africa, including product details, quantities, prices
            and sales records.
          </Text>
        </View>

        {/* Section 4 */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeading}>
            4. Team Members and Permissions
          </Text>
          <Text style={styles.sectionBody}>
            You can invite team members and assign roles and permissions. You
            are responsible for ensuring appropriate access and removing access
            when no longer needed.
          </Text>
        </View>

        {/* Section 5 */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeading}>5. Acceptable Use</Text>
          <Text style={styles.sectionBody}>
            You agree not to use StockWise Africa for unlawful purposes, attempt
            to gain unauthorized access, interfere with the service or upload
            harmful content.
          </Text>
        </View>

        {/* Section 6 */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeading}>6. Service Availability</Text>
          <Text style={styles.sectionBody}>
            We aim to keep StockWise Africa available and reliable, but we cannot
            guarantee uninterrupted access. The service may be unavailable due
            to maintenance, technical issues or circumstances outside our
            control.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topHeader: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 48,
  },
  logoBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#0F264C',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  logoText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  versionBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  versionText: {
    color: '#1D4ED8',
    fontSize: 12,
    fontWeight: '600',
  },
  metaText: {
    fontSize: 13,
    color: '#475569',
  },
  metaBold: {
    fontWeight: '700',
    color: '#0F264C',
  },
  downloadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 20,
  },
  downloadText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F264C',
  },
  mainTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F264C',
    letterSpacing: -0.5,
    marginBottom: 10,
  },
  introParagraph: {
    fontSize: 14,
    lineHeight: 22,
    color: '#334155',
    marginBottom: 24,
  },
  sectionBlock: {
    marginBottom: 22,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F264C',
    marginBottom: 6,
  },
  sectionBody: {
    fontSize: 14,
    lineHeight: 22,
    color: '#334155',
  },
});