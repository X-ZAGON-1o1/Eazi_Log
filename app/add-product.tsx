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
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import DropdownPicker from '../components/DropdownPicker';



export default function AddProductScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();

  //dropdown for categories
const [categories, setCategories] = useState([
    'Antibiotics',
    'Analgesics / Painkillers',
    'Vitamins & Supplements',
    'Antimalarials',
    'Beverages',
  ]);
  const [selectedCategory, setSelectedCategory] = useState('Antibiotics');

  const [supplier, setSupplier] = useState([
    'M & B',
    'Coca-cola',
    'Dangote Industries Ltd',
    'Yale',
    'Nestle',
  ]);
  const [selectedSupplier, setSelectedSupplier] = useState('Antibiotics');

  // Accordion collapsed/expanded states
  const [section1Open, setSection1Open] = useState(true);
  const [section2Open, setSection2Open] = useState(true);
  const [section3Open, setSection3Open] = useState(true);

  // Form State
  const [productImage, setProductImage] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [sku, setSku] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [reorderLevel, setReorderLevel] = useState('');
  
  const [batchNumber, setBatchNumber] = useState('BCHN1124');

  // Dropdown Modal States
  const [isCategoryModalVisible, setIsCategoryModalVisible] = useState(false);
  const [isSupplierModalVisible, setIsSupplierModalVisible] = useState(false);

  // Pick Image Handler
  const handlePickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission Denied', 'Please allow gallery access to upload product images.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setProductImage(result.assets[0].uri);
    }
  };

  // Create Product Mutation
  const addProductMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: name.trim(),
        category: category.trim() || undefined,
        sku: sku.trim(),
        price: parseFloat(sellingPrice),
        costPrice: costPrice ? parseFloat(costPrice) : undefined,
        quantity: parseInt(quantity, 10),
        reorderLevel: reorderLevel ? parseInt(reorderLevel, 10) : 5,
        supplier: supplier || undefined,
        batchNumber: batchNumber || undefined,
        imageUrl: productImage || undefined,
      };
      const res = await api.post('/api/products', payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      Alert.alert('Success', 'Product successfully added to inventory.', [
        {
          text: 'OK',
          onPress: () => router.back(),
        },
      ]);
    },
    onError: (err: any) => {
      Alert.alert(
        'Submission Failed',
        err?.response?.data?.message || 'Could not save the product. Please check your inputs.'
      );
    },
  });

  const handleSubmit = () => {
    if (!name.trim()) {
      Alert.alert('Missing Field', 'Product name is required.');
      return;
    }
    if (!category.trim()) {
      Alert.alert('Missing Field', 'Please select a product category.');
      return;
    }
    if (!sku.trim()) {
      Alert.alert('Missing Field', 'SKU is required.');
      return;
    }
    if (!sellingPrice.trim() || isNaN(Number(sellingPrice)) || Number(sellingPrice) <= 0) {
      Alert.alert('Invalid Price', 'Please enter a valid selling price.');
      return;
    }
    if (!quantity.trim() || isNaN(Number(quantity)) || Number(quantity) < 0) {
      Alert.alert('Invalid Stock', 'Please enter a valid initial stock quantity.');
      return;
    }

    addProductMutation.mutate();
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top Header Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#0F264C" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Add New Product</Text>

        <View style={styles.topBarRight}>
          <TouchableOpacity style={styles.iconBtn} activeOpacity={0.7}>
            <Ionicons name="notifications-outline" size={24} color="#0F264C" />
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
        {/* ================= SECTION 1: BASIC INFORMATION ================= */}
        <View style={styles.accordionCard}>
          <TouchableOpacity
            style={styles.accordionHeader}
            onPress={() => setSection1Open(!section1Open)}
            activeOpacity={0.7}
          >
            <View style={styles.accordionTitleRow}>
              <View style={styles.badgeNumber}>
                <Text style={styles.badgeText}>1</Text>
              </View>
              <Text style={styles.accordionTitle}>Basic Information</Text>
            </View>
            <MaterialCommunityIcons
              name={section1Open ? 'chevron-up' : 'chevron-down'}
              size={22}
              color="#0F264C"
            />
          </TouchableOpacity>

          {section1Open && (
            <View style={styles.accordionBody}>
              {/* Product Image Upload Box */}
              <View style={styles.uploadContainer}>
                <TouchableOpacity
                  style={styles.photoPlaceholder}
                  onPress={handlePickImage}
                  activeOpacity={0.8}
                >
                  {productImage ? (
                    <Image source={{ uri: productImage }} style={styles.previewImage} />
                  ) : (
                    <MaterialCommunityIcons name="camera-outline" size={36} color="#64748B" />
                  )}
                </TouchableOpacity>

                <View style={styles.uploadTextCol}>
                  <Text style={styles.uploadTitle}>Upload product image</Text>
                  <Text style={styles.uploadSubtitle}>JPG, PNG (Max 2MB)</Text>
                  <TouchableOpacity
                    style={styles.chooseFileBtn}
                    onPress={handlePickImage}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.chooseFileText}>Choose file</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Product Name */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Product name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter product name"
                  placeholderTextColor="#94A3B8"
                  value={name}
                  onChangeText={setName}
                />
              </View>

              {/* Category Dropdown */}
              <View>
      <DropdownPicker
        label="Category"
        selectedValue={selectedCategory}
        options={categories}
        onSelect={(cat) => setSelectedCategory(cat)}
        addNewLabel="+ Add new category"
        onAddNew={(newCat) => {
          // Add to local state or sync to backend
          setCategories((prev) => [...prev, newCat]);
        }}
      />
    </View>

              {/* SKU */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>SKU *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter SKU"
                  placeholderTextColor="#94A3B8"
                  value={sku}
                  onChangeText={setSku}
                  autoCapitalize="characters"
                />
              </View>
            </View>
          )}
        </View>

        {/* ================= SECTION 2: PRICING & STOCK ================= */}
        <View style={styles.accordionCard}>
          <TouchableOpacity
            style={styles.accordionHeader}
            onPress={() => setSection2Open(!section2Open)}
            activeOpacity={0.7}
          >
            <View style={styles.accordionTitleRow}>
              <View style={styles.badgeNumber}>
                <Text style={styles.badgeText}>2</Text>
              </View>
              <Text style={styles.accordionTitle}>Pricing & Stock</Text>
            </View>
            <MaterialCommunityIcons
              name={section2Open ? 'chevron-up' : 'chevron-down'}
              size={22}
              color="#0F264C"
            />
          </TouchableOpacity>

          {section2Open && (
            <View style={styles.accordionBody}>
              {/* Row: Selling Price & Cost Price */}
              <View style={styles.twoColRow}>
                <View style={styles.col}>
                  <Text style={styles.label}>Selling price *</Text>
                  <View style={styles.currencyInputWrap}>
                    <Text style={styles.currencyPrefix}>₦</Text>
                    <TextInput
                      style={styles.currencyInput}
                      placeholder="Enter selling price"
                      placeholderTextColor="#94A3B8"
                      keyboardType="numeric"
                      value={sellingPrice}
                      onChangeText={setSellingPrice}
                    />
                  </View>
                </View>

                <View style={styles.col}>
                  <Text style={styles.label}>Cost price (optional)</Text>
                  <View style={styles.currencyInputWrap}>
                    <Text style={styles.currencyPrefix}>₦</Text>
                    <TextInput
                      style={styles.currencyInput}
                      placeholder="Enter cost price"
                      placeholderTextColor="#94A3B8"
                      keyboardType="numeric"
                      value={costPrice}
                      onChangeText={setCostPrice}
                    />
                  </View>
                </View>
              </View>

              {/* Row: Current Stock & Reorder Level */}
              <View style={[styles.twoColRow, { marginTop: 14 }]}>
                <View style={styles.col}>
                  <Text style={styles.label}>Current stock quantity*</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter quantity"
                    placeholderTextColor="#94A3B8"
                    keyboardType="numeric"
                    value={quantity}
                    onChangeText={setQuantity}
                  />
                </View>

                <View style={styles.col}>
                  <Text style={styles.label}>Reorder level (optional)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter reorder level"
                    placeholderTextColor="#94A3B8"
                    keyboardType="numeric"
                    value={reorderLevel}
                    onChangeText={setReorderLevel}
                  />
                </View>
              </View>
            </View>
          )}
        </View>

        {/* ================= SECTION 3: PRODUCT DETAILS ================= */}
        <View style={styles.accordionCard}>
          <TouchableOpacity
            style={styles.accordionHeader}
            onPress={() => setSection3Open(!section3Open)}
            activeOpacity={0.7}
          >
            <View style={styles.accordionTitleRow}>
              <View style={styles.badgeNumber}>
                <Text style={styles.badgeText}>3</Text>
              </View>
              <Text style={styles.accordionTitle}>Product Details</Text>
            </View>
            <MaterialCommunityIcons
              name={section3Open ? 'chevron-up' : 'chevron-down'}
              size={22}
              color="#0F264C"
            />
          </TouchableOpacity>

          {section3Open && (
            <View style={styles.accordionBody}>
              <View style={styles.twoColRow}>
                {/* Supplier Dropdown */}
                <View style={styles.col}>
        
                  <DropdownPicker
        label="Supplier (optional)"
        selectedValue={selectedSupplier}
        options={supplier}
        onSelect={(sup) => setSelectedSupplier(sup)}
        addNewLabel="+ Add new category"
        onAddNew={(newSup) => {
          // Add to local state or sync to backend
          setSupplier((prev) => [...prev, newSup]);
        }}
      />
                </View>

                {/* Batch Number */}
                <View style={styles.col}>
                  <Text style={styles.label}>Batch number (optional)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="BCHN1124"
                    placeholderTextColor="#94A3B8"
                    value={batchNumber}
                    onChangeText={setBatchNumber}
                  />
                </View>
              </View>
            </View>
          )}
        </View>

        {/* Save Product Submit Button */}
        <TouchableOpacity
          style={[styles.saveBtn, addProductMutation.isPending && styles.saveBtnDisabled]}
          onPress={handleSubmit}
          disabled={addProductMutation.isPending}
          activeOpacity={0.85}
        >
          {addProductMutation.isPending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveBtnText}>Save Product</Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* ================= CATEGORY SELECTION MODAL ================= */}
      
      {/* ================= SUPPLIER SELECTION MODAL ================= */}
      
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
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F264C',
    letterSpacing: -0.3,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    backgroundColor: '#F8FAFC',
  },
  accordionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    marginBottom: 16,
    overflow: 'hidden',
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  accordionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  badgeNumber: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#0F264C',
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  accordionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F264C',
  },
  accordionBody: {
    paddingHorizontal: 16,
    paddingBottom: 18,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 14,
  },
  uploadContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 16,
  },
  photoPlaceholder: {
    width: 100,
    height: 90,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  uploadTextCol: {
    flex: 1,
  },
  uploadTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F264C',
  },
  uploadSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    marginBottom: 8,
  },
  chooseFileBtn: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  chooseFileText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F264C',
  },
  fieldGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F264C',
    marginBottom: 6,
  },
  input: {
    height: 48,
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  dropdownInput: {
    height: 48,
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
  },
  inputText: {
    fontSize: 14,
    color: '#0F172A',
  },
  placeholderText: {
    color: '#94A3B8',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 12,
  },
  col: {
    flex: 1,
  },
  currencyInputWrap: {
    height: 48,
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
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
  saveBtn: {
    backgroundColor: '#0F3764',
    height: 52,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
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
    maxHeight: '60%',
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