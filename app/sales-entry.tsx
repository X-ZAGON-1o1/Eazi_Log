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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';

type ActionTab = 'Record Sale' | 'Add Stock' | 'Remove Stock' | 'Edit Product';

const PAYMENT_METHODS = [
  'Bank Transfer',
  'Cash',
  'POS / Card',
  'Credit / Pay Later',
];

function SalesEntryScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams();

  // Product metadata with fallbacks matching the mockup
  const productId = (params.id as string) || '1';
  const productName = (params.name as string) || 'Paracetamol 500mg';
  const dosageForm = (params.dosageForm as string) || 'Tablet';
  const sku = (params.sku as string) || 'SKU001';
  const initialStock = Number(params.currentStock) || 48;
  const initialSellingPrice = (params.sellingPrice as string) || '1,200';
  const costPrice = (params.costPrice as string) || '800';
  const productImage =
    (params.imageUrl as string) ||
    'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=150';

  // Form states
  const [activeTab, setActiveTab] = useState<ActionTab>('Record Sale');
  const [quantitySold, setQuantitySold] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');
  const [unitPrice, setUnitPrice] = useState(initialSellingPrice.replace(/,/g, ''));
  const [note, setNote] = useState('');
  const [isPaymentModalVisible, setIsPaymentModalVisible] = useState(false);

  // Stepper handlers
  const handleDecrement = () => {
    if (quantitySold > 1) {
      setQuantitySold((prev) => prev - 1);
    }
  };

  const handleIncrement = () => {
    if (quantitySold < initialStock) {
      setQuantitySold((prev) => prev + 1);
    } else {
      Alert.alert('Limit Reached', `Available stock is ${initialStock} units.`);
    }
  };

  // Submit sale mutation
  const recordSaleMutation = useMutation({
    mutationFn: async () => {
      const priceNum = parseFloat(unitPrice.replace(/,/g, '')) || 0;
      const payload = {
        productId,
        quantity: quantitySold,
        unitPrice: priceNum,
        totalAmount: priceNum * quantitySold,
        paymentMethod,
        note: note.trim() || undefined,
        type: 'out',
      };
      const res = await api.post('/api/sales', payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      Alert.alert('Sale Recorded', 'Transaction recorded and stock adjusted successfully.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    },
    onError: (err: any) => {
      Alert.alert(
        'Transaction Failed',
        err?.response?.data?.message || 'Could not complete the sale. Please try again.'
      );
    },
  });

  const handleConfirmSale = () => {
    if (quantitySold <= 0) {
      Alert.alert('Invalid Quantity', 'Please enter a valid quantity to sell.');
      return;
    }
    if (quantitySold > initialStock) {
      Alert.alert('Insufficient Stock', `You only have ${initialStock} units available.`);
      return;
    }
    recordSaleMutation.mutate();
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top Header */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#0F264C" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Record Sales</Text>

        <View style={styles.topBarRight}>
          <TouchableOpacity style={styles.iconBtn} activeOpacity={0.7}
          onPress={() => router.push('/notifications' as any)}>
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
        {/* Product Identity Header */}
        <View style={styles.productHeader}>
          <View style={styles.imageBox}>
            <Image source={{ uri: productImage }} style={styles.productImg} />
          </View>
          <View style={styles.productHeaderText}>
            <Text style={styles.productNameText}>{productName}</Text>
            <Text style={styles.dosageText}>{dosageForm}</Text>
            <View style={styles.skuBadge}>
              <Text style={styles.skuText}>{sku}</Text>
            </View>
          </View>
        </View>

        {/* 4 Action Navigation Chips */}
        <View style={styles.actionGrid}>
          <TouchableOpacity
            style={[styles.actionBtn, activeTab === 'Record Sale' && styles.actionBtnActive]}
            onPress={() => setActiveTab('Record Sale')}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="cart-outline"
              size={14}
              color={activeTab === 'Record Sale' ? '#FFFFFF' : '#0F264C'}
            />
            <Text
              style={[
                styles.actionBtnText,
                activeTab === 'Record Sale' && styles.actionBtnTextActive,
              ]}
            >
              Record Sale
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, activeTab === 'Add Stock' && styles.actionBtnActive]}
            onPress={() => {
              setActiveTab('Add Stock');
              router.push('/stock-adjust' as any);
            }}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="plus-circle-outline"
              size={14}
              color={activeTab === 'Add Stock' ? '#FFFFFF' : '#0F264C'}
            />
            <Text
              style={[
                styles.actionBtnText,
                activeTab === 'Add Stock' && styles.actionBtnTextActive,
              ]}
            >
              Add Stock
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, activeTab === 'Remove Stock' && styles.actionBtnActive]}
            onPress={() => {
              setActiveTab('Remove Stock');
              router.push('/stock-adjust' as any);
            }}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="minus-circle-outline"
              size={14}
              color={activeTab === 'Remove Stock' ? '#FFFFFF' : '#0F264C'}
            />
            <Text
              style={[
                styles.actionBtnText,
                activeTab === 'Remove Stock' && styles.actionBtnTextActive,
              ]}
            >
              Remove Stock
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, activeTab === 'Edit Product' && styles.actionBtnActive]}
            onPress={() => {
              setActiveTab('Edit Product');
              router.push('/add-product' as any);
            }}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="pencil-outline"
              size={14}
              color={activeTab === 'Edit Product' ? '#FFFFFF' : '#0F264C'}
            />
            <Text
              style={[
                styles.actionBtnText,
                activeTab === 'Edit Product' && styles.actionBtnTextActive,
              ]}
            >
              Edit Product
            </Text>
          </TouchableOpacity>
        </View>

        {/* View Stock Inventory Button */}
        <TouchableOpacity
          style={styles.viewInventoryBtn}
          activeOpacity={0.7}
          onPress={() =>
            router.push({
              pathname: '/product-details' as any,
              params: {
                name: productName,
                currentStock: initialStock,
                sku,
                dosageForm,
                sellingPrice: initialSellingPrice,
                costPrice,
                imageUrl: productImage,
              },
            })
          }
        >
          <MaterialCommunityIcons name="eye-outline" size={16} color="#0F264C" />
          <Text style={styles.viewInventoryText}>View Stock Inventory</Text>
        </TouchableOpacity>

        {/* 3-Column Metrics Card */}
        <View style={styles.metricsBox}>
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Current stock</Text>
            <Text style={styles.metricValue}>{initialStock} units</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Selling Price</Text>
            <Text style={styles.metricValue}>₦{initialSellingPrice}</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Cost price</Text>
            <Text style={styles.metricValue}>₦{costPrice}</Text>
          </View>
        </View>

        {/* Quantity Sold with Stepper */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>Quantity sold*</Text>
          <View style={styles.stepperContainer}>
            <TextInput
              style={styles.stepperValueText}
              keyboardType="numeric"
              value={String(quantitySold)}
              onChangeText={(val) => setQuantitySold(Math.max(1, parseInt(val, 10) || 1))}
            />
            <View style={styles.stepperControls}>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={handleDecrement}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons name="minus" size={18} color="#0F264C" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={handleIncrement}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons name="plus" size={18} color="#0F264C" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Payment Method Dropdown */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>Payment method</Text>
          <TouchableOpacity
            style={styles.dropdownInput}
            onPress={() => setIsPaymentModalVisible(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.dropdownValue}>{paymentMethod}</Text>
            <MaterialCommunityIcons name="chevron-down" size={22} color="#0F264C" />
          </TouchableOpacity>
        </View>

        {/* Unit Price (Optional) */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>Unit price (Optional)</Text>
          <View style={styles.currencyInputWrap}>
            <Text style={styles.currencyPrefix}>₦</Text>
            <TextInput
              style={styles.currencyInput}
              placeholder="1,200"
              placeholderTextColor="#94A3B8"
              keyboardType="numeric"
              value={unitPrice}
              onChangeText={setUnitPrice}
            />
          </View>
        </View>

        {/* Note (optional) */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>Note (optional)</Text>
          <TextInput
            style={styles.noteInput}
            placeholder="e.g. Customer purchase, walk-in, etc."
            placeholderTextColor="#94A3B8"
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            value={note}
            onChangeText={setNote}
          />
        </View>

        {/* Informational Callout */}
        <View style={styles.infoBanner}>
          <MaterialCommunityIcons
            name="information-outline"
            size={22}
            color="#0F264C"
            style={{ marginTop: 2 }}
          />
          <Text style={styles.infoBannerText}>
            After confirming, the stock will be reduced and the sale will be recorded in your sales history.
          </Text>
        </View>

        {/* Confirm Sale Action Button */}
        <TouchableOpacity
          style={[styles.confirmBtn, recordSaleMutation.isPending && styles.confirmBtnDisabled]}
          onPress={handleConfirmSale}
          disabled={recordSaleMutation.isPending}
          activeOpacity={0.85}
        >
          {recordSaleMutation.isPending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.confirmBtnText}>Confirm Sale</Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* Payment Method Selection Modal */}
      <Modal
        visible={isPaymentModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setIsPaymentModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Payment Method</Text>
              <TouchableOpacity onPress={() => setIsPaymentModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color="#0F264C" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={PAYMENT_METHODS}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.modalItemRow,
                    paymentMethod === item && styles.modalItemActive,
                  ]}
                  onPress={() => {
                    setPaymentMethod(item);
                    setIsPaymentModalVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      paymentMethod === item && styles.modalItemTextActive,
                    ]}
                  >
                    {item}
                  </Text>
                  {paymentMethod === item && (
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
export default SalesEntryScreen;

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
  headerTitle: {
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
    padding: 18,
    paddingBottom: 40,
  },
  productHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  imageBox: {
    width: 68,
    height: 68,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    marginRight: 16,
  },
  productImg: {
    width: '100%',
    height: '100%',
  },
  productHeaderText: {
    flex: 1,
  },
  productNameText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F264C',
    letterSpacing: -0.3,
  },
  dosageText: {
    fontSize: 13,
    color: '#0F264C',
    fontWeight: '500',
    marginTop: 4,
  },
  skuBadge: {
    backgroundColor: '#EDF2F7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 6,
  },
  skuText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F264C',
  },
  actionGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 12,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 8,
    paddingHorizontal: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#0F264C',
    backgroundColor: '#FFFFFF',
  },
  actionBtnActive: {
    backgroundColor: '#0F264C',
  },
  actionBtnText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#0F264C',
  },
  actionBtnTextActive: {
    color: '#FFFFFF',
  },
  viewInventoryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingVertical: 10,
    marginBottom: 16,
  },
  viewInventoryText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F264C',
  },
  metricsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 12,
    marginBottom: 20,
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 11,
    color: '#64748B',
    marginBottom: 4,
    textAlign: 'center',
  },
  metricValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F264C',
    textAlign: 'center',
  },
  metricDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#E2E8F0',
  },
  fieldSection: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F264C',
    marginBottom: 6,
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 16,
    height: 60,
  },
  stepperValueText: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F264C',
    flex: 1,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepperBtn: {
    width: 32,
    height: 32,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownInput: {
    height: 48,
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
  },
  dropdownValue: {
    fontSize: 14,
    color: '#0F172A',
  },
  currencyInputWrap: {
    height: 48,
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  currencyPrefix: {
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '600',
    marginRight: 6,
  },
  currencyInput: {
    flex: 1,
    height: '100%',
    fontSize: 14,
    color: '#0F172A',
  },
  noteInput: {
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#0F172A',
    minHeight: 76,
  },
  infoBanner: {
    flexDirection: 'row',
    backgroundColor: '#EDF2F7',
    borderRadius: 10,
    padding: 14,
    gap: 10,
    marginBottom: 20,
    alignItems: 'flex-start',
  },
  infoBannerText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: '#0F264C',
    fontWeight: '500',
  },
  confirmBtn: {
    backgroundColor: '#0F264C',
    height: 52,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmBtnDisabled: {
    opacity: 0.6,
  },
  confirmBtnText: {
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
    fontSize: 15,
    color: '#334155',
  },
  modalItemTextActive: {
    color: '#0F3764',
    fontWeight: '700',
  },
});