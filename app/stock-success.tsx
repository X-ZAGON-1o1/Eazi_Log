import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function StockSuccessScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  // Dynamic parameters passed from add-product / adjust-stock
  const productName = (params.name as string) || 'Paracetamol 500mg';
  const sku = (params.sku as string) || 'SKU001';
  const form = (params.form as string) || 'Tablet';
  const previousStock = Number(params.previousStock ?? 48);
  const addedQuantity = Number(params.addedQuantity ?? 20);
  const newStock = Number(params.newStock ?? (previousStock + addedQuantity));
  const imageUri = (params.image as string) || 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=300';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      {/* Top Bar with Notifications and Profile Avatar */}
      <View style={styles.topBar}>
        <View style={{ flex: 1 }} />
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

      <View style={styles.contentWrap}>
        {/* Success Circle Icon */}
        <View style={styles.successIconCircle}>
          <MaterialCommunityIcons name="check" size={36} color="#FFFFFF" />
        </View>

        {/* Title */}
        <Text style={styles.title}>Stock added successfully!</Text>

        {/* Product Identity Card */}
        <View style={styles.productCard}>
          <Image source={{ uri: imageUri }} style={styles.productImage} />
          <View style={styles.productDetails}>
            <Text style={styles.productName}>{productName}</Text>
            <View style={styles.skuBadge}>
              <Text style={styles.skuBadgeText}>{sku}</Text>
            </View>
            <Text style={styles.productForm}>{form}</Text>
          </View>
        </View>

        {/* Stock Breakdown Card */}
        <View style={styles.statsCard}>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Previous stock</Text>
            <Text style={styles.statValue}>{previousStock}</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Added quantity</Text>
            <Text style={styles.statValue}>{addedQuantity}</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statRow}>
            <Text style={styles.statLabel}>New stock</Text>
            <Text style={styles.statValue}>{newStock}</Text>
          </View>
        </View>

        {/* Action Buttons */}
        <TouchableOpacity
          style={styles.viewProductBtn}
          activeOpacity={0.85}
          onPress={() =>
            router.push({
              pathname: '/product-details' as any,
              params: { sku, name: productName },
            })
          }
        >
          <Text style={styles.viewProductBtnText}>View Product</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.backInventoryBtn}
          activeOpacity={0.8}
          onPress={() => router.replace('/(tabs)/inventory' as any)}
        >
          <Text style={styles.backInventoryBtnText}>Back to Inventory</Text>
        </TouchableOpacity>
      </View>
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
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    padding: 4,
  },
  contentWrap: {
    flex: 1,
    paddingHorizontal: 20,
    alignItems: 'center',
    paddingTop: 40,
  },
  successIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#0F264C',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F264C',
    letterSpacing: -0.5,
    marginBottom: 24,
    textAlign: 'center',
  },
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    paddingHorizontal: 16,
    marginBottom: 28,
  },
  productImage: {
    width: 80,
    height: 80,
    borderRadius: 10,
    marginRight: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  productDetails: {
    flex: 1,
  },
  productName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F264C',
    marginBottom: 6,
  },
  skuBadge: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  skuBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  productForm: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '500',
  },
  statsCard: {
    alignSelf: 'stretch',
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingVertical: 6,
    paddingHorizontal: 16,
    marginBottom: 28,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },
  statLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F264C',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F264C',
  },
  statDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },
  viewProductBtn: {
    alignSelf: 'stretch',
    height: 50,
    backgroundColor: '#0F264C',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  viewProductBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  backInventoryBtn: {
    alignSelf: 'stretch',
    height: 50,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#0F264C',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backInventoryBtnText: {
    color: '#0F264C',
    fontSize: 16,
    fontWeight: '700',
  },
});