import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Ionicons, Feather } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { LineChart } from 'react-native-gifted-charts';
import { useRouter } from 'expo-router';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Product } from '../../types/inventory';

const { width } = Dimensions.get('window');

export default function DashboardScreen() {
  const router = useRouter();
  const { user } = useAuth();

  // Fetch real-time products catalog
  const {
    data: products = [],
    isLoading,
    isRefetching,
    refetch,
  } = useQuery<Product[]>({
    queryKey: ['products'],
    queryFn: async () => {
      const res = await api.get('/api/products');
      return Array.isArray(res.data) ? res.data : res.data.products || [];
    },
  });

  // Calculate live metric totals
  const metrics = useMemo(() => {
    let stockValuation = 0;
    const lowStockItems: Product[] = [];

    products.forEach((item) => {
      const qty = Number(item.quantity) || 0;
      const price = Number(item.price) || 0;
      const reorderLevel = Number(item.reorderLevel) || 0;

      stockValuation += qty * price;
      if (item.isLowStock || qty <= reorderLevel) {
        lowStockItems.push(item);
      }
    });

    return {
      stockValuation,
      lowStockCount: lowStockItems.length,
      lowStockList: lowStockItems,
    };
  }, [products]);

  // Chart dataset matching Figma curve
  const chartData = [
    { value: 10, label: 'Sep 20' },
    { value: 16, label: '21' },
    { value: 17, label: '22' },
    { value: 22, label: '23' },
    { value: 19, label: '24' },
    { value: 27, label: '25' },
    { value: 29, label: '26' },
  ];

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0F264C" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top App Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity activeOpacity={0.7}>
          <Feather name="menu" size={24} color="#0F264C" />
        </TouchableOpacity>
        <View style={styles.topBarRight}>
          <TouchableOpacity style={styles.iconButton} activeOpacity={0.7}
          onPress={() => router.push('/notifications' as any)}>
            <MaterialCommunityIcons name="bell-outline" size={24} color="#0F264C" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.avatarButton} activeOpacity={0.7}>
            <MaterialCommunityIcons name="account-circle" size={34} color="#0F264C" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#0F264C" />
        }
      >
        {/* Welcome Header */}
        <View style={styles.welcomeSection}>
          <Text style={styles.greetingTitle}>
            Good morning, {user?.name?.split(' ')[0] || 'John'}
          </Text>
          <Text style={styles.greetingSubtitle}>
            Here’s what’s happening with your store today.
          </Text>

          {/* Date Selector Badge */}
          <TouchableOpacity style={styles.dateSelector} activeOpacity={0.7}>
            <MaterialCommunityIcons name="calendar-month-outline" size={16} color="#0F264C" />
            <Text style={styles.dateText}>Today, Oct 02, 2026</Text>
            <MaterialCommunityIcons name="chevron-down" size={16} color="#0F264C" />
          </TouchableOpacity>
        </View>

        {/* 2x2 Metric Cards Grid */}
        <View style={styles.kpiGrid}>
          {/* Card 1: Total Sales (Featured Navy Card) */}
          <View style={[styles.kpiCard, styles.kpiCardNavy]}>
            <View style={styles.kpiHeader}>
              <View style={styles.iconBubbleNavy}>
                <Ionicons name="cart-outline" size={18} color="#0F264C" />
              </View>
              <Text style={styles.kpiTitleNavy}>Total Sales</Text>
            </View>
            <Text style={styles.kpiValueNavy}>₦24,800</Text>
            <View style={styles.trendRow}>
              <View style={styles.trendPillGreen}>
                <Feather name="arrow-up" size={12} color="#15803D" />
                <Text style={styles.trendPillTextGreen}>12%</Text>
              </View>
              <Text style={styles.trendLabelNavy}>vs. yesterday</Text>
            </View>
          </View>

          {/* Card 2: Products Sold */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiHeader}>
              <View style={styles.iconBubbleLight}>
                <MaterialCommunityIcons name="package-variant" size={18} color="#0F264C" />
              </View>
              <Text style={styles.kpiTitle}>Products Sold</Text>
            </View>
            <Text style={styles.kpiValue}>18</Text>
            <View style={styles.trendRow}>
              <View style={styles.trendPillGreen}>
                <Feather name="arrow-up" size={12} color="#15803D" />
                <Text style={styles.trendPillTextGreen}>20%</Text>
              </View>
              <Text style={styles.trendLabel}>vs. yesterday</Text>
            </View>
          </View>

          {/* Card 3: Stock Value */}
          
          <View style={styles.kpiCard}>
            <View style={styles.kpiHeader}>
              <View style={styles.iconBubbleLight}>
                <Ionicons name="stats-chart-outline" size={16} color="#0F264C" />
              </View>
              <Text style={styles.kpiTitle}>Stock Value</Text>
            </View>
            <Text style={styles.kpiValue}>
              ₦{metrics.stockValuation > 0 ? metrics.stockValuation.toLocaleString() : '532,400'}
            </Text>
            <View style={styles.trendRow}>
              <View style={styles.trendPillGreen}>
                <Feather name="arrow-up" size={12} color="#15803D" />
                <Text style={styles.trendPillTextGreen}>8%</Text>
              </View>
              <Text style={styles.trendLabel}>vs. last week</Text>
            </View>
          </View>

          {/* Card 4: Low Stock Items */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiHeader}>
              <View style={styles.iconBubbleLight}>
                <Feather name="alert-triangle" size={16} color="#0F264C" />
              </View>
              <Text style={styles.kpiTitle}>Low Stock Items</Text>
            </View>
            <Text style={styles.kpiValue}>{metrics.lowStockCount || 5}</Text>
            <View style={styles.trendRow}>
              <View style={styles.trendPillRed}>
                <Feather name="arrow-down" size={12} color="#DC2626" />
                <Text style={styles.trendPillTextRed}>2%</Text>
              </View>
              <Text style={styles.trendLabel}>vs. yesterday</Text>
            </View>
          </View>
        </View>

        {/* Sales Overview Chart Card */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Text style={styles.sectionHeaderTitle}>Sales Overview</Text>
            <TouchableOpacity style={styles.filterDropdown} activeOpacity={0.7}>
              <Text style={styles.filterDropdownText}>Last 7 days</Text>
              <MaterialCommunityIcons name="chevron-down" size={16} color="#0F264C" />
            </TouchableOpacity>
          </View>

          <View style={styles.chartContainer}>
            <LineChart
              data={chartData}
              width={width - 80}
              height={150}
              curved
              isAnimated
              color="#0F264C"
              thickness={2.2}
              startFillColor="#2563EB"
              endFillColor="#FFFFFF"
              startOpacity={0.25}
              endOpacity={0.02}
              areaChart
              dataPointsColor="#0F264C"
              dataPointsRadius={4}
              yAxisColor="transparent"
              xAxisColor="#E2E8F0"
              yAxisTextStyle={styles.axisText}
              xAxisLabelTextStyle={styles.axisText}
              formatYLabel={(label) => (label === '0' ? '₦0' : `₦${label}k`)}
              rulesColor="#F1F5F9"
              rulesType="solid"
              yAxisLabelWidth={36}
            />
          </View>
        </View>

        {/* Low Stock Items List Section */}
        <View style={styles.tableCard}>
          <View style={styles.tableHeaderRow}>
            <Text style={styles.sectionHeaderTitle}>Low Stock Items</Text>
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/inventory')}
              activeOpacity={0.7}
            >
              <Text style={styles.viewAllText}>View all →</Text>
            </TouchableOpacity>
          </View>

          {/* Alert Item Rows */}
          {(metrics.lowStockList.length > 0
            ? metrics.lowStockList.slice(0, 5)
            : [
                { _id: '1', name: 'Amoxicillin 250mg', quantity: 12, reorderLevel: 20 },
                { _id: '2', name: 'Ibuprofen 400mg', quantity: 5, reorderLevel: 10 },
                { _id: '3', name: 'Multivitamin Syrup', quantity: 8, reorderLevel: 15 },
                { _id: '4', name: 'Diclofenac Gel', quantity: 7, reorderLevel: 15 },
                { _id: '5', name: 'Hydrogen Peroxide', quantity: 3, reorderLevel: 10 },
              ]
          ).map((item) => (
            <View key={item._id} style={styles.tableRow}>
              <View style={styles.tableNameCol}>
                <View style={styles.redDot} />
                <Text style={styles.productNameText} numberOfLines={1}>
                  {item.name}
                </Text>
              </View>
              <Text style={styles.currentQtyText}>{item.quantity}</Text>
              <Text style={styles.reorderQtyText}>{item.reorderLevel}</Text>
            </View>
          ))}
        </View>

        {/* Recent Sales Section Placeholder */}
        <View style={styles.tableCard}>
          <Text style={styles.sectionHeaderTitle}>Recent Sales</Text>
        </View>
      </ScrollView>

      {/* Floating Action Button (FAB) */}
      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.85}
        onPress={() => router.push('../add-product')}
      >
        <Ionicons name="add" size={36} color="#FFFFFF" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  topBarRight: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  iconButton: { padding: 2 },
  avatarButton: { padding: 2 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 90 },
  welcomeSection: { marginTop: 12, marginBottom: 20 },
  greetingTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F264C',
    letterSpacing: -0.4,
  },
  greetingSubtitle: {
    fontSize: 14,
    color: '#475569',
    marginTop: 4,
    fontWeight: '400',
  },
  dateSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    alignSelf: 'flex-start',
  },
  dateText: { fontSize: 13, fontWeight: '700', color: '#0F264C' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 20 },
  kpiCard: {
    width: (width - 52) / 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
  },
  kpiCardNavy: { backgroundColor: '#0F264C', borderColor: '#0F264C' },
  kpiHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  iconBubbleLight: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconBubbleNavy: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  kpiTitle: { fontSize: 13, fontWeight: '600', color: '#0F264C' },
  kpiTitleNavy: { fontSize: 13, fontWeight: '600', color: '#FFFFFF' },
  kpiValue: { fontSize: 22, fontWeight: '800', color: '#0F264C', marginBottom: 8 },
  kpiValueNavy: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', marginBottom: 8 },
  trendRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  trendPillGreen: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    gap: 2,
  },
  trendPillTextGreen: { fontSize: 11, fontWeight: '700', color: '#15803D' },
  trendPillRed: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    gap: 2,
  },
  trendPillTextRed: { fontSize: 11, fontWeight: '700', color: '#DC2626' },
  trendLabel: { fontSize: 11, color: '#64748B' },
  trendLabelNavy: { fontSize: 11, color: '#CBD5E1' },
  chartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    padding: 16,
    marginBottom: 20,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionHeaderTitle: { fontSize: 16, fontWeight: '700', color: '#0F264C' },
  filterDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 4,
  },
  filterDropdownText: { fontSize: 12, color: '#0F264C', fontWeight: '500' },
  chartContainer: { alignItems: 'center', marginLeft: -16 },
  axisText: { color: '#64748B', fontSize: 10 },
  tableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    padding: 16,
    marginBottom: 16,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  viewAllText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  tableNameCol: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 8 },
  redDot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: '#EF4444' },
  productNameText: { fontSize: 13, fontWeight: '600', color: '#0F264C' },
  currentQtyText: { width: 40, textAlign: 'right', fontSize: 13, fontWeight: '600', color: '#0F264C' },
  reorderQtyText: { width: 40, textAlign: 'right', fontSize: 13, fontWeight: '600', color: '#64748B' },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#0F264C',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
});