import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';

function SettingsScreen() {
  const router = useRouter();
  const { logout } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [isLogoutModalVisible, setIsLogoutModalVisible] = useState(false);

  const handleConfirmLogout = async () => {
    setIsLogoutModalVisible(false);
    if (logout) {
      await logout();
    }
    router.replace('/(auth)/login' as any);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top Header */}
      <View style={styles.topBar}>
        <View style={styles.titleContainer}>
          <Text style={styles.screenTitle}>Settings</Text>
          <Text style={styles.screenSubtitle}>
            Manage your business settings, preferences and system configuration.
          </Text>
        </View>

        <View style={styles.topBarRight}>
          <TouchableOpacity
            style={styles.iconBtn}
            activeOpacity={0.7}
            onPress={() => router.push('/notifications' as any)}
          >
            <MaterialCommunityIcons name="bell-outline" size={24} color="#0F264C" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} activeOpacity={0.7}>
            <MaterialCommunityIcons name="account-circle" size={34} color="#0F264C" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Feather name="search" size={18} color="#64748B" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Section: Account */}
        <Text style={styles.sectionHeading}>Account</Text>

        <View style={styles.groupContainer}>
          <TouchableOpacity
  style={styles.menuCard}
  activeOpacity={0.7}
  onPress={() => router.push('/business-info' as any)}>
  <View style={styles.menuLeft}>
    <MaterialCommunityIcons name="domain" size={24} color="#0F264C" />
    <Text style={styles.menuLabel}>Business Info</Text>
  </View>
  <MaterialCommunityIcons name="chevron-right" size={22} color="#0F264C" />
</TouchableOpacity>

          <TouchableOpacity
  style={styles.menuCard}
  activeOpacity={0.7}
  onPress={() => router.push('/profile' as any)}
>
  <View style={styles.menuLeft}>
    <MaterialCommunityIcons name="account-circle-outline" size={24} color="#0F264C" />
    <Text style={styles.menuLabel}>Profile</Text>
  </View>
  <MaterialCommunityIcons name="chevron-right" size={22} color="#0F264C" />
</TouchableOpacity>

          <TouchableOpacity style={styles.menuCard} activeOpacity={0.7}
  onPress={() => router.push('/teams-roles' as any)} >
  <View style={styles.menuLeft}>
    <MaterialCommunityIcons name="account-group-outline" size={24} color="#0F264C" />
    <Text style={styles.menuLabel}>Teams & Roles</Text>
  </View>
  <MaterialCommunityIcons name="chevron-right" size={22} color="#0F264C" />
</TouchableOpacity>

          <TouchableOpacity
  style={styles.menuCard}
  activeOpacity={0.7}
  onPress={() => router.push('/notification-settings' as any)}
>
  <View style={styles.menuLeft}>
    <MaterialCommunityIcons name="bell-outline" size={24} color="#0F264C" />
    <Text style={styles.menuLabel}>Notifications</Text>
  </View>
  <MaterialCommunityIcons name="chevron-right" size={22} color="#0F264C" />
</TouchableOpacity>

          <TouchableOpacity
  style={styles.menuCard}
  activeOpacity={0.7}
  onPress={() => router.push('/reports' as any)}
>
  <View style={styles.menuLeft}>
    <MaterialCommunityIcons name="chart-line" size={24} color="#0F264C" />
    <Text style={styles.menuLabel}>Reports</Text>
  </View>
  <MaterialCommunityIcons name="chevron-right" size={22} color="#0F264C" />
</TouchableOpacity>
        </View>

        {/* Section: Legal */}
        <Text style={styles.sectionHeading}>Legal</Text>

        <View style={styles.groupContainer}>
          <TouchableOpacity
            style={styles.menuCard}
            activeOpacity={0.7}
            onPress={() => router.push('/(auth)/terms' as any)}
          >
            <View style={styles.menuLeft}>
              <MaterialCommunityIcons name="file-document-outline" size={24} color="#0F264C" />
              <Text style={styles.menuLabel}>Terms & Conditions</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color="#0F264C" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuCard}
            activeOpacity={0.7}
            onPress={() => router.push('/(auth)/privacy' as any)}
          >
            <View style={styles.menuLeft}>
              <MaterialCommunityIcons name="shield-check-outline" size={24} color="#0F264C" />
              <Text style={styles.menuLabel}>Privacy Policy</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color="#0F264C" />
          </TouchableOpacity>
        </View>

        {/* Log out Trigger */}
        <TouchableOpacity
          style={styles.logoutTrigger}
          activeOpacity={0.7}
          onPress={() => setIsLogoutModalVisible(true)}
        >
          <MaterialCommunityIcons name="logout" size={22} color="#EF4444" />
          <Text style={styles.logoutTriggerText}>Log out</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Logout Confirmation Bottom Modal */}
      <Modal
        visible={isLogoutModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsLogoutModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            {/* Orange Logout Icon Badge */}
            <View style={styles.modalIconBadge}>
              <MaterialCommunityIcons name="logout-variant" size={28} color="#D97706" />
            </View>

            <Text style={styles.modalTitle}>Log out?</Text>
            <Text style={styles.modalSubtitle}>
              You’ll need your email and password to return.
            </Text>

            {/* Primary Action: Log Out */}
            <TouchableOpacity
              style={styles.modalLogoutBtn}
              activeOpacity={0.85}
              onPress={handleConfirmLogout}
            >
              <Text style={styles.modalLogoutBtnText}>Log Out</Text>
            </TouchableOpacity>

            {/* Secondary Action: Cancel */}
            <TouchableOpacity
              style={styles.modalCancelBtn}
              activeOpacity={0.8}
              onPress={() => setIsLogoutModalVisible(false)}
            >
              <Text style={styles.modalCancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export default SettingsScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
  },
  titleContainer: {
    flex: 1,
    paddingRight: 12,
  },
  screenTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F264C',
    letterSpacing: -0.5,
  },
  screenSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    color: '#475569',
    marginTop: 4,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  iconBtn: {
    padding: 2,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    paddingHorizontal: 14,
    height: 48,
    marginTop: 6,
    marginBottom: 20,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F264C',
    marginBottom: 12,
  },
  groupContainer: {
    gap: 10,
    marginBottom: 24,
  },
  menuCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.2,
    borderColor: '#DBEAFE',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 15,
    backgroundColor: '#FFFFFF',
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  menuLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F264C',
  },
  logoutTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    marginTop: 8,
    marginBottom: 20,
  },
  logoutTriggerText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#EF4444',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  modalIconBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFFBEB',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F264C',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  modalLogoutBtn: {
    width: '100%',
    height: 52,
    backgroundColor: '#0F264C',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalLogoutBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  modalCancelBtn: {
    width: '100%',
    height: 52,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#0F264C',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCancelBtnText: {
    color: '#0F264C',
    fontSize: 16,
    fontWeight: '700',
  },
});