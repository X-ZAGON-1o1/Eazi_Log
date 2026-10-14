import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
  Modal,
  FlatList,
} from 'react-native';
import DropdownPicker from '@/components/DropdownPicker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { api } from '../services/api';

const BUSINESS_TYPES = [
  'Pharmacy & Retail',
  'Wholesale Pharmacy',
  'Hospital / Clinic Pharmacy',
  'General Retail',
];

const CURRENCIES = [
  'NGN (₦)',
  'USD ($)',
  'GBP (£)',
  'EUR (€)',
  'GHS (₵)',
  'KES (KSh)',
];

function BusinessInfoScreen() {
  const router = useRouter();

  const [logoUri, setLogoUri] = useState<string | null>(null);
  const [businessName, setBusinessName] = useState('Storewise Pharmacy');
  const [phoneNumber, setPhoneNumber] = useState('+234 812 345 6789');
  const [emailAddress, setEmailAddress] = useState('business@storewise.com');
  const [businessType, setBusinessType] = useState('Pharmacy & Retail');
  const [defaultCurrency, setDefaultCurrency] = useState('NGN (₦)');
  const [storeAddress, setStoreAddress] = useState('123 Market Street, Abuja, Nigeria');

  const [businessTypes, setBusinessTypes] = useState([
  'Pharmacy & Retail',
  'Wholesale Pharmacy',
  'Beverage Store',
  'General Retail',

  
]);


  const [isTypeModalVisible, setIsTypeModalVisible] = useState(false);
  const [isCurrencyModalVisible, setIsCurrencyModalVisible] = useState(false);
  const [isSaving, setIsSaving] = useState(false);


  const handlePickImage = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Permission Denied', 'Permission to access gallery is required.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setLogoUri(result.assets[0].uri);
      }
    } catch {
      Alert.alert('Error', 'Could not open image picker.');
    }
  };

  const handleSaveChanges = async () => {
    if (!businessName.trim()) {
      Alert.alert('Required', 'Business name is required.');
      return;
    }

    try {
      setIsSaving(true);
      await api.put('/api/business/settings', {
        name: businessName.trim(),
        phone: phoneNumber.trim(),
        email: emailAddress.trim(),
        type: businessType,
        currency: defaultCurrency,
        address: storeAddress.trim(),
      });
      Alert.alert('Success', 'Business settings updated successfully.');
    } catch (err: any) {
      Alert.alert(
        'Update Failed',
        err?.response?.data?.message || 'Failed to save business settings.'
      );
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
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.mainTitle}>Business Settings</Text>
        <Text style={styles.subtitle}>Update your business information and setup.</Text>

        {/* Business Logo Card */}
        <View style={styles.logoCard}>
          <View style={styles.logoPlaceholder}>
            {logoUri ? (
              <Image source={{ uri: logoUri }} style={styles.logoImage} />
            ) : (
              <MaterialCommunityIcons name="camera-outline" size={32} color="#0F264C" />
            )}
          </View>

          <View style={styles.logoInfoCol}>
            <Text style={styles.logoLabel}>Business Logo</Text>
            <Text style={styles.logoFormatText}>JPG, PNG (Max 2MB)</Text>
            <TouchableOpacity
              style={styles.chooseFileBtn}
              activeOpacity={0.7}
              onPress={handlePickImage}
            >
              <Text style={styles.chooseFileBtnText}>Choose file</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Business Name */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>Business name</Text>
          <TextInput
            style={styles.input}
            value={businessName}
            onChangeText={setBusinessName}
            placeholder="Storewise Pharmacy"
            placeholderTextColor="#94A3B8"
          />
        </View>

        {/* Phone Number */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>Phone Number</Text>
          <TextInput
            style={styles.input}
            value={phoneNumber}
            onChangeText={setPhoneNumber}
            keyboardType="phone-pad"
            placeholder="+234 812 345 6789"
            placeholderTextColor="#94A3B8"
          />
        </View>

        {/* Email Address */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>Email Address</Text>
          <TextInput
            style={styles.input}
            value={emailAddress}
            onChangeText={setEmailAddress}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="business@storewise.com"
            placeholderTextColor="#94A3B8"
          />
        </View>

        {/* Business Type */}
        <View style={styles.fieldSection}>
          <DropdownPicker
  label="Business Type"
  selectedValue={businessType}
  options={businessTypes}
  onSelect={(type) => setBusinessType(type)}
  addNewLabel="+ Add new business type"
  onAddNew={(newType) => {
    setBusinessTypes((prev) => [...prev, newType]);
  }}
/>
        </View>

        {/* Default Currency */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>Default Currency</Text>
          <TouchableOpacity
            style={styles.dropdownInput}
            onPress={() => setIsCurrencyModalVisible(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.dropdownValueText}>{defaultCurrency}</Text>
            <MaterialCommunityIcons name="chevron-down" size={22} color="#0F264C" />
          </TouchableOpacity>
        </View>

        {/* Store Address */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>Store Address</Text>
          <TextInput
            style={styles.addressInput}
            value={storeAddress}
            onChangeText={setStoreAddress}
            placeholder="123 Market Street, Abuja, Nigeria"
            placeholderTextColor="#94A3B8"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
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
      </ScrollView>

      {/* Business Type Modal */}
      <Modal
        visible={isTypeModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsTypeModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Business Type</Text>
              <TouchableOpacity onPress={() => setIsTypeModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color="#0F264C" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={BUSINESS_TYPES}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.modalItemRow,
                    businessType === item && styles.modalItemActive,
                  ]}
                  onPress={() => {
                    setBusinessType(item);
                    setIsTypeModalVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      businessType === item && styles.modalItemTextActive,
                    ]}
                  >
                    {item}
                  </Text>
                  {businessType === item && (
                    <MaterialCommunityIcons name="check" size={20} color="#0F264C" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Currency Modal */}
      <Modal
        visible={isCurrencyModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsCurrencyModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Default Currency</Text>
              <TouchableOpacity onPress={() => setIsCurrencyModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color="#0F264C" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={CURRENCIES}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.modalItemRow,
                    defaultCurrency === item && styles.modalItemActive,
                  ]}
                  onPress={() => {
                    setDefaultCurrency(item);
                    setIsCurrencyModalVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      defaultCurrency === item && styles.modalItemTextActive,
                    ]}
                  >
                    {item}
                  </Text>
                  {defaultCurrency === item && (
                    <MaterialCommunityIcons name="check" size={20} color="#0F264C" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export default BusinessInfoScreen;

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
  logoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.2,
    borderColor: '#DBEAFE',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  logoPlaceholder: {
    width: 90,
    height: 90,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    overflow: 'hidden',
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  logoInfoCol: {
    flex: 1,
  },
  logoLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F264C',
  },
  logoFormatText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    marginBottom: 10,
  },
  chooseFileBtn: {
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 14,
    alignSelf: 'flex-start',
  },
  chooseFileBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F264C',
  },
  fieldSection: {
    marginBottom: 16,
  },
  fieldLabel: {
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
  dropdownInput: {
    height: 48,
    borderWidth: 1.2,
    borderColor: '#0F264C',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
  },
  dropdownValueText: {
    fontSize: 14,
    color: '#0F172A',
  },
  addressInput: {
    height: 100,
    borderWidth: 1.2,
    borderColor: '#0F264C',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingTop: 12,
    fontSize: 14,
    color: '#0F172A',
  },
  saveBtn: {
    height: 50,
    backgroundColor: '#0F264C',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '50%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F264C',
  },
  modalItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  modalItemActive: {
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
  },
  modalItemText: {
    fontSize: 14,
    color: '#334155',
  },
  modalItemTextActive: {
    color: '#0F264C',
    fontWeight: '700',
  },
});