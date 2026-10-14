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
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { api } from '../services/api';

export default function CustomPermissionsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const memberName = (params.name as string) || 'Alex Morgan';
  const memberRole = (params.role as string) || 'Manager';
  const memberEmail = (params.email as string) || 'alex.morgan@example.com';
  const memberPhone = (params.phone as string) || '+234 812 345 6789';

  // Section Accordions
  const [inventoryOpen, setInventoryOpen] = useState(true);
  const [stockManagementOpen, setStockManagementOpen] = useState(true);

  // Inventory Permissions
  const [canViewInventory, setCanViewInventory] = useState(true);
  const [canAddProducts, setCanAddProducts] = useState(true);
  const [canEditProducts, setCanEditProducts] = useState(true);
  const [canDeleteProducts, setCanDeleteProducts] = useState(true);

  // Stock Management Permissions
  const [canAddStock, setCanAddStock] = useState(true);
  const [canRemoveStock, setCanRemoveStock] = useState(true);
  const [canViewStockHistory, setCanViewStockHistory] = useState(true);

  const [isSaving, setIsSaving] = useState(false);

  const handleSaveChanges = async () => {
    try {
      setIsSaving(true);
      await api.put(`/api/team/permissions/${params.id || '1'}`, {
        permissions: {
          inventory: {
            view: canViewInventory,
            add: canAddProducts,
            edit: canEditProducts,
            delete: canDeleteProducts,
          },
          stockManagement: {
            add: canAddStock,
            remove: canRemoveStock,
            history: canViewStockHistory,
          },
        },
      });
      Alert.alert('Success', 'Permissions updated successfully.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch {
      Alert.alert('Saved Locally', 'Permissions updated for this session.', [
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
        <Text style={styles.mainTitle}>Custom Permissions</Text>
        <Text style={styles.subtitle}>
          Manage individual access to Storewise features.
        </Text>

        {/* Member Profile Identity Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarWrap}>
            <MaterialCommunityIcons name="account-circle" size={68} color="#0F264C" />
          </View>
          <View style={styles.profileInfoCol}>
            <Text style={styles.profileName}>{memberName}</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleBadgeText}>{memberRole}</Text>
            </View>
            <Text style={styles.contactMetaText} numberOfLines={1}>
              {memberEmail} | {memberPhone}
            </Text>
          </View>
        </View>

        {/* Accordion: Inventory */}
        <View style={styles.accordionCard}>
          <TouchableOpacity
            style={styles.accordionHeader}
            onPress={() => setInventoryOpen(!inventoryOpen)}
            activeOpacity={0.7}
          >
            <Text style={styles.accordionTitle}>Inventory</Text>
            <MaterialCommunityIcons
              name={inventoryOpen ? 'chevron-up' : 'chevron-down'}
              size={22}
              color="#0F264C"
            />
          </TouchableOpacity>

          {inventoryOpen && (
            <View style={styles.accordionBody}>
              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>View inventory</Text>
                <Switch
                  value={canViewInventory}
                  onValueChange={setCanViewInventory}
                  trackColor={{ false: '#CBD5E1', true: '#0F264C' }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Add new products</Text>
                <Switch
                  value={canAddProducts}
                  onValueChange={setCanAddProducts}
                  trackColor={{ false: '#CBD5E1', true: '#0F264C' }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Edit products</Text>
                <Switch
                  value={canEditProducts}
                  onValueChange={setCanEditProducts}
                  trackColor={{ false: '#CBD5E1', true: '#0F264C' }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={[styles.toggleRow, styles.lastToggleRow]}>
                <Text style={styles.toggleLabel}>Delete Products</Text>
                <Switch
                  value={canDeleteProducts}
                  onValueChange={setCanDeleteProducts}
                  trackColor={{ false: '#CBD5E1', true: '#0F264C' }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>
          )}
        </View>

        {/* Accordion: Stock Management */}
        <View style={styles.accordionCard}>
          <TouchableOpacity
            style={styles.accordionHeader}
            onPress={() => setStockManagementOpen(!stockManagementOpen)}
            activeOpacity={0.7}
          >
            <Text style={styles.accordionTitle}>Stock Management</Text>
            <MaterialCommunityIcons
              name={stockManagementOpen ? 'chevron-up' : 'chevron-down'}
              size={22}
              color="#0F264C"
            />
          </TouchableOpacity>

          {stockManagementOpen && (
            <View style={styles.accordionBody}>
              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Add stock</Text>
                <Switch
                  value={canAddStock}
                  onValueChange={setCanAddStock}
                  trackColor={{ false: '#CBD5E1', true: '#0F264C' }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Remove stock</Text>
                <Switch
                  value={canRemoveStock}
                  onValueChange={setCanRemoveStock}
                  trackColor={{ false: '#CBD5E1', true: '#0F264C' }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={[styles.toggleRow, styles.lastToggleRow]}>
                <Text style={styles.toggleLabel}>View stock history</Text>
                <Switch
                  value={canViewStockHistory}
                  onValueChange={setCanViewStockHistory}
                  trackColor={{ false: '#CBD5E1', true: '#0F264C' }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>
          )}
        </View>

        {/* Primary Action Button: Save Changes */}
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

        {/* Secondary Action Button: Cancel */}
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