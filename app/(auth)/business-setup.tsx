import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const BUSINESS_TYPES = ['Pharmacy', 'Boutique', 'Others'];
const CURRENCIES = [
  { label: 'Nigerian Naira (NGN - ₦)', value: 'NGN' },
  { label: 'US Dollar (USD - $)', value: 'USD' },
  { label: 'Ghanaian Cedi (GHS - GH₵)', value: 'GHS' },
  { label: 'Kenyan Shilling (KES - KSh)', value: 'KES' },
  { label: 'South African Rand (ZAR - R)', value: 'ZAR' },
  { label: 'British Pound (GBP - £)', value: 'GBP' },
  { label: 'Euro (EUR - €)', value: 'EUR' },
];

export default function BusinessSetupScreen() {
  const router = useRouter();

  const [rcNumber, setRcNumber] = useState('');
  const [selectedType, setSelectedType] = useState('Pharmacy');
  const [selectedCurrency, setSelectedCurrency] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [isCurrencyModalVisible, setIsCurrencyModalVisible] = useState(false);

  const handleContinue = () => {
    // Navigate to the next onboarding/role-selection screen or directly to dashboard
    router.push('/(auth)/role-selection' as any);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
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
            <Text style={styles.title}>Business Setup</Text>
            <Text style={styles.subtitle}>Tell us about your business</Text>
          </View>

          {/* Form Fields */}
          <View style={styles.form}>
            {/* RC-Number Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>RC-Number</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter...."
                placeholderTextColor="#94A3B8"
                value={rcNumber}
                onChangeText={setRcNumber}
                autoCapitalize="characters"
              />
            </View>

            {/* Business Type Selector Segment */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Business type</Text>
              <View style={styles.segmentContainer}>
                {BUSINESS_TYPES.map((type) => {
                  const isSelected = selectedType === type;
                  return (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.segmentButton,
                        isSelected && styles.segmentButtonActive,
                      ]}
                      onPress={() => setSelectedType(type)}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.segmentButtonText,
                          isSelected && styles.segmentButtonTextActive,
                        ]}
                      >
                        {type}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Currency Dropdown Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Currency</Text>
              <TouchableOpacity
                style={styles.dropdownInput}
                onPress={() => setIsCurrencyModalVisible(true)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.dropdownText,
                    !selectedCurrency && styles.placeholderText,
                  ]}
                >
                  {selectedCurrency || 'Select Option'}
                </Text>
                <MaterialCommunityIcons name="chevron-down" size={22} color="#0F264C" />
              </TouchableOpacity>
            </View>

            {/* Business Address Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Business address</Text>
              <TextInput
                style={styles.input}
                placeholder="4 Ganges close, Maitama"
                placeholderTextColor="#94A3B8"
                value={businessAddress}
                onChangeText={setBusinessAddress}
                autoCapitalize="sentences"
              />
            </View>
          </View>

          {/* Bottom Continue Button */}
          <View style={styles.bottomSection}>
            <TouchableOpacity
              style={styles.continueBtn}
              onPress={handleContinue}
              activeOpacity={0.85}
            >
              <Text style={styles.continueBtnText}>Continue</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Currency Selection Modal */}
      <Modal
        visible={isCurrencyModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setIsCurrencyModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Currency</Text>
              <TouchableOpacity onPress={() => setIsCurrencyModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color="#0F264C" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={CURRENCIES}
              keyExtractor={(item) => item.value}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.currencyRow,
                    selectedCurrency === item.value && styles.currencyRowActive,
                  ]}
                  onPress={() => {
                    setSelectedCurrency(item.value);
                    setIsCurrencyModalVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.currencyLabel,
                      selectedCurrency === item.value && styles.currencyLabelActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                  {selectedCurrency === item.value && (
                    <MaterialCommunityIcons name="check" size={20} color="#0F3764" />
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

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 32,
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
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F264C',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: '#475569',
    fontWeight: '400',
  },
  form: {
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F264C',
    marginBottom: 8,
  },
  input: {
    height: 52,
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 15,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
  },
  segmentButtonActive: {
    backgroundColor: '#DCEBFE',
  },
  segmentButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#334155',
  },
  segmentButtonTextActive: {
    color: '#0F264C',
    fontWeight: '700',
  },
  dropdownInput: {
    height: 52,
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
  },
  dropdownText: {
    fontSize: 15,
    color: '#0F172A',
  },
  placeholderText: {
    color: '#94A3B8',
  },
  bottomSection: {
    marginTop: 'auto',
    paddingTop: 24,
  },
  continueBtn: {
    backgroundColor: '#0F3764',
    height: 52,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  continueBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '60%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F264C',
  },
  currencyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  currencyRowActive: {
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
  },
  currencyLabel: {
    fontSize: 15,
    color: '#334155',
  },
  currencyLabelActive: {
    color: '#0F3764',
    fontWeight: '700',
  },
});