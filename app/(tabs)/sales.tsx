import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LineChart } from 'react-native-gifted-charts';
import { useRouter } from 'expo-router';

const { width } = Dimensions.get('window');

interface RecentSaleItem {
  id: string;
  productName: string;
  customerName: string;
  date: string;
  quantity: number;
  unitPrice: number;
  paymentMethod: 'Cash' | 'Card' | 'Bank Transfer';
  imageUrl: string;
}

const RECENT_SALES: RecentSaleItem[] = [
  {
    id: '1',
    productName: 'Paracetamol 500mg',
    customerName: 'Alex Morgan',
    date: 'Sep 26',
    quantity: 2,
    unitPrice: 1200,
    paymentMethod: 'Cash',
    imageUrl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=150',
  },
  {
    id: '2',
    productName: 'Amoxicillin 250mg',
    customerName: 'Sarah Connor',
    date: 'Sep 26',
    quantity: 2,
    unitPrice: 1200,
    paymentMethod: 'Card',
    imageUrl: 'https://images.unsplash.com/photo-1550572017-edd951aa8f72?w=150',
  },
  {
    id: '3',
    productName: 'Multivitamin Syrup',
    customerName: 'Mary Smith',
    date: 'Sep 26',
    quantity: 3,
    unitPrice: 1800,
    paymentMethod: 'Bank Transfer',
    imageUrl: 'https://images.unsplash.com/photo-1577401239170-897942555fb3?w=150',
  },
];

function SalesScreen() {
  const router = useRouter();

  const chartData = [
    { value: 10, label: 'Sep 20' },
    { value: 16, label: '21' },
    { value: 17, label: '22' },
    { value: 22, label: '23' },
    { value: 19, label: '24' },
    { value: 27, label: '25' },
    { value: 29, label: '26' },
  ];

  const renderPaymentBadge = (method: RecentSaleItem['paymentMethod']) => {
    switch (method) {
      case 'Cash':
        return (
          <View style={[styles.badge, styles.badgeCash]}>
            <Text style={styles.badgeTextCash}>Cash</Text>
          </View>
        );
      case 'Card':
        return (
          <View style={[styles.badge, styles.badgeCard]}>
            <Text style={styles.badgeTextCard}>Card</Text>
          </View>
        );
      case 'Bank Transfer':
        return (
          <View style={[styles.badge, styles.badgeTransfer]}>
            <Text style={styles.badgeTextTransfer}>Bank Transfer</Text>
          </View>
        );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top App Bar */}
      <View style={styles.topBar}>
        <View style={styles.titleContainer}>
          <Text style={styles.screenTitle}>Sales</Text>
          <Text style={styles.screenSubtitle}>
            View and manage your sales records. Track performace, filter by date and export reports.
          </Text>
        </View>

        <View style={styles.topBarRight}>
          <TouchableOpacity style={styles.iconBtn} activeOpacity={0.7}
          onPress={() => router.push('/notifications' as any)}>
            <MaterialCommunityIcons name="bell-outline" size={24} color="#0F264C" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} activeOpacity={0.7}>
            <MaterialCommunityIcons name="account-circle" size={34} color="#0F264C" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Date Range Selector Dropdown */}
        <TouchableOpacity style={styles.dateSelector} activeOpacity={0.8}>
          <View style={styles.dateSelectorLeft}>
            <MaterialCommunityIcons name="calendar-month-outline" size={18} color="#0F264C" />
            <Text style={styles.dateSelectorText}>Sep 20, 2026 - Sep 26, 2026</Text>
          </View>
          <MaterialCommunityIcons name="chevron-down" size={20} color="#0F264C" />
        </TouchableOpacity>

        {/* Record Sale Primary Action */}
        <TouchableOpacity
          style={styles.recordSaleBtn}
          activeOpacity={0.85}
          onPress={() => router.push('/sales-entry' as any)}
        >
          <MaterialCommunityIcons name="cart-outline" size={20} color="#FFFFFF" />
          <Text style={styles.recordSaleBtnText}>Record Sale</Text>
        </TouchableOpacity>

        {/* 2x2 Metric Cards Grid */}
        <View style={styles.metricsGrid}>
          {/* Total Sales */}
          <View style={styles.metricCard}>
            <View style={styles.metricHeader}>
              <View style={styles.iconBubble}>
                <MaterialCommunityIcons name="cart-outline" size={16} color="#0F264C" />
              </View>
              <Text style={styles.metricTitle}>Total Sales</Text>
            </View>
            <Text style={styles.metricValue}>₦24,800</Text>
            <View style={styles.trendRow}>
              <View style={styles.trendPillGreen}>
                <MaterialCommunityIcons name="arrow-up" size={12} color="#15803D" />
                <Text style={styles.trendPillTextGreen}>12%</Text>
              </View>
              <Text style={styles.trendLabel}>vs. previous 7 days</Text>
            </View>
          </View>

          {/* Total Transactions */}
          <View style={styles.metricCard}>
            <View style={styles.metricHeader}>
              <View style={styles.iconBubble}>
                <MaterialCommunityIcons name="file-document-outline" size={16} color="#0F264C" />
              </View>
              <Text style={styles.metricTitle}>Total Transactions</Text>
            </View>
            <Text style={styles.metricValue}>18</Text>
            <View style={styles.trendRow}>
              <View style={styles.trendPillGreen}>
                <MaterialCommunityIcons name="arrow-up" size={12} color="#15803D" />
                <Text style={styles.trendPillTextGreen}>20%</Text>
              </View>
              <Text style={styles.trendLabel}>vs. previous 7 days</Text>
            </View>
          </View>

          {/* Average Sale Value */}
          <View style={styles.metricCard}>
            <View style={styles.metricHeader}>
              <View style={styles.iconBubble}>
                <MaterialCommunityIcons name="clock-outline" size={16} color="#0F264C" />
              </View>
              <Text style={styles.metricTitle}>Average Sale Value</Text>
            </View>
            <Text style={styles.metricValue}>₦1,378</Text>
            <View style={styles.trendRow}>
              <View style={styles.trendPillGreen}>
                <MaterialCommunityIcons name="arrow-up" size={12} color="#15803D" />
                <Text style={styles.trendPillTextGreen}>8%</Text>
              </View>
              <Text style={styles.trendLabel}>vs. previous 7 days</Text>
            </View>
          </View>

          {/* Refunds */}
          <View style={styles.metricCard}>
            <View style={styles.metricHeader}>
              <View style={styles.iconBubble}>
                <MaterialCommunityIcons name="backup-restore" size={16} color="#0F264C" />
              </View>
              <Text style={styles.metricTitle}>Refunds</Text>
            </View>
            <Text style={styles.metricValue}>0</Text>
            <View style={styles.trendRow}>
              <View style={styles.trendPillGray}>
                <MaterialCommunityIcons name="minus" size={12} color="#64748B" />
              </View>
              <Text style={styles.trendLabel}>no change</Text>
            </View>
          </View>
        </View>

        {/* Sales Overview Chart Card */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartTitle}>Sales Overview</Text>
            <TouchableOpacity style={styles.chartDropdown} activeOpacity={0.7}>
              <Text style={styles.chartDropdownText}>Last 7 days</Text>
              <MaterialCommunityIcons name="chevron-down" size={16} color="#0F264C" />
            </TouchableOpacity>
          </View>

          <View style={styles.chartWrap}>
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

        {/* Recent Sales Section */}
        <View style={styles.recentSalesCard}>
          <View style={styles.recentSalesHeader}>
            <Text style={styles.recentSalesTitle}>Recent Sales</Text>
            <TouchableOpacity activeOpacity={0.7}>
              <Text style={styles.viewAllText}>View all</Text>
            </TouchableOpacity>
          </View>

          {RECENT_SALES.map((sale) => (
            <TouchableOpacity
              key={sale.id}
              style={styles.saleRow}
              activeOpacity={0.7}
            >
              <View style={styles.saleThumbnailWrap}>
                <Image source={{ uri: sale.imageUrl }} style={styles.saleThumbnail} />
              </View>

              <View style={styles.saleInfoCol}>
                <Text style={styles.saleProductName} numberOfLines={1}>
                  {sale.productName}
                </Text>
                <Text style={styles.saleCustomerMeta}>
                  {sale.customerName} | {sale.date}
                </Text>
              </View>

              <View style={styles.salePricingCol}>
                <Text style={styles.saleQtyMultiplier}>{sale.quantity}x</Text>
                <Text style={styles.saleTotalBreakdown}>
                  {sale.quantity} x ₦{sale.unitPrice.toLocaleString()}
                </Text>
              </View>

              <View style={styles.badgeWrap}>{renderPaymentBadge(sale.paymentMethod)}</View>

              <MaterialCommunityIcons name="chevron-right" size={18} color="#94A3B8" />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default SalesScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
  },
  titleContainer: {
    flex: 1,
    paddingRight: 12,
  },
  screenTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F264C',
    letterSpacing: -0.5,
  },
  screenSubtitle: {
    fontSize: 12,
    lineHeight: 16,
    color: '#475569',
    marginTop: 4,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  iconBtn: {
    padding: 2,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  dateSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 14,
    height: 46,
    marginTop: 8,
    marginBottom: 14,
  },
  dateSelectorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateSelectorText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F264C',
  },
  recordSaleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0F264C',
    borderRadius: 8,
    height: 48,
    gap: 8,
    marginBottom: 18,
  },
  recordSaleBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 18,
  },
  metricCard: {
    width: (width - 52) / 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  iconBubble: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  metricTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F264C',
    flex: 1,
  },
  metricValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F264C',
    marginBottom: 8,
  },
  trendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  trendPillGreen: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 8,
    gap: 2,
  },
  trendPillTextGreen: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D',
  },
  trendPillGray: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  trendLabel: {
    fontSize: 10,
    color: '#64748B',
  },
  chartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    padding: 16,
    marginBottom: 18,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F264C',
  },
  chartDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 4,
  },
  chartDropdownText: {
    fontSize: 12,
    color: '#0F264C',
    fontWeight: '500',
  },
  chartWrap: {
    alignItems: 'center',
    marginLeft: -16,
  },
  axisText: {
    color: '#64748B',
    fontSize: 10,
  },
  recentSalesCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    padding: 16,
    marginBottom: 16,
  },
  recentSalesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  recentSalesTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F264C',
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  saleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  saleThumbnailWrap: {
    width: 44,
    height: 44,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    marginRight: 10,
  },
  saleThumbnail: {
    width: '100%',
    height: '100%',
  },
  saleInfoCol: {
    flex: 1.5,
  },
  saleProductName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F264C',
  },
  saleCustomerMeta: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  salePricingCol: {
    alignItems: 'flex-end',
    marginRight: 8,
  },
  saleQtyMultiplier: {
    fontSize: 11,
    color: '#64748B',
  },
  saleTotalBreakdown: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F264C',
    marginTop: 2,
  },
  badgeWrap: {
    marginRight: 6,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeCash: {
    backgroundColor: '#E2E8F0',
  },
  badgeTextCash: {
    fontSize: 10,
    fontWeight: '700',
    color: '#334155',
  },
  badgeCard: {
    backgroundColor: '#FEF3C7',
  },
  badgeTextCard: {
    fontSize: 10,
    fontWeight: '700',
    color: '#D97706',
  },
  badgeTransfer: {
    backgroundColor: '#EDE9FE',
  },
  badgeTextTransfer: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6D28D9',
  },
});