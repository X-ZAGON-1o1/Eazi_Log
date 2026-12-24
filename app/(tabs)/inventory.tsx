import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Image,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { useProducts, Product } from '../../hooks/useInventory';
import { useAuth } from '../../context/AuthContext';

const CATEGORIES = ['All', 'Antibiotics', 'Analgesics', 'Vitamins', 'Supplements'];

export default function InventoryScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Role permissions check
  const canAddProduct = user?.role === 'Owner' || user?.role === 'Manager';

  // React Query hook for GET /api/products
  const {
    data: rawProducts = [],
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useProducts();

  // Client-side filtering by Search & Category
  const filteredProducts = useMemo(() => {
    return rawProducts.filter((item: Product) => {
      const matchesSearch =
        item.name?.toLowerCase().includes(search.toLowerCase()) ||
        item.sku?.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        selectedCategory === 'All' ||
        (item.description &&
          item.description.toLowerCase().includes(selectedCategory.toLowerCase()));

      return matchesSearch && matchesCategory;
    });
  }, [rawProducts, search, selectedCategory]);

  const renderStockBadge = (quantity: number, isLowStock?: boolean, reorderLevel?: number) => {
    const min = reorderLevel ?? 0;

    if (quantity <= 0) {
      return (
        <View style={[styles.badge, styles.badgeOut]}>
          <Text style={styles.badgeTextOut}>Out of stock</Text>
        </View>
      );
    }
    if (isLowStock || (min > 0 && quantity <= min)) {
      return (
        <View style={[styles.badge, styles.badgeLow]}>
          <Text style={styles.badgeTextLow}>Low stock ({quantity})</Text>
        </View>
      );
    }
    return (
      <View style={[styles.badge, styles.badgeIn]}>
        <Text style={styles.badgeTextIn}>{quantity} in stock</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top Header */}
      <View style={styles.topBar}>
        <Text style={styles.headerTitle}>Inventory</Text>
        
      </View>

      {/* Search & Add Product Action Row */}
      <View style={styles.actionRow}>
        <View style={styles.searchContainer}>
          <Feather name="search" size={16} color="#64748B" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products or SKU..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <MaterialCommunityIcons name="close-circle" size={16} color="#94A3B8" />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Display Add button only for authorized roles */}
        {canAddProduct && (
          <TouchableOpacity
            style={styles.addBtn}
            activeOpacity={0.85}
            onPress={() => router.push('/add-product' as any)}
          >
            <MaterialCommunityIcons name="plus" size={20} color="#FFFFFF" />
            <Text style={styles.addBtnText}>Add</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Category Filter Chips */}
      <View style={styles.categoryWrap}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={CATEGORIES}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.categoryList}
          renderItem={({ item }) => {
            const isActive = selectedCategory === item;
            return (
              <TouchableOpacity
                style={[styles.chip, isActive && styles.chipActive]}
                onPress={() => setSelectedCategory(item)}
              >
                <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                  {item}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Product List Content */}
      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#1800ad" />
          <Text style={styles.loadingText}>Fetching inventory from server...</Text>
        </View>
      ) : isError ? (
        <View style={styles.centerContainer}>
          <MaterialCommunityIcons name="alert-circle-outline" size={48} color="#DC2626" />
          <Text style={styles.errorTitle}>Could not load products</Text>
          <Text style={styles.errorSub}>
            {(error as any)?.response?.data?.message || 'Check your server connection.'}
          </Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => refetch()}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredProducts}
          keyExtractor={(item) => item._id || item.sku}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              colors={['#1800ad']}
              tintColor="#1800ad"
            />
          }
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const primaryImage =
              item.images && item.images.length > 0
                ? item.images[0]
                : 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=150';

            return (
              <TouchableOpacity
                style={styles.productCard}
                activeOpacity={0.7}
                onPress={() =>
                  router.push({
                    pathname: '/product-details' as any,
                    params: { id: item._id, sku: item.sku, name: item.name },
                  })
                }
              >
                <Image source={{ uri: primaryImage }} style={styles.productImg} />

                <View style={styles.productInfo}>
                  <Text style={styles.productName}>{item.name}</Text>
                  <Text style={styles.skuText}>SKU: {item.sku}</Text>
                  <View style={styles.metaRow}>
                    {renderStockBadge(item.quantity, item.isLowStock, item.reorderLevel)}
                  </View>
                </View>

                <View style={styles.priceCol}>
                  <Text style={styles.priceText}>
                    ₦{Number(item.price || 0).toLocaleString()}
                  </Text>
                  <MaterialCommunityIcons name="chevron-right" size={20} color="#94A3B8" />
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons name="package-variant" size={54} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No products found</Text>
              <Text style={styles.emptySub}>
                {search
                  ? `No results matching "${search}"`
                  : 'Start adding medicines and items to your catalog.'}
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: '#1800ad',
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    padding: 4,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    gap: 10,
  },
  searchContainer: {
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
    fontSize: 13,
    color: '#0F172A',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1800ad',
    borderRadius: 8,
    paddingHorizontal: 14,
    height: 44,
    gap: 4,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  categoryWrap: {
    marginTop: 10,
    marginBottom: 8,
  },
  categoryList: {
    paddingHorizontal: 20,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  chipActive: {
    backgroundColor: '#1800ad',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  productImg: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    marginRight: 12,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1800ad',
  },
  skuText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeIn: {
    backgroundColor: '#DCFCE7',
  },
  badgeTextIn: {
    fontSize: 11,
    fontWeight: '700',
    color: '#16A34A',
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
  priceCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  priceText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1800ad',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    color: '#64748B',
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1800ad',
    marginTop: 10,
  },
  errorSub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  retryBtn: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    backgroundColor: '#1800ad',
    borderRadius: 6,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 60,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1800ad',
    marginTop: 12,
  },
  emptySub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 20,
  },
});