import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { api } from '../../services/api';
import { Product } from '../../types/inventory';

type FilterType = 'All' | 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Expiring Soon';

const FILTER_TABS: FilterType[] = [
  'All',
  'In Stock',
  'Low Stock',
  'Out of Stock',
  'Expiring Soon',
];

export default function InventoryScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<FilterType>('All');

  // Fetch real inventory products from Render backend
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

  // Sample fallback catalogue items to populate empty states or testing
  const fallbackProducts: any[] = [
    {
      _id: '1',
      name: 'Paracetamol 500mg',
      dosageForm: 'Tablet',
      quantity: 48,
      expiryDate: 'Feb 2027',
      price: 1200,
      imageUrl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=150',
      reorderLevel: 10,
    },
    {
      _id: '2',
      name: 'Amoxicillin 250mg',
      dosageForm: 'Capsule',
      quantity: 6,
      expiryDate: 'Feb 2027',
      price: 2500,
      imageUrl: 'https://images.unsplash.com/photo-1550572017-edd951aa8f72?w=150',
      reorderLevel: 10,
    },
    {
      _id: '3',
      name: 'Vitamin C 1000mg',
      dosageForm: 'Tablet',
      quantity: 32,
      expiryDate: 'Jun 2027',
      price: 3000,
      imageUrl: 'https://images.unsplash.com/photo-1577401239170-897942555fb3?w=150',
      reorderLevel: 10,
    },
    {
      _id: '4',
      name: 'Ibuprofen 400mg',
      dosageForm: 'Tablet',
      quantity: 9,
      expiryDate: 'Oct 2027',
      price: 1000,
      imageUrl: 'https://images.unsplash.com/photo-1585435557343-3b092031a831?w=150',
      reorderLevel: 10,
    },
    {
      _id: '5',
      name: 'Loratadine 10mg',
      dosageForm: 'Tablet',
      quantity: 0,
      expiryDate: 'Jul 2027',
      price: 1600,
      imageUrl: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=150',
      reorderLevel: 10,
    },
    {
      _id: '6',
      name: 'Oral Rehydration Salts',
      dosageForm: 'Sachet',
      quantity: 75,
      expiryDate: 'Sep 2027',
      price: 200,
      imageUrl: 'https://images.unsplash.com/photo-1607613009820-a29f7bb81c04?w=150',
      reorderLevel: 10,
    },
  ];

  const displayList = products.length > 0 ? products : fallbackProducts;

  // Filter and search logic
  const filteredList = useMemo(() => {
    return displayList.filter((item) => {
      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        item.name?.toLowerCase().includes(query) ||
        item.sku?.toLowerCase().includes(query) ||
        item.category?.toLowerCase().includes(query);

      if (!matchesSearch) return false;

      const qty = Number(item.quantity) || 0;
      const reorder = Number(item.reorderLevel) || 5;

      if (activeTab === 'In Stock') return qty > reorder;
      if (activeTab === 'Low Stock') return qty > 0 && qty <= reorder;
      if (activeTab === 'Out of Stock') return qty === 0;
      if (activeTab === 'Expiring Soon') return true;

      return true;
    });
  }, [displayList, searchQuery, activeTab]);

  const renderStatusPill = (qty: number, reorder: number) => {
    if (qty === 0) {
      return (
        <View style={[styles.pillBadge, styles.pillBadgeRed]}>
          <Text style={styles.pillTextRed}>Out of stock</Text>
        </View>
      );
    }
    if (qty <= reorder) {
      return (
        <View style={[styles.pillBadge, styles.pillBadgeYellow]}>
          <Text style={styles.pillTextYellow}>Low stock</Text>
        </View>
      );
    }
    return (
      <View style={[styles.pillBadge, styles.pillBadgeGreen]}>
        <Text style={styles.pillTextGreen}>In stock</Text>
      </View>
    );
  };

  const renderProductItem = ({ item }: { item: any }) => {
  const qty = Number(item.quantity) || 0;
  const reorder = Number(item.reorderLevel) || 5;

  const navigateToAdjust = () => {
    router.push({
      pathname: '/stock-adjust' as any,
      params: {
        id: item._id,
        name: item.name,
        currentStock: qty,
        imageUrl: item.imageUrl,
      },
    });
  };

  return (
    <TouchableOpacity
      style={styles.productCard}
      activeOpacity={0.7}
      onPress={navigateToAdjust}
    >
        {/* Product Thumbnail */}
        <View style={styles.imageWrapper}>
          {item.imageUrl ? (
            <Image source={{ uri: item.imageUrl }} style={styles.productImage} />
          ) : (
            <MaterialCommunityIcons name="pill" size={32} color="#94A3B8" />
          )}
        </View>

        {/* Product Details Column */}
        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.dosageText}>
            {item.dosageForm || item.category || 'Pharmaceutical'}
          </Text>
          <Text style={styles.stockMetaText}>
            Stock: <Text style={styles.boldText}>{qty}</Text>
            {'  |  '}Exp: {item.expiryDate || 'Feb 2027'}
          </Text>

          {/* Price & Status Pill Row */}
          <View style={styles.priceRow}>
            <TouchableOpacity onPress={navigateToAdjust} activeOpacity={0.8}>
            <Text style={styles.priceText}>
              ₦{Number(item.price || 0).toLocaleString()}
            </Text>
            </TouchableOpacity>
            {renderStatusPill(qty, reorder)}
          </View>
        </View>

        {/* Right Arrow Chevron */}
        <MaterialCommunityIcons
          name="chevron-right"
          size={20}
          color="#94A3B8"
          style={styles.chevronIcon}
        />
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Inventory</Text>
          <Text style={styles.headerSubtitle}>
            Total products: {displayList.length}
          </Text>
        </View>

        <View style={styles.headerIcons}>
          <TouchableOpacity style={styles.iconBtn} activeOpacity={0.7}
          onPress={() => router.push('/notifications' as any)}>
            <MaterialCommunityIcons name="bell-outline" size={24} color="#0F264C" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} activeOpacity={0.7}>
            <MaterialCommunityIcons name="account-circle" size={34} color="#0F264C" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search Bar & Filter Button */}
      <View style={styles.searchRow}>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color="#64748B" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products, categories..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <MaterialCommunityIcons name="close-circle" size={18} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity style={styles.filterBtn} activeOpacity={0.7}>
          <MaterialCommunityIcons name="filter-variant" size={22} color="#0F264C" />
        </TouchableOpacity>
      </View>

      {/* Filter Chips Horizontal Scroll */}
      <View style={styles.chipsWrapper}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={FILTER_TABS}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.chipsContainer}
          renderItem={({ item }) => {
            const isActive = activeTab === item;
            return (
              <TouchableOpacity
                style={[styles.chip, isActive && styles.chipActive]}
                onPress={() => setActiveTab(item)}
                activeOpacity={0.7}
              >
                <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                  {item}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Product List */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0F264C" />
        </View>
      ) : (
        <FlatList
          data={filteredList}
          keyExtractor={(item) => item._id}
          renderItem={renderProductItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#0F264C" />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons name="package-variant-closed" size={48} color="#CBD5E1" />
              <Text style={styles.emptyText}>
                No products found matching "{searchQuery}".
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F264C',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBtn: {
    padding: 2,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 12,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipsWrapper: {
    marginBottom: 12,
  },
  chipsContainer: {
    paddingHorizontal: 20,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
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
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  imageWrapper: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  productImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F264C',
    letterSpacing: -0.2,
  },
  dosageText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  stockMetaText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  boldText: {
    fontWeight: '700',
    color: '#0F172A',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
  },
  priceText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F264C',
  },
  pillBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  pillBadgeGreen: {
    backgroundColor: '#DCFCE7',
  },
  pillTextGreen: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
  },
  pillBadgeYellow: {
    backgroundColor: '#FEF3C7',
  },
  pillTextYellow: {
    fontSize: 11,
    fontWeight: '700',
    color: '#D97706',
  },
  pillBadgeRed: {
    backgroundColor: '#FEE2E2',
  },
  pillTextRed: {
    fontSize: 11,
    fontWeight: '700',
    color: '#DC2626',
  },
  chevronIcon: {
    marginLeft: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
  },
  emptyText: {
    fontSize: 14,
    color: '#94A3B8',
    marginTop: 10,
  },
});