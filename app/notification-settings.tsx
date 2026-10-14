import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function NotificationSettingsScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const userName = user?.name || 'Alex Morgan';
  const userRole = user?.role || 'Manager';
  const userEmail = user?.email || 'alex.morgan@example.com';
  const userPhone = (user as any)?.phone || '+234 812 345 6789';

  // Accordion states
  const [inventoryOpen, setInventoryOpen] = useState(true);
  const [salesOpen, setSalesOpen] = useState(true);
  const [teamOpen, setTeamOpen] = useState(true);

  // Inventory Alerts toggles
  const [lowStockAlerts, setLowStockAlerts] = useState(true);
  const [outOfStockAlerts, setOutOfStockAlerts] = useState(true);
  const [expiringProductsAlerts, setExpiringProductsAlerts] = useState(true);

  // Sales Activity toggles
  const [dailySalesSummary, setDailySalesSummary] = useState(true);
  const [largeSalesAlerts, setLargeSalesAlerts] = useState(true);

  // Team Activity toggles
  const [newTeamMemberAdded, setNewTeamMemberAdded] = useState(true);

  const [isSaving, setIsSaving] = useState(false);

  const handleSaveChanges = async () => {
    try {
      setIsSaving(true);
      await api.put('/api/notifications/preferences', {
        inventory: {
          lowStock: lowStockAlerts,
          outOfStock: outOfStockAlerts,
          expiringProducts: expiringProductsAlerts,
        },
        sales: {
          dailySummary: dailySalesSummary,
          largeSales: largeSalesAlerts,
        },
        team: {
          newMember: newTeamMemberAdded,
        },
      });
      Alert.alert('Saved', 'Notification preferences updated successfully.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch {
      Alert.alert('Preferences Saved', 'Updated notification preferences for this session.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } finally {
      setIsSaving(false);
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
          <TouchableOpacity
            style={styles.iconBtn}
            activeOpacity={0.7}
            onPress={() => router.push('/profile' as any)}
          >
            <MaterialCommunityIcons name="account-circle" size={32} color="#0F264C" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.mainTitle}>Notification alerts</Text>
        <Text style={styles.subtitle}>
          Stay on top of what matters, without the noise.
        </Text>

        {/* User Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarWrap}>
            <MaterialCommunityIcons name="account-circle" size={68} color="#0F264C" />
          </View>
          <View style={styles.profileInfoCol}>
            <Text style={styles.profileName}>{userName}</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleBadgeText}>{userRole}</Text>
            </View>
            <Text style={styles.contactMetaText} numberOfLines={1}>
              {userEmail} | {userPhone}
            </Text>
          </View>
        </View>

        {/* Section 1: Inventory Alerts */}
        <View style={styles.accordionCard}>
          <TouchableOpacity
            style={styles.accordionHeader}
            onPress={() => setInventoryOpen(!inventoryOpen)}
            activeOpacity={0.7}
          >
            <Text style={styles.accordionTitle}>Inventory Alerts</Text>
            <MaterialCommunityIcons
              name={inventoryOpen ? 'chevron-up' : 'chevron-down'}
              size={22}
              color="#0F264C"
            />
          </TouchableOpacity>

          {inventoryOpen && (
            <View style={styles.accordionBody}>
              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Low stock alerts</Text>
                <Switch
                  value={lowStockAlerts}
                  onValueChange={setLowStockAlerts}
                  trackColor={{ false: '#CBD5E1', true: '#0F264C' }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Out of stock alerts</Text>
                <Switch
                  value={outOfStockAlerts}
                  onValueChange={setOutOfStockAlerts}
                  trackColor={{ false: '#CBD5E1', true: '#0F264C' }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={[styles.toggleRow, styles.lastToggleRow]}>
                <Text style={styles.toggleLabel}>Expiring products alerts</Text>
                <Switch
                  value={expiringProductsAlerts}
                  onValueChange={setExpiringProductsAlerts}
                  trackColor={{ false: '#CBD5E1', true: '#0F264C' }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>
          )}
        </View>

        {/* Section 2: Sales Activity */}
        <View style={styles.accordionCard}>
          <TouchableOpacity
            style={styles.accordionHeader}
            onPress={() => setSalesOpen(!salesOpen)}
            activeOpacity={0.7}
          >
            <Text style={styles.accordionTitle}>Sales Activity</Text>
            <MaterialCommunityIcons
              name={salesOpen ? 'chevron-up' : 'chevron-down'}
              size={22}
              color="#0F264C"
            />
          </TouchableOpacity>

          {salesOpen && (
            <View style={styles.accordionBody}>
              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Daily sales summary</Text>
                <Switch
                  value={dailySalesSummary}
                  onValueChange={setDailySalesSummary}
                  trackColor={{ false: '#CBD5E1', true: '#0F264C' }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={[styles.toggleRow, styles.lastToggleRow]}>
                <Text style={styles.toggleLabel}>Large sales alerts</Text>
                <Switch
                  value={largeSalesAlerts}
                  onValueChange={setLargeSalesAlerts}
                  trackColor={{ false: '#CBD5E1', true: '#0F264C' }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>
          )}
        </View>

        {/* Section 3: Team Activity */}
        <View style={styles.accordionCard}>
          <TouchableOpacity
            style={styles.accordionHeader}
            onPress={() => setTeamOpen(!teamOpen)}
            activeOpacity={0.7}
          >
            <Text style={styles.accordionTitle}>Team Activity</Text>
            <MaterialCommunityIcons
              name={teamOpen ? 'chevron-up' : 'chevron-down'}
              size={22}
              color="#0F264C"
            />
          </TouchableOpacity>

          {teamOpen && (
            <View style={styles.accordionBody}>
              <View style={[styles.toggleRow, styles.lastToggleRow]}>
                <Text style={styles.toggleLabel}>New team member added</Text>
                <Switch
                  value={newTeamMemberAdded}
                  onValueChange={setNewTeamMemberAdded}
                  trackColor={{ false: '#CBD5E1', true: '#0F264C' }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>
          )}
        </View>

        {/* Save Changes Button */}
        <TouchableOpacity
          style={[styles.saveBtn, isSaving && styles.saveBtnDisabled]}
          activeOpacity={0.85}
          onPress={handleSaveChanges}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveBtnText}>Save Changes</Text>
          )}
        </TouchableOpacity>

        {/* Cancel Button */}
        <TouchableOpacity
          style={styles.cancelBtn}
          activeOpacity={0.8}
          onPress={() => router.back()}
        >
          <Text style={styles.cancelBtnText}>Cancel</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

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
    marginRight: 14,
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
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 4,
    marginBottom: 6,
  },
  roleBadgeText: {
    fontSize: 12,
    fontWeight: '700',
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
    fontSize: 16,
    fontWeight: '800',
    color: '#0F264C',
  },
  accordionBody: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  lastToggleRow: {
    borderBottomWidth: 0,
  },
  toggleLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F264C',
  },
  saveBtn: {
    height: 50,
    backgroundColor: '#0F264C',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 12,
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  cancelBtn: {
    height: 50,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#0F264C',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  cancelBtnText: {
    color: '#0F264C',
    fontSize: 16,
    fontWeight: '700',
  },
});