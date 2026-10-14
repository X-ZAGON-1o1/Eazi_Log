import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons, Feather } from '@expo/vector-icons';

type ReportTab = 'Overview' | 'Sales' | 'Inventory' | 'Stock Movement';

interface TopProduct {
  id: string;
  name: string;
  qtySold: number;
  revenue: string;
  percentage: string;
  image: string;
}

const TOP_PRODUCTS: TopProduct[] = [
  {
    id: '1',
    name: 'Paracetamol 500mg',
    qtySold: 8,
    revenue: '₦3,200',
    percentage: '13% of sale',
    image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=150',
  },
  {
    id: '2',
    name: 'Multivitamin Syrup',
    qtySold: 5,
    revenue: '₦2,500',
    percentage: '10% of sale',
    image: 'https://images.unsplash.com/photo-1550572017-edd951aa8f72?w=150',
  },
  {
    id: '3',
    name: 'Amoxicillin 250mg',
    qtySold: 4,
    revenue: '₦2,000',
    percentage: '8% of sale',
    image: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=150',
  },
];

const CHART_BARS = [
  { day: 'Sep 20', height: 28, dot: true },
  { day: '21', height: 48, dot: true },
  { day: '22', height: 50, dot: true },
  { day: '23', height: 70, dot: true },
  { day: '24', height: 60, dot: true },
  { day: '25', height: 95, dot: true },
  { day: '26', height: 105, dot: true },
];

export default function ReportsScreen() {
  const router = useRouter();

  const [selectedTab, setSelectedTab] = useState<ReportTab>('Overview');
  const [dateRange, setDateRange] = useState('Sep 20, 2026 - Sep 26, 2026');

  const handleExport = () => {
    Alert.alert('Export Report', 'Generating PDF and CSV reports for download...', [
      { text: 'Done' },
    ]);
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
        {/* Title Header */}
        <Text style={styles.mainTitle}>Reports</Text>
        <Text style={styles.subtitle}>
          Access details reports on your inventory, sales and business performance
        </Text>

        {/* Date Filter Dropdown */}
        <TouchableOpacity style={styles.dateSelector} activeOpacity={0.8}>
          <View style={styles.dateSelectorLeft}>
            <MaterialCommunityIcons name="calendar-month-outline" size={20} color="#0F264C" />
            <Text style={styles.dateSelectorText}>{dateRange}</Text>
          </View>
          <MaterialCommunityIcons name="chevron-down" size={22} color="#0F264C" />
        </TouchableOpacity>

        {/* Export Report Button */}
        <TouchableOpacity style={styles.exportBtn} activeOpacity={0.85} onPress={handleExport}>
          <Feather name="download" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
          <Text style={styles.exportBtnText}>Export Report</Text>
        </TouchableOpacity>

        {/* 2x2 Metric Cards Grid */}
        <View style={styles.metricsGrid}>
          {/* Total Sales */}
          <View style={styles.metricCard}>
            <View style={styles.metricHeaderRow}>
              <View style={[styles.metricIconWrap, { backgroundColor: '#F1F5F9' }]}>
                <MaterialCommunityIcons name="cart-outline" size={14} color="#64748B" />
              </View>
              <Text style={styles.metricLabel}>Total Sales</Text>
            </View>
            <Text style={styles.metricValue}>₦24,800</Text>
            <View style={styles.trendRow}>
              <View style={[styles.trendBadge, styles.trendBadgeUp]}>
                <Text style={styles.trendBadgeTextUp}>↑ 12%</Text>
              </View>
              <Text style={styles.trendContext}>vs. previous 7 days</Text>
            </View>
          </View>

          {/* Total Products Sold */}
          <View style={styles.metricCard}>
            <View style={styles.metricHeaderRow}>
              <View style={[styles.metricIconWrap, { backgroundColor: '#F1F5F9' }]}>
                <MaterialCommunityIcons name="package-variant-closed" size={14} color="#64748B" />
              </View>
              <Text style={styles.metricLabel}>Total Products Sold</Text>
            </View>
            <Text style={styles.metricValue}>18</Text>
            <View style={styles.trendRow}>
              <View style={[styles.trendBadge, styles.trendBadgeUp]}>
                <Text style={styles.trendBadgeTextUp}>↑ 20%</Text>
              </View>
              <Text style={styles.trendContext}>vs. previous 7 days</Text>
            </View>
          </View>

          {/* Average Order Value */}
          <View style={styles.metricCard}>
            <View style={styles.metricHeaderRow}>
              <View style={[styles.metricIconWrap, { backgroundColor: '#F1F5F9' }]}>
                <MaterialCommunityIcons name="clock-outline" size={14} color="#64748B" />
              </View>
              <Text style={styles.metricLabel}>Average Order Value</Text>
            </View>
            <Text style={styles.metricValue}>₦1,378</Text>
            <View style={styles.trendRow}>
              <View style={[styles.trendBadge, styles.trendBadgeUp]}>
                <Text style={styles.trendBadgeTextUp}>↑ 8%</Text>
              </View>
              <Text style={styles.trendContext}>vs. previous 7 days</Text>
            </View>
          </View>

          {/* Low Stock Items */}
          <View style={styles.metricCard}>
            <View style={styles.metricHeaderRow}>
              <View style={[styles.metricIconWrap, { backgroundColor: '#F1F5F9' }]}>
                <MaterialCommunityIcons name="alert-outline" size={14} color="#64748B" />
              </View>
              <Text style={styles.metricLabel}>Low Stock Items</Text>
            </View>
            <Text style={styles.metricValue}>7</Text>
            <View style={styles.trendRow}>
              <View style={[styles.trendBadge, styles.trendBadgeDown]}>
                <Text style={styles.trendBadgeTextDown}>↓ 2%</Text>
              </View>
              <Text style={styles.trendContext}>vs. yesterday</Text>
            </View>
          </View>
        </View>

        {/* Tab Filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabScroll}
        >
          {(['Overview', 'Sales', 'Inventory', 'Stock Movement'] as ReportTab[]).map((tab) => {
            const isActive = selectedTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[styles.tabChip, isActive && styles.tabChipActive]}
                onPress={() => setSelectedTab(tab)}
                activeOpacity={0.8}
              >
                <Text style={[styles.tabChipText, isActive && styles.tabChipTextActive]}>
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Sales Overview Chart Card */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartTitle}>Sales Overview</Text>
            <View style={styles.rangeSelector}>
              <Text style={styles.rangeSelectorText}>Last 7 days</Text>
              <MaterialCommunityIcons name="chevron-down" size={16} color="#0F264C" />
            </View>
          </View>

          {/* Chart View with Pure Native Elements */}
          <View style={styles.chartWrapper}>
            {/* Y Axis Labels */}
            <View style={styles.yAxisCol}>
              <Text style={styles.yLabel}>₦40k</Text>
              <Text style={styles.yLabel}>₦30k</Text>
              <Text style={styles.yLabel}>₦20k</Text>
              <Text style={styles.yLabel}>₦10k</Text>
              <Text style={styles.yLabel}>₦0</Text>
            </View>

            {/* Grid & Chart Area */}
            <View style={styles.graphContainer}>
              {/* Grid Lines */}
              <View style={styles.gridLineRow} />
              <View style={styles.gridLineRow} />
              <View style={styles.gridLineRow} />
              <View style={styles.gridLineRow} />
              <View style={styles.gridLineRow} />

              {/* Data Trend Wave */}
              <View style={styles.barsContainer}>
                {CHART_BARS.map((bar, index) => (
                  <View key={index} style={styles.barCol}>
                    <View
                      style={[
                        styles.barFill,
                        { height: bar.height },
                      ]}
                    >
                      <View style={styles.dotMarker} />
                    </View>
                    <Text style={styles.xLabel}>{bar.day}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </View>

        {/* Top Selling Products Card */}
        <View style={styles.topProductsSection}>
          <View style={styles.topProductsHeader}>
            <Text style={styles.sectionTitle}>Top Selling Products</Text>
            <TouchableOpacity activeOpacity={0.7}>
              <Text style={styles.viewAllText}>View all</Text>
            </TouchableOpacity>
          </View>

          {TOP_PRODUCTS.map((prod) => (
            <View key={prod.id} style={styles.productRow}>
              <Image source={{ uri: prod.image }} style={styles.prodThumb} />
              <View style={styles.prodInfoCol}>
                <Text style={styles.prodName}>{prod.name}</Text>
                <Text style={styles.prodQty}>Qty Sold: {prod.qtySold}</Text>
              </View>
              <Text style={styles.prodRevenue}>{prod.revenue}</Text>
              <View style={styles.prodPercentBadge}>
                <Text style={styles.prodPercentText}>{prod.percentage}</Text>
              </View>
            </View>
          ))}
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
    marginBottom: 16,
    lineHeight: 18,
  },
  dateSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 14,
    height: 48,
    marginBottom: 12,
  },
  dateSelectorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dateSelectorText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F264C',
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0F264C',
    borderRadius: 8,
    height: 48,
    marginBottom: 20,
  },
  exportBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  metricCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: '#DBEAFE',
    padding: 14,
  },
  metricHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  metricIconWrap: {
    width: 22,
    height: 22,
    borderRadius: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    flex: 1,
  },
  metricValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F264C',
    marginBottom: 6,
  },
  trendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  trendBadge: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  trendBadgeUp: {
    backgroundColor: '#DCFCE7',
  },
  trendBadgeTextUp: {
    fontSize: 10,
    fontWeight: '700',
    color: '#16A34A',
  },
  trendBadgeDown: {
    backgroundColor: '#FEE2E2',
  },
  trendBadgeTextDown: {
    fontSize: 10,
    fontWeight: '700',
    color: '#DC2626',
  },
  trendContext: {
    fontSize: 9,
    color: '#64748B',
  },
  tabScroll: {
    gap: 8,
    marginBottom: 16,
  },
  tabChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
  },
  tabChipActive: {
    backgroundColor: '#0F264C',
  },
  tabChipText: {
    fontSize: 13,
    color: '#0F264C',
    fontWeight: '600',
  },
  tabChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  chartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: '#DBEAFE',
    padding: 16,
    marginBottom: 20,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  chartTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F264C',
  },
  rangeSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 4,
  },
  rangeSelectorText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0F264C',
  },
  chartWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  yAxisCol: {
    justifyContent: 'space-between',
    height: 120,
    paddingRight: 8,
  },
  yLabel: {
    fontSize: 10,
    color: '#0F264C',
    fontWeight: '700',
  },
  graphContainer: {
    flex: 1,
    height: 145,
    justifyContent: 'space-between',
    position: 'relative',
  },
  gridLineRow: {
    height: 1,
    backgroundColor: '#F1F5F9',
    width: '100%',
  },
  barsContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    top: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 4,
  },
  barCol: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    width: 32,
  },
  barFill: {
    width: 14,
    backgroundColor: '#DBEAFE',
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  dotMarker: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#0F264C',
    marginTop: -3,
  },
  xLabel: {
    fontSize: 10,
    color: '#0F264C',
    fontWeight: '600',
    marginTop: 6,
  },
  topProductsSection: {
    marginTop: 4,
  },
  topProductsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F264C',
  },
  viewAllText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  prodThumb: {
    width: 38,
    height: 38,
    borderRadius: 6,
    marginRight: 12,
  },
  prodInfoCol: {
    flex: 1,
  },
  prodName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F264C',
  },
  prodQty: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  prodRevenue: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F264C',
    marginRight: 8,
  },
  prodPercentBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  prodPercentText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1E40AF',
  },
});