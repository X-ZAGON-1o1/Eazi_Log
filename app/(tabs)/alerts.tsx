import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

type AlertFilter = 'All' | 'Low Stock' | 'Out of Stock' | 'Expiring Soon';

interface AlertItem {
  id: string;
  name: string;
  sku: string;
  type: 'Low Stock' | 'Out of Stock' | 'Expiring Soon';
  detail: string;
  timestamp: string;
  imageUrl: string;
  currentStock: number;
}

const ALERT_ITEMS: AlertItem[] = [
  {
    id: '1',
    name: 'Amoxicillin 250mg',
    sku: 'SKU001',
    type: 'Low Stock',
    detail: '8 left',
    timestamp: 'Oct 3, 9:12 AM',
    imageUrl: 'https://images.unsplash.com/photo-1550572017-edd951aa8f72?w=150',
    currentStock: 8,
  },
  {
    id: '2',
    name: 'Loratadine 10mg',
    sku: 'SKU002',
    type: 'Out of Stock',
    detail: '0 left',
    timestamp: 'Oct 3, 8:47 AM',
    imageUrl: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=150',
    currentStock: 0,
  },
  {
    id: '3',
    name: 'Hydrogen Peroxide',
    sku: 'SKU003',
    type: 'Expiring Soon',
    detail: 'Expires in 5 days',
    timestamp: 'Oct 3, 8:21 AM',
    imageUrl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=150',
    currentStock: 14,
  },
  {
    id: '4',
    name: 'Ibuprofen 400mg',
    sku: 'SKU004',
    type: 'Low Stock',
    detail: '12 left',
    timestamp: 'Oct 3, 7:56 AM',
    imageUrl: 'https://images.unsplash.com/photo-1585435557343-3b092031a831?w=150',
    currentStock: 12,
  },
  {
    id: '5',
    name: 'Diclofenac Gel',
    sku: 'SKU005',
    type: 'Low Stock',
    detail: '4 left',
    timestamp: 'Oct 3, 7:15 AM',
    imageUrl: 'https://images.unsplash.com/photo-1607613009820-a29f7bb81c04?w=150',
    currentStock: 4,
  },
];

function AlertsScreen() {
  const router = useRouter();
  const [activeFilter, setActiveFilter] = useState<AlertFilter>('All');

  const filterTabs = [
    { label: 'All (15)', value: 'All' as AlertFilter },
    { label: 'Low Stock (7)', value: 'Low Stock' as AlertFilter },
    { label: 'Out of Stock (3)', value: 'Out of Stock' as AlertFilter },
    { label: 'Expiring Soon (4)', value: 'Expiring Soon' as AlertFilter },
  ];

  const filteredItems = useMemo(() => {
    if (activeFilter === 'All') return ALERT_ITEMS;
    return ALERT_ITEMS.filter((item) => item.type === activeFilter);
  }, [activeFilter]);

  const renderBadge = (type: AlertItem['type']) => {
    switch (type) {
      case 'Low Stock':
        return (
          <View style={[styles.badge, styles.badgeLow]}>
            <Text style={styles.badgeTextLow}>Low Stock</Text>
          </View>
        );
      case 'Out of Stock':
        return (
          <View style={[styles.badge, styles.badgeOut]}>
            <Text style={styles.badgeTextOut}>Out of Stock</Text>
          </View>
        );
      case 'Expiring Soon':
        return (
          <View style={[styles.badge, styles.badgeExpiring]}>
            <Text style={styles.badgeTextExpiring}>Expiring Soon</Text>
          </View>
        );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top Header */}
      <View style={styles.topBar}>
        <View style={styles.titleContainer}>
          <Text style={styles.screenTitle}>Alerts</Text>
          <Text style={styles.screenSubtitle}>
            Stay on top of important updates and take action when needed.
          </Text>
        </View>

        <View style={styles.topBarRight}>
          <TouchableOpacity
            style={styles.iconBtn}
            activeOpacity={0.7}
            onPress={() => router.push('/notifications' as any)}
          >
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
        {/* 2x2 Metric Cards Grid */}
        <View style={styles.metricsGrid}>
          {/* Low Stock */}
          <View style={styles.metricCard}>
            <View style={styles.metricTop}>
              <View style={[styles.metricIconWrap, { backgroundColor: '#FEF3C7' }]}>
                <MaterialCommunityIcons name="alert" size={14} color="#D97706" />
              </View>
              <Text style={styles.metricHeaderTitle}>Low Stock</Text>
            </View>
            <Text style={styles.metricValue}>7</Text>
            <Text style={styles.metricSub}>items need restocking</Text>
          </View>

          {/* Out of Stock */}
          <View style={styles.metricCard}>
            <View style={styles.metricTop}>
              <View style={[styles.metricIconWrap, { backgroundColor: '#FEE2E2' }]}>
                <MaterialCommunityIcons name="minus-circle" size={14} color="#DC2626" />
              </View>
              <Text style={styles.metricHeaderTitle}>Out of Stock</Text>
            </View>
            <Text style={styles.metricValue}>3</Text>
            <Text style={styles.metricSub}>items are out of stock</Text>
          </View>

          {/* Expiring Soon */}
          <View style={styles.metricCard}>
            <View style={styles.metricTop}>
              <View style={[styles.metricIconWrap, { backgroundColor: '#FFEDD5' }]}>
                <MaterialCommunityIcons name="clock-outline" size={14} color="#EA580C" />
              </View>
              <Text style={styles.metricHeaderTitle}>Expiring Soon</Text>
            </View>
            <Text style={styles.metricValue}>4</Text>
            <Text style={styles.metricSub}>items will expire within 7 days</Text>
          </View>

          {/* Sync Issues */}
          <View style={styles.metricCard}>
            <View style={styles.metricTop}>
              <View style={[styles.metricIconWrap, { backgroundColor: '#EDE9FE' }]}>
                <MaterialCommunityIcons name="sync" size={14} color="#7C3AED" />
              </View>
              <Text style={styles.metricHeaderTitle}>Sync Issues</Text>
            </View>
            <Text style={styles.metricValue}>1</Text>
            <Text style={styles.metricSub}>Limited access (sales & inventory)</Text>
          </View>
        </View>

        {/* Filter Tabs Chips */}
        <View style={styles.chipsWrap}>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={filterTabs}
            keyExtractor={(item) => item.value}
            contentContainerStyle={styles.chipsContainer}
            renderItem={({ item }) => {
              const isActive = activeFilter === item.value;
              return (
                <TouchableOpacity
                  style={[styles.chip, isActive && styles.chipActive]}
                  onPress={() => setActiveFilter(item.value)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        </View>

        {/* Alert Items List */}
        <View style={styles.listContainer}>
          {filteredItems.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.alertCard}
              activeOpacity={0.7}
              onPress={() =>
                router.push({
                  pathname: '/stock-adjust' as any,
                  params: {
                    id: item.id,
                    name: item.name,
                    sku: item.sku,
                    currentStock: item.currentStock,
                    imageUrl: item.imageUrl,
                  },
                })
              }
            >
              <View style={styles.thumbWrap}>
                <Image source={{ uri: item.imageUrl }} style={styles.thumb} />
              </View>

              <View style={styles.cardInfo}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <Text style={styles.cardSku}>SKU: {item.sku}</Text>

                <View style={styles.badgeRow}>{renderBadge(item.type)}</View>

                <Text style={styles.metaRow}>
                  {item.detail ? `${item.detail} • ` : ''}
                  <Text style={styles.metaTimestamp}>{item.timestamp}</Text>
                </Text>
              </View>

              <MaterialCommunityIcons name="chevron-right" size={20} color="#0F264C" />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default AlertsScreen;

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
    paddingBottom: 14,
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
    fontSize: 13,
    lineHeight: 18,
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
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  metricCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: '#DBEAFE',
    padding: 14,
  },
  metricTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  metricIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  metricHeaderTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F264C',
    flex: 1,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F264C',
    marginBottom: 4,
  },
  metricSub: {
    fontSize: 11,
    color: '#64748B',
    lineHeight: 14,
  },
  chipsWrap: {
    marginBottom: 16,
    marginHorizontal: -20,
  },
  chipsContainer: {
    paddingHorizontal: 20,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
  },
  chipActive: {
    backgroundColor: '#0F264C',
  },
  chipText: {
    fontSize: 13,
    color: '#0F264C',
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  listContainer: {
    gap: 12,
  },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: '#DBEAFE',
    padding: 14,
  },
  thumbWrap: {
    width: 58,
    height: 58,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    marginRight: 14,
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  cardInfo: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F264C',
  },
  cardSku: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    marginTop: 6,
    marginBottom: 6,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeLow: {
    backgroundColor: '#FEF3C7',
  },
  badgeTextLow: {
    fontSize: 11,
    fontWeight: '700',
    color: '#D97706',
  },
  badgeOut: {
    backgroundColor: '#FEE2E2',
  },
  badgeTextOut: {
    fontSize: 11,
    fontWeight: '700',
    color: '#DC2626',
  },
  badgeExpiring: {
    backgroundColor: '#FFEDD5',
  },
  badgeTextExpiring: {
    fontSize: 11,
    fontWeight: '700',
    color: '#EA580C',
  },
  metaRow: {
    fontSize: 11,
    color: '#0F264C',
    fontWeight: '600',
  },
  metaTimestamp: {
    color: '#64748B',
    fontWeight: '400',
  },
});