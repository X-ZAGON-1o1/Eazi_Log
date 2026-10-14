import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

function ProfileScreen() {
  const router = useRouter();
  const { user } = useAuth();

  // Collapsible section toggles
  const [personalInfoOpen, setPersonalInfoOpen] = useState(true);
  const [changePasswordOpen, setChangePasswordOpen] = useState(true);

  // Form states with fallback mock values matching design
  const [fullName, setFullName] = useState(user?.name || 'John Doe');
  const [email, setEmail] = useState(user?.email || 'johndoe@example.com');
  const [phoneNumber, setPhoneNumber] = useState((user as any)?.phone || '+234 812 345 6789');

  // Password fields
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // Password visibility states
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);

  // Loading states
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Save personal information
  const handleSaveProfile = async () => {
    if (!fullName.trim()) {
      Alert.alert('Required', 'Please enter your full name.');
      return;
    }
    if (!email.trim()) {
      Alert.alert('Required', 'Please enter your email address.');
      return;
    }

    try {
      setIsUpdatingProfile(true);
      await api.put('/api/auth/profile', {
        name: fullName.trim(),
        email: email.trim(),
        phone: phoneNumber.trim(),
      });
      Alert.alert('Success', 'Profile details updated successfully.');
    } catch (err: any) {
      Alert.alert(
        'Update Failed',
        err?.response?.data?.message || 'Could not update profile details. Please try again.'
      );
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  // Change password
  const handleChangePassword = async () => {
    if (!currentPassword) {
      Alert.alert('Required', 'Please enter your current password.');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      Alert.alert('Weak Password', 'New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      Alert.alert('Mismatch', 'New passwords do not match.');
      return;
    }

    try {
      setIsUpdatingPassword(true);
      await api.put('/api/auth/change-password', {
        currentPassword,
        newPassword,
      });
      Alert.alert('Success', 'Password changed successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err: any) {
      Alert.alert(
        'Password Change Failed',
        err?.response?.data?.message || 'Could not update password. Please check your current password.'
      );
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top App Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#0F264C" />
        </TouchableOpacity>

        <Text style={styles.topBarTitle}>Settings</Text>

        <View style={styles.topBarRight}>
          <TouchableOpacity
            style={styles.iconBtn}
            activeOpacity={0.7}
            onPress={() => router.push('/notifications' as any)}
          >
            <MaterialCommunityIcons name="bell-outline" size={24} color="#0F264C" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} activeOpacity={0.7}>
            <MaterialCommunityIcons name="account-circle" size={32} color="#0F264C" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Title Header */}
        <Text style={styles.mainTitle}>Profile info</Text>
        <Text style={styles.subtitle}>
          View and manage your account details, security and preferences.
        </Text>

        {/* User Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarWrap}>
            <MaterialCommunityIcons name="account-circle" size={68} color="#0F264C" />
            <TouchableOpacity style={styles.cameraBadge} activeOpacity={0.8}>
              <MaterialCommunityIcons name="camera-outline" size={12} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <View style={styles.profileInfoCol}>
            <Text style={styles.profileName}>{fullName}</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleBadgeText}>Owner</Text>
            </View>
            <Text style={styles.contactMetaText}>
              {email} | {phoneNumber}
            </Text>
          </View>
        </View>

        {/* Section 1: Edit Personal Information */}
        <View style={styles.accordionCard}>
          <TouchableOpacity
            style={styles.accordionHeader}
            onPress={() => setPersonalInfoOpen(!personalInfoOpen)}
            activeOpacity={0.7}
          >
            <Text style={styles.accordionTitle}>Edit Personal Information</Text>
            <MaterialCommunityIcons
              name={personalInfoOpen ? 'chevron-up' : 'chevron-down'}
              size={22}
              color="#0F264C"
            />
          </TouchableOpacity>

          {personalInfoOpen && (
            <View style={styles.accordionBody}>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Full Name</Text>
                <TextInput
                  style={styles.input}
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Enter full name"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Email Address</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder="Enter email address"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Phone Number</Text>
                <TextInput
                  style={styles.input}
                  value={phoneNumber}
                  onChangeText={setPhoneNumber}
                  keyboardType="phone-pad"
                  placeholder="Enter phone number"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              {/* Save Personal Info Button */}
              <TouchableOpacity
                style={[styles.saveBtn, isUpdatingProfile && styles.saveBtnDisabled]}
                onPress={handleSaveProfile}
                disabled={isUpdatingProfile}
                activeOpacity={0.85}
              >
                {isUpdatingProfile ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveBtnText}>Save Changes</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Section 2: Change Password */}
        <View style={styles.accordionCard}>
          <TouchableOpacity
            style={styles.accordionHeader}
            onPress={() => setChangePasswordOpen(!changePasswordOpen)}
            activeOpacity={0.7}
          >
            <Text style={styles.accordionTitle}>Change Password</Text>
            <MaterialCommunityIcons
              name={changePasswordOpen ? 'chevron-up' : 'chevron-down'}
              size={22}
              color="#0F264C"
            />
          </TouchableOpacity>

          {changePasswordOpen && (
            <View style={styles.accordionBody}>
              {/* Current Password */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Current Password</Text>
                <View style={styles.passwordInputWrap}>
                  <TextInput
                    style={styles.passwordInput}
                    placeholder="Enter Current Password"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showCurrentPassword}
                    value={currentPassword}
                    onChangeText={setCurrentPassword}
                  />
                  <TouchableOpacity
                    onPress={() => setShowCurrentPassword(!showCurrentPassword)}
                    activeOpacity={0.7}
                  >
                    <MaterialCommunityIcons
                      name={showCurrentPassword ? 'eye-outline' : 'eye-off-outline'}
                      size={20}
                      color="#0F264C"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* New Password */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>New Password</Text>
                <View style={styles.passwordInputWrap}>
                  <TextInput
                    style={styles.passwordInput}
                    placeholder="Enter New Password"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showNewPassword}
                    value={newPassword}
                    onChangeText={setNewPassword}
                  />
                  <TouchableOpacity
                    onPress={() => setShowNewPassword(!showNewPassword)}
                    activeOpacity={0.7}
                  >
                    <MaterialCommunityIcons
                      name={showNewPassword ? 'eye-outline' : 'eye-off-outline'}
                      size={20}
                      color="#0F264C"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Confirm New Password */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Confirm New Password</Text>
                <View style={styles.passwordInputWrap}>
                  <TextInput
                    style={styles.passwordInput}
                    placeholder="Confirm New Password"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showConfirmNewPassword}
                    value={confirmNewPassword}
                    onChangeText={setConfirmNewPassword}
                  />
                  <TouchableOpacity
                    onPress={() => setShowConfirmNewPassword(!showConfirmNewPassword)}
                    activeOpacity={0.7}
                  >
                    <MaterialCommunityIcons
                      name={showConfirmNewPassword ? 'eye-outline' : 'eye-off-outline'}
                      size={20}
                      color="#0F264C"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Update Password Button */}
              <TouchableOpacity
                style={[styles.saveBtn, isUpdatingPassword && styles.saveBtnDisabled]}
                onPress={handleChangePassword}
                disabled={isUpdatingPassword}
                activeOpacity={0.85}
              >
                {isUpdatingPassword ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveBtnText}>Update Password</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default ProfileScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  iconBtn: {
    padding: 4,
  },
  topBarTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F264C',
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  mainTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F264C',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    color: '#475569',
    marginTop: 4,
    marginBottom: 20,
    lineHeight: 18,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.2,
    borderColor: '#DBEAFE',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  avatarWrap: {
    position: 'relative',
    marginRight: 14,
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#0F264C',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  profileInfoCol: {
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F264C',
  },
  roleBadge: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 4,
    marginBottom: 6,
  },
  roleBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F264C',
  },
  contactMetaText: {
    fontSize: 12,
    color: '#475569',
  },
  accordionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: '#DBEAFE',
    marginBottom: 16,
    overflow: 'hidden',
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  accordionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F264C',
  },
  accordionBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 12,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F264C',
    marginBottom: 6,
  },
  input: {
    height: 48,
    borderWidth: 1.2,
    borderColor: '#0F264C',
    borderRadius: 8,
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#0F172A',
  },
  passwordInputWrap: {
    height: 48,
    borderWidth: 1.2,
    borderColor: '#0F264C',
    borderRadius: 8,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  passwordInput: {
    flex: 1,
    height: '100%',
    fontSize: 14,
    color: '#0F172A',
  },
  saveBtn: {
    backgroundColor: '#0F264C',
    height: 48,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});