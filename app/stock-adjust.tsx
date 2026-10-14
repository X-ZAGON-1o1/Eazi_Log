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
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';

type ActionTab = 'Record Sale' | 'Add Stock' | 'Remove Stock' | 'Edit Product';

const SUPPLIERS = ['ABC Pharm', 'Emzor Pharma', 'Fidson Healthcare', 'May & Baker'];

export default function StockAdjustScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams();

  // Selected product details passed from params (with fallbacks matching Figma)
  const productId = (params.id as string) || '1';
  const productName = (params.name as string) || 'Paracetamol 500mg';
  const initialStock = Number(params.currentStock) || 48;
  const productImage =
    (params.imageUrl as string) ||
    'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=150';

  const [activeTab, setActiveTab] = useState<ActionTab>('Add Stock');
  const [quantityToAdd, setQuantityToAdd] = useState(20);
  const [unitCost, setUnitCost] = useState('800');
  const [selectedSupplier, setSelectedSupplier] = useState('ABC Pharm');
  const [note, setNote] = useState('');
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);

  // Calculate projected new stock based on active tab
  const newStockQuantity =
    activeTab === 'Remove Stock'
      ? Math.max(0, initialStock - (quantityToAdd || 0))
      : initialStock + (quantityToAdd || 0);

  // Stepper handlers
  const handleDecrement = () => {
    if (quantityToAdd > 1) {
      setQuantityToAdd((prev) => prev - 1);
    }
  };

  const handleIncrement = () => {
    setQuantityToAdd((prev) => prev + 1);
  };

  // Submit stock adjustment
  const adjustMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        productId,
        type: activeTab === 'Remove Stock' ? 'out' : 'in',
        quantity: quantityToAdd,
        unitCost: unitCost ? parseFloat(unitCost) : undefined,
        supplier: selectedSupplier || undefined,
        note: note.trim() || undefined,
      };

      const res = await api.post('/api/inventory/adjust', payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      Alert.alert('Success', 'Stock successfully updated.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    },
    onError: (err: any) => {
      Alert.alert(
        'Adjustment Failed',
        err?.response?.data?.message || 'Could not update stock.'
      );
    },
  });

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top Navigation Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#0F264C" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Inventory</Text>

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
            <Text style={styles.currentStockText}>
              Current stock: <Text style={styles.boldStock}>{initialStock}</Text>
            </Text>
          </View>
        </View>

        {/* 4 Action Navigation Chips */}
        <View style={styles.actionGrid}>
          <TouchableOpacity
  style={[styles.actionBtn, activeTab === 'Record Sale' && styles.actionBtnActive]}
  onPress={() =>
    router.push({
      pathname: '/sales-entry' as any,
      params: {
        id: productId,
        name: productName,
        currentStock: initialStock,
        imageUrl: productImage,
      },
    })
  }
  activeOpacity={0.8}
>
  <MaterialCommunityIcons
    name="cart-outline"
    size={15}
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
            onPress={() => setActiveTab('Add Stock')}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="plus-circle-outline"
              size={15}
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
            onPress={() => setActiveTab('Remove Stock')}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="minus-circle-outline"
              size={15}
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
            onPress={() => setActiveTab('Edit Product')}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="pencil-outline"
              size={15}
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
        imageUrl: productImage,
      },
    })
  }
>
  <Ionicons name="eye-outline" size={16} color="#0F264C" />
  <Text style={styles.viewInventoryText}>View Stock Inventory</Text>
</TouchableOpacity>

        {/* Add Quantity Card with Stepper */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>
            {activeTab === 'Remove Stock' ? 'Remove quantity' : 'Add quantity'}
          </Text>
          <View style={styles.stepperContainer}>
            <TextInput
              style={styles.stepperValueText}
              keyboardType="numeric"
              value={String(quantityToAdd)}
              onChangeText={(val) => setQuantityToAdd(Number(val) || 0)}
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

        {/* Unit Cost (Optional) */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>Unit Cost (Optional)</Text>
          <View style={styles.currencyInputWrap}>
            <Text style={styles.currencyPrefix}>₦</Text>
            <TextInput
              style={styles.currencyInput}
              placeholder="800"
              placeholderTextColor="#94A3B8"
              keyboardType="numeric"
              value={unitCost}
              onChangeText={setUnitCost}
            />
          </View>
        </View>

        {/* Supplier (Optional) */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>Supplier (Optional)</Text>
          <TouchableOpacity
            style={styles.dropdownInput}
            onPress={() => setIsSupplierModalOpen(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.dropdownValue}>{selectedSupplier}</Text>
            <MaterialCommunityIcons name="chevron-down" size={22} color="#0F264C" />
          </TouchableOpacity>
        </View>

        {/* Note (optional) */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>Note (optional)</Text>
          <TextInput
            style={styles.noteInput}
            placeholder="e.g. Restock from supplier"
            placeholderTextColor="#94A3B8"
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            value={note}
            onChangeText={setNote}
          />
        </View>

        {/* Calculated New Stock Quantity Banner */}
        <View style={styles.infoBanner}>
          <Ionicons name="information-circle-outline" size={26} color="#0F264C" />
          <View style={styles.infoBannerContent}>
            <Text style={styles.infoBannerTitle}>New stock quantity</Text>
            <Text style={styles.infoBannerValue}>{newStockQuantity}</Text>
          </View>
        </View>

        {/* Confirm Action Button */}
        <TouchableOpacity
          style={[styles.confirmBtn, adjustMutation.isPending && styles.confirmBtnDisabled]}
          onPress={() => adjustMutation.mutate()}
          disabled={adjustMutation.isPending}
          activeOpacity={0.85}
        >
          {adjustMutation.isPending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.confirmBtnText}>Confirm</Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* Supplier Selection Modal */}
      <Modal
        visible={isSupplierModalOpen}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setIsSupplierModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Supplier</Text>
              <TouchableOpacity onPress={() => setIsSupplierModalOpen(false)}>
                <MaterialCommunityIcons name="close" size={24} color="#0F264C" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={SUPPLIERS}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.modalItemRow,
                    selectedSupplier === item && styles.modalItemActive,
                  ]}
                  onPress={() => {
                    setSelectedSupplier(item);
                    setIsSupplierModalOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      selectedSupplier === item && styles.modalItemTextActive,
                    ]}
                  >
                    {item}
                  </Text>
                  {selectedSupplier === item && (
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
    padding: 2,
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
    alignItems: 'center',
    marginBottom: 20,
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
  currentStockText: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  boldStock: {
    fontWeight: '700',
    color: '#0F264C',
  },
  actionGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 14,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#0F264C',
    backgroundColor: '#FFFFFF',
  },
  actionBtnActive: {
    backgroundColor: '#0F264C',
  },
  actionBtnText: {
    fontSize: 11,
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
    marginBottom: 20,
  },
  viewInventoryText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F264C',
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
    height: 64,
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
    color: '#64748B',
    fontWeight: '600',
    marginRight: 6,
  },
  currencyInput: {
    flex: 1,
    height: '100%',
    fontSize: 14,
    color: '#0F172A',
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
  noteInput: {
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#0F172A',
    minHeight: 80,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    padding: 16,
    gap: 14,
    marginBottom: 20,
  },
  infoBannerContent: {
    flex: 1,
  },
  infoBannerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F264C',
  },
  infoBannerValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F264C',
    marginTop: 2,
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