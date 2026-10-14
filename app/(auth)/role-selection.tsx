import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types/inventory';

interface RoleOption {
  id: UserRole;
  title: string;
  subtitle: string;
  iconName: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
}

const ROLES: RoleOption[] = [
  {
    id: 'Admin',
    title: 'Owner',
    subtitle: 'Full control, reports and team access',
    iconName: 'storefront-outline',
  },
  {
    id: 'Manager',
    title: 'Manager',
    subtitle: 'Manage stock, products and all sales',
    iconName: 'account-group-outline',
  },
  {
    id: 'Staff',
    title: 'Sales Attendant',
    subtitle: 'Create sales and view assigned stock',
    iconName: 'account-outline',
  },
];

export default function RoleSelectionScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole>('Admin');

  const handleEnterShop = () => {
    // If you need to persist the selected role to the user session, update it here
    if (user) {
      user.role = selectedRole;
    }
    // Navigate straight into the main tabs
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Circular Back Button */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#0F264C" />
        </TouchableOpacity>

        {/* Heading Section */}
        <View style={styles.headerContainer}>
          <Text style={styles.title}>How will you use{'\n'}Stockwise Africa</Text>
          <Text style={styles.subtitle}>Choose your role</Text>
        </View>

        {/* Role Cards List */}
        <View style={styles.cardsContainer}>
          {ROLES.map((role) => {
            const isSelected = selectedRole === role.id;
            return (
              <TouchableOpacity
                key={role.id}
                style={[
                  styles.roleCard,
                  isSelected && styles.roleCardActive,
                ]}
                onPress={() => setSelectedRole(role.id)}
                activeOpacity={0.8}
              >
                {/* Left Role Icon with background bubble */}
                <View style={[styles.iconContainer, isSelected && styles.iconContainerActive]}>
                  <MaterialCommunityIcons
                    name={role.iconName}
                    size={28}
                    color="#0F264C"
                  />
                </View>

                {/* Role Titles */}
                <View style={styles.textContainer}>
                  <Text style={styles.roleTitle}>{role.title}</Text>
                  <Text style={styles.roleSubtitle}>{role.subtitle}</Text>
                </View>

                {/* Custom Radio Button */}
                <View style={[styles.radioOuter, isSelected && styles.radioOuterActive]}>
                  {isSelected && <View style={styles.radioInner} />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Enter Shop Button */}
        <View style={styles.bottomSection}>
          <TouchableOpacity
            style={styles.enterButton}
            onPress={handleEnterShop}
            activeOpacity={0.85}
          >
            <Text style={styles.enterButtonText}>Enter Shop</Text>
          </TouchableOpacity>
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
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 32,
    justifyContent: 'space-between',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 36,
  },
  title: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '800',
    color: '#0F264C',
    textAlign: 'center',
    letterSpacing: -0.5,
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: '#475569',
    fontWeight: '400',
  },
  cardsContainer: {
    gap: 16,
    marginBottom: 24,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  roleCardActive: {
    borderColor: '#0F264C',
    borderWidth: 2,
    backgroundColor: '#FFFFFF',
  },
  iconContainer: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: '#EDF2F7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  iconContainerActive: {
    backgroundColor: '#E2E8F0',
  },
  textContainer: {
    flex: 1,
    paddingRight: 8,
  },
  roleTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F264C',
    marginBottom: 4,
  },
  roleSubtitle: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#64748B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioOuterActive: {
    borderColor: '#0F264C',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#0F264C',
  },
  bottomSection: {
    marginTop: 'auto',
    paddingTop: 24,
  },
  enterButton: {
    backgroundColor: '#0F3764',
    height: 52,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  enterButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
});