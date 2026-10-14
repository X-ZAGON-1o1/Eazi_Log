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
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function PrivacyPolicyScreen() {
  const router = useRouter();

  const handleDownloadPdf = () => {
    Alert.alert('Download', 'Privacy Policy PDF download initiated.');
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
          <MaterialCommunityIcons name="download" size={18} color="#0F264C" />
          <Text style={styles.downloadText}>Download as PDF</Text>
        </TouchableOpacity>

        {/* Main Heading */}
        <Text style={styles.mainTitle}>Privacy Policy</Text>
        <Text style={styles.introParagraph}>
          StockWise Africa respects your privacy and is committed to protecting
          the information you provide when using our inventory and sales
          management platform.
        </Text>

        {/* Section 1 */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeading}>1. Information We Collect</Text>
          <Text style={styles.sectionBody}>
            We collect information you provide when you create an account, use
            our services or interact with us. This includes your name, email
            address, phone number, business details and information about your
            inventory, sales and team members.
          </Text>
        </View>

        {/* Section 2 */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeading}>
            2. How We Use Your Information
          </Text>
          <Text style={styles.sectionBody}>
            We use your information to provide and maintain our services,
            manage your account, track inventory and sales, generate reports,
            send notifications and improve your experience on StockWise Africa.
          </Text>
        </View>

        {/* Section 3 */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeading}>
            3. How We Protect Your Information
          </Text>
          <Text style={styles.sectionBody}>
            We use reasonable security measure to protect your data from
            unauthorized access, loss or misuse. However, no online service can
            be guaranteed to be 100 percent secure.
          </Text>
        </View>

        {/* Section 4 */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeading}>4. Sharing Your Information</Text>
          <Text style={styles.sectionBody}>
            We do not sell your personal information. We may share information
            with trusted service providers when necessary to operate our
            platform or when required by law.
          </Text>
        </View>

        {/* Section 5 */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeading}>5. Team Member Access</Text>
          <Text style={styles.sectionBody}>
            If you use StockWise Africa with other members of your business,
            your account administrator may assign roles and permissions that
            determine what information they can access
          </Text>
        </View>

        {/* Section 6 */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeading}>6. Data Retention</Text>
          <Text style={styles.sectionBody}>
            We retain your information for as long as necessary to provide our
            services, maintain business records and comply with legal
            obligations.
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