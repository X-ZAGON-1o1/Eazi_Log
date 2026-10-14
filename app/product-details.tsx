import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface ActivityRecord {
  id: string;
  date: string;
  type: 'Stock in' | 'Stock out' | 'Sale';
  quantity: string;
  registeredBy: string;
}

const SAMPLE_ACTIVITIES: ActivityRecord[] = [
  {
    id: '1',
    date: 'Sep 25, 2026',
    type: 'Stock in',
    quantity: '72',
    registeredBy: 'Owner',
  },
  {
    id: '2',
    date: 'Sep 23, 2026',
    type: 'Stock out',
    quantity: '12',
    registeredBy: 'Store Manager',
  },
  {
    id: '3',
    date: 'Aug 26, 2026',
    type: 'Sale',
    quantity: '03',
    registeredBy: 'Sales Attendant',
  },
  {
    id: '4',
    date: 'Aug 26, 2026',
    type: 'Sale',
    quantity: '05',
    registeredBy: 'Sales Attendant',
  },
  {
    id: '5',
    date: 'Aug 26, 2026',
    type: 'Stock out',
    quantity: '02',
    registeredBy: 'Owner',
  },
];

function ProductDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const productName = (params.name as string) || 'Paracetamol 500mg';
  const currentStock = params.currentStock ? String(params.currentStock) : '48';
  const sku = (params.sku as string) || 'SKU001';
  const dosageForm = (params.dosageForm as string) || 'Capsule';
  const sellingPrice = (params.sellingPrice as string) || '1,200';
  const costPrice = (params.costPrice as string) || '800';
  const reorderLevel = (params.reorderLevel as string) || '10';
  const expiryDate = (params.expiryDate as string) || 'Feb 2027';
  const batchNumber = (params.batchNumber as string) || 'B12345';
  const category = (params.category as string) || 'Category001';
  const supplier = (params.supplier as string) || 'ABC Pharma (Optional)';
  const description =
    (params.description as string) ||
    'Sorem ipsum dolor sit amet, consectetur adipiscing elit. Nunc vulputate libero et velit interdum, ac aliquet odio mattis.';
  const productImage =
    (params.imageUrl as string) ||
    'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=150';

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
      >
        {/* Product Identity Header */}
        <View style={styles.productHeader}>
          <View style={styles.imageBox}>
            <Image source={{ uri: productImage }} style={styles.productImg} />
          </View>
          <View style={styles.productHeaderText}>
            <Text style={styles.productNameText}>{productName}</Text>
            <Text style={styles.productSubtitle}>
              {dosageForm} | {sku}
            </Text>
            <View style={styles.inStockBadge}>
              <Text style={styles.inStockText}>In stock</Text>
            </View>
          </View>
        </View>

        {/* Pricing Row */}
        <View style={styles.pricingRow}>
          <View style={styles.priceCol}>
            <Text style={styles.priceValue}>₦{sellingPrice}</Text>
            <Text style={styles.priceLabel}>Selling Price</Text>
          </View>
          <View style={styles.priceDivider} />
          <View style={styles.priceCol}>
            <Text style={styles.priceValue}>₦{costPrice}</Text>
            <Text style={styles.priceLabel}>Cost Price</Text>
          </View>
        </View>

        {/* 4 Action Navigation Chips */}
        <View style={styles.actionGrid}>
          <TouchableOpacity
  style={styles.actionBtn}
  onPress={() =>
    router.push({
      pathname: '/sales-entry' as any,
      params: {
        name: productName,
        currentStock,
        sku,
        dosageForm,
        sellingPrice,
        costPrice,
        imageUrl: productImage,
      },
    })
  }
  activeOpacity={0.8}
>
  <MaterialCommunityIcons name="cart-outline" size={14} color="#0F264C" />
  <Text style={styles.actionBtnText}>Record Sale</Text>
</TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => router.push('/stock-adjust' as any)}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="plus-circle-outline" size={14} color="#0F264C" />
            <Text style={styles.actionBtnText}>Add Stock</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => router.push('/stock-adjust' as any)}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="minus-circle-outline" size={14} color="#0F264C" />
            <Text style={styles.actionBtnText}>Remove Stock</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => router.push('/add-product' as any)}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="pencil-outline" size={14} color="#0F264C" />
            <Text style={styles.actionBtnText}>Edit Product</Text>
          </TouchableOpacity>
        </View>

        {/* View Stock Inventory (Active Navy Pill) */}
        <View style={styles.viewInventoryActiveBtn}>
          <MaterialCommunityIcons name="eye-outline" size={16} color="#FFFFFF" />
          <Text style={styles.viewInventoryActiveText}>View Stock Inventory</Text>
        </View>

        {/* Metrics 4-Column Box */}
        <View style={styles.metricsBox}>
          <View style={styles.metricItem}>
            <Text style={styles.metricValue}>{currentStock}</Text>
            <Text style={styles.metricLabel}>Current stock</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricItem}>
            <Text style={styles.metricValue}>{reorderLevel}</Text>
            <Text style={styles.metricLabel}>Reorder level</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricItem}>
            <Text style={styles.metricValueSmall}>{expiryDate}</Text>
            <Text style={styles.metricLabel}>Expiry date</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricItem}>
            <Text style={styles.metricValueSmall}>{batchNumber}</Text>
            <Text style={styles.metricLabel}>Batch number</Text>
          </View>
        </View>

        {/* Product Information Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Product Information</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Category</Text>
          <Text style={styles.infoValue}>{category}</Text>
        </View>
        <View style={styles.rowBorder} />

        <TouchableOpacity style={styles.infoRow} activeOpacity={0.7}>
          <Text style={styles.infoLabel}>Supplier</Text>
          <View style={styles.supplierWrap}>
            <Text style={styles.infoValue}>{supplier}</Text>
            <MaterialCommunityIcons name="chevron-right" size={18} color="#0F264C" />
          </View>
        </TouchableOpacity>
        <View style={styles.rowBorder} />

        <View style={styles.descBlock}>
          <Text style={styles.infoLabel}>Description</Text>
          <Text style={styles.descValue}>{description}</Text>
        </View>

        {/* Recent Activity Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent activity</Text>
        </View>

        {/* Ledger Table */}
        <View style={styles.tableHeader}>
          <Text style={[styles.thText, { flex: 1.2 }]}>Date</Text>
          <Text style={[styles.thText, { flex: 1 }]}>Type</Text>
          <Text style={[styles.thText, { flex: 0.8, textAlign: 'center' }]}>Quantity</Text>
          <Text style={[styles.thText, { flex: 1.4, textAlign: 'right' }]}>Registered By</Text>
        </View>

        {SAMPLE_ACTIVITIES.map((activity) => (
          <View key={activity.id} style={styles.tableRow}>
            <Text style={[styles.tdText, { flex: 1.2 }]} numberOfLines={1}>
              {activity.date}
            </Text>
            <Text style={[styles.tdText, { flex: 1 }]} numberOfLines={1}>
              {activity.type}
            </Text>
            <Text style={[styles.tdText, { flex: 0.8, textAlign: 'center', fontWeight: '700' }]}>
              {activity.quantity}
            </Text>
            <Text style={[styles.tdText, { flex: 1.4, textAlign: 'right' }]} numberOfLines={1}>
              {activity.registeredBy}
            </Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

export default ProductDetailsScreen;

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
    width: 76,
    height: 76,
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
  productSubtitle: {
    fontSize: 13,
    color: '#0F264C',
    fontWeight: '500',
    marginTop: 4,
  },
  inStockBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 6,
  },
  inStockText: {
    color: '#15803D',
    fontSize: 12,
    fontWeight: '700',
  },
  pricingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  priceCol: {
    marginRight: 24,
  },
  priceValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F264C',
  },
  priceLabel: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  priceDivider: {
    width: 1,
    height: 28,
    backgroundColor: '#E2E8F0',
    marginRight: 24,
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
  actionBtnText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#0F264C',
  },
  viewInventoryActiveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#0F264C',
    borderRadius: 8,
    paddingVertical: 10,
    marginBottom: 16,
  },
  viewInventoryActiveText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  metricsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 8,
    marginBottom: 24,
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
  },
  metricValue: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F264C',
  },
  metricValueSmall: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F264C',
  },
  metricLabel: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 4,
    textAlign: 'center',
  },
  metricDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#E2E8F0',
  },
  sectionHeader: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F264C',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  infoLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F264C',
    width: 90,
  },
  infoValue: {
    fontSize: 13,
    color: '#0F264C',
    fontWeight: '500',
  },
  supplierWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rowBorder: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },
  descBlock: {
    paddingVertical: 10,
    marginBottom: 20,
  },
  descValue: {
    fontSize: 12,
    lineHeight: 18,
    color: '#0F264C',
    marginTop: 6,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EDF2F7',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
    marginBottom: 6,
  },
  thText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F264C',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  tdText: {
    fontSize: 12,
    color: '#0F264C',
    fontWeight: '500',
  },
});