import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Image,
  InteractionManager,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import { useLoadingStore } from "../store/useLoadingStore";

interface ProductActivity {
  id: string;
  productId: string;
  type:
    | "added"
    | "sale"
    | "refund"
    | "restocked"
    | "deducted"
    | "edited"
    | string;
  quantity: number;
  userName: string;
  userRole?: string;
  createdAt: string;
  notes?: string;
}

export default function ProductDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { user, token: authToken } = useAuth();

  const productId =
    (params.id as string) ||
    (params.productId as string) ||
    (params._id as string) ||
    "";

  const navigateWithLoader = (
    pathname: string,
    navParams?: Record<string, any>,
  ) => {
    useLoadingStore.getState().startNavigation();
    requestAnimationFrame(() => {
      InteractionManager.runAfterInteractions(() => {
        router.push({
          pathname: pathname as any,
          params: navParams,
        });
      });
    });
  };

  // 1. Fetch live product details
  const {
    data: productData,
    isLoading: isProductLoading,
    refetch: refetchProduct,
    isRefetching: isProductRefetching,
  } = useQuery({
    queryKey: ["product", productId],
    queryFn: async () => {
      if (!productId) return null;
      const res = await api.get(`/api/products/${productId}`);
      return res.data?.data || res.data?.product || res.data;
    },
    enabled: Boolean(productId),
    staleTime: 1000 * 30,
  });

  // 2. Fetch live logged activities from the audit trail endpoint
  const {
    data: activities = [],
    isLoading: isActivitiesLoading,
    refetch: refetchActivities,
    isRefetching: isActivitiesRefetching,
  } = useQuery<ProductActivity[]>({
    queryKey: ["product-activities", productId],
    queryFn: async () => {
      if (!productId) return [];
      try {
        const res = await api.get(`/api/products/${productId}/activities`, {
          headers: {
            Authorization: authToken ? `Bearer ${authToken}` : undefined,
            "x-user-id": user?.id,
          },
        });
        const raw = res.data?.data || res.data?.activities || res.data;
        return Array.isArray(raw) ? raw : [];
      } catch {
        return [];
      }
    },
    enabled: Boolean(productId),
    staleTime: 1000 * 10,
  });

  const onRefresh = async () => {
    await Promise.all([refetchProduct(), refetchActivities()]);
  };

  const isRefreshing = isProductRefetching || isActivitiesRefetching;

  const product = productData || {};
  const productName =
    product.name || (params.name as string) || "Product Details";
  const currentStock = Number(
    product.quantity ?? params.currentStock ?? params.quantity ?? 0,
  );
  const sku = product.sku || (params.sku as string) || "N/A";
  const dosageForm =
    product.form ||
    (params.dosageForm as string) ||
    (params.form as string) ||
    "Item";
  const sellingPrice = Number(product.price ?? params.sellingPrice ?? 0);
  const costPrice = Number(product.costPrice ?? params.costPrice ?? 0);
  const reorderLevel = Number(product.reorderLevel ?? params.reorderLevel ?? 5);
  const batchNumber =
    product.batchNumber || (params.batchNumber as string) || "N/A";
  const category = product.category || (params.category as string) || "General";
  const supplier =
    product.supplier || (params.supplier as string) || "Not Specified";
  const description =
    product.description ||
    (params.description as string) ||
    "No additional description provided for this product.";

  const expiryRaw = product.expiryDate || params.expiryDate;
  const expiryDate = expiryRaw
    ? new Date(expiryRaw).toLocaleDateString("en-GB", {
        month: "short",
        year: "numeric",
      })
    : "N/A";

  const productImage =
    (product.images && product.images.length > 0 ? product.images[0] : null) ||
    (params.imageUrl as string) ||
    "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=150";

  const isLowStock =
    product.isLowStock || (reorderLevel > 0 && currentStock <= reorderLevel);
  const isOutOfStock = currentStock <= 0;

  // Maximum 5 activities displayed on this screen
  const recentActivities = activities.slice(0, 5);

  const getActivityBadge = (type: string) => {
    switch ((type || "").toLowerCase()) {
      case "added":
        return { text: "Added", bg: "#EFF6FF", color: "#1E40AF" };
      case "sale":
        return { text: "Sale", bg: "#DCFCE7", color: "#15803D" };
      case "refund":
        return { text: "Refund", bg: "#FEF3C7", color: "#B45309" };
      case "restocked":
        return { text: "Restock", bg: "#F3E8FF", color: "#7E22CE" };
      case "deducted":
      case "removed":
        return { text: "Removed", bg: "#FEE2E2", color: "#DC2626" };
      case "edited":
      default:
        return { text: "Edited", bg: "#F1F5F9", color: "#475569" };
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "Recent";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    } catch {
      return "Recent";
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      {/* Top Header Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#1800ad" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Product Details</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={["#1800ad"]}
            tintColor="#1800ad"
          />
        }
      >
        {isProductLoading && !productData ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color="#1800ad" />
            <Text style={styles.loadingText}>Syncing product details...</Text>
          </View>
        ) : null}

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
            <View
              style={[
                styles.stockBadge,
                isOutOfStock
                  ? styles.badgeOutOfStock
                  : isLowStock
                    ? styles.badgeLowStock
                    : styles.badgeInStock,
              ]}
            >
              <Text
                style={[
                  styles.stockBadgeText,
                  isOutOfStock
                    ? styles.textOutOfStock
                    : isLowStock
                      ? styles.textLowStock
                      : styles.textInStock,
                ]}
              >
                {isOutOfStock
                  ? "Out of stock"
                  : isLowStock
                    ? "Low stock"
                    : "In stock"}
              </Text>
            </View>
          </View>
        </View>

        {/* Pricing Row */}
        <View style={styles.pricingRow}>
          <View style={styles.priceCol}>
            <Text style={styles.priceValue}>
              ₦{sellingPrice.toLocaleString()}
            </Text>
            <Text style={styles.priceLabel}>Selling Price</Text>
          </View>
          <View style={styles.priceDivider} />
          <View style={styles.priceCol}>
            <Text style={styles.priceValue}>
              {costPrice > 0 ? `₦${costPrice.toLocaleString()}` : "—"}
            </Text>
            <Text style={styles.priceLabel}>Cost Price</Text>
          </View>
        </View>

        {/* 3 Action Buttons */}
        <View style={styles.actionGrid}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() =>
              navigateWithLoader("/sales-entry", {
                id: productId,
                productId,
                name: productName,
                currentStock: String(currentStock),
                sku,
                dosageForm,
                imageUrl: productImage,
              })
            }
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="cart-outline"
              size={15}
              color="#1800ad"
            />
            <Text style={styles.actionBtnText}>Record Sale</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() =>
              navigateWithLoader("/stock-adjust", {
                productId,
                id: productId,
                name: productName,
                currentStock: String(currentStock),
                sku,
                imageUrl: productImage,
              })
            }
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="tune-variant"
              size={15}
              color="#1800ad"
            />
            <Text style={styles.actionBtnText}>Adjust Stock</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() =>
              navigateWithLoader("/add-product", {
                editMode: "true",
                productId,
                name: productName,
                sku,
                quantity: String(currentStock),
              })
            }
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="pencil-outline"
              size={15}
              color="#1800ad"
            />
            <Text style={styles.actionBtnText}>Edit Product</Text>
          </TouchableOpacity>
        </View>

        {/* Submit Refund Action */}
        <TouchableOpacity
          style={styles.viewInventoryActiveBtn}
          activeOpacity={0.85}
          onPress={() => navigateWithLoader("/refund-entry")}
        >
          <MaterialCommunityIcons
            name="backup-restore"
            size={16}
            color="#FFFFFF"
          />
          <Text style={styles.viewInventoryActiveText}>Submit Refund</Text>
        </TouchableOpacity>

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

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Supplier</Text>
          <View style={styles.supplierWrap}>
            <Text style={styles.infoValue}>{supplier}</Text>
          </View>
        </View>
        <View style={styles.rowBorder} />

        <View style={styles.descBlock}>
          <Text style={styles.infoLabel}>Description</Text>
          <Text style={styles.descValue}>{description}</Text>
        </View>

        {/* Recent Activity Section Header with View all button */}
        <View style={styles.activityHeaderRow}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          {activities.length > 0 && (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() =>
                navigateWithLoader("/product-activities", {
                  id: productId,
                  productName,
                })
              }
            >
              <Text style={styles.viewAllLink}>
                View all ({activities.length})
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Recent Activity Table */}
        <View style={styles.tableCard}>
          <View style={styles.tableHeader}>
            <Text style={[styles.thText, { flex: 1.1 }]}>Date</Text>
            <Text style={[styles.thText, { flex: 1.3 }]}>Type</Text>
            <Text style={[styles.thText, { flex: 0.8, textAlign: "center" }]}>
              Qty
            </Text>
            <Text style={[styles.thText, { flex: 1.6, textAlign: "right" }]}>
              User
            </Text>
          </View>

          {isActivitiesLoading ? (
            <View style={{ paddingVertical: 20 }}>
              <ActivityIndicator size="small" color="#1800ad" />
            </View>
          ) : recentActivities.length > 0 ? (
            recentActivities.map((act) => {
              const badge = getActivityBadge(act.type);
              return (
                <View key={act.id} style={styles.tableRow}>
                  {/* Date */}
                  <Text
                    style={[styles.tdText, { flex: 1.1 }]}
                    numberOfLines={1}
                  >
                    {formatDate(act.createdAt)}
                  </Text>

                  {/* Type Badge */}
                  <View style={{ flex: 1.3, alignItems: "flex-start" }}>
                    <View
                      style={[styles.typeBadge, { backgroundColor: badge.bg }]}
                    >
                      <Text
                        style={[styles.typeBadgeText, { color: badge.color }]}
                      >
                        {badge.text}
                      </Text>
                    </View>
                  </View>

                  {/* Qty */}
                  <Text
                    style={[
                      styles.tdText,
                      { flex: 0.8, textAlign: "center", fontWeight: "700" },
                    ]}
                  >
                    {act.quantity > 0 ? act.quantity : "—"}
                  </Text>

                  {/* Real Team Member Name */}
                  <Text
                    style={[
                      styles.tdText,
                      styles.userNameText,
                      { flex: 1.6, textAlign: "right" },
                    ]}
                    numberOfLines={1}
                  >
                    {act.userName || "Staff"}
                  </Text>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyActivityBox}>
              <MaterialCommunityIcons
                name="clipboard-text-clock-outline"
                size={28}
                color="#94A3B8"
              />
              <Text style={styles.emptyActivityText}>
                No recent activity logged for this product.
              </Text>
            </View>
          )}
        </View>

        {/* View More Full History Button */}
        {activities.length > 0 && (
          <TouchableOpacity
            style={styles.viewMoreBtn}
            activeOpacity={0.8}
            onPress={() =>
              navigateWithLoader("/product-activities", {
                id: productId,
                productName,
              })
            }
          >
            <Text style={styles.viewMoreBtnText}>View More Activities</Text>
            <Feather name="chevron-right" size={16} color="#1800ad" />
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  iconBtn: {
    padding: 4,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: "800",
    color: "#1800ad",
    textAlign: "center",
  },
  topBarRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 40,
  },
  loadingBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 6,
    backgroundColor: "#F1F5F9",
    borderRadius: 6,
    marginBottom: 12,
  },
  loadingText: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "500",
  },
  productHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  imageBox: {
    width: 76,
    height: 76,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
    marginRight: 16,
    backgroundColor: "#F8FAFC",
  },
  productImg: {
    width: "100%",
    height: "100%",
  },
  productHeaderText: {
    flex: 1,
  },
  productNameText: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1800ad",
    letterSpacing: -0.3,
  },
  productSubtitle: {
    fontSize: 13,
    color: "#475569",
    fontWeight: "500",
    marginTop: 4,
  },
  stockBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: "flex-start",
    marginTop: 6,
  },
  badgeInStock: { backgroundColor: "#DCFCE7" },
  badgeLowStock: { backgroundColor: "#FEF3C7" },
  badgeOutOfStock: { backgroundColor: "#FEE2E2" },
  stockBadgeText: { fontSize: 12, fontWeight: "700" },
  textInStock: { color: "#15803D" },
  textLowStock: { color: "#D97706" },
  textOutOfStock: { color: "#DC2626" },
  pricingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  priceCol: {
    marginRight: 24,
  },
  priceValue: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1800ad",
  },
  priceLabel: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  priceDivider: {
    width: 1,
    height: 28,
    backgroundColor: "#E2E8F0",
    marginRight: 24,
  },
  actionGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 6,
    marginBottom: 12,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    paddingVertical: 15,
    paddingHorizontal: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#1800ad",
    backgroundColor: "#FFFFFF",
  },
  actionBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1800ad",
  },
  viewInventoryActiveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#1800ad",
    borderRadius: 8,
    paddingVertical: 15,
    marginBottom: 16,
  },
  viewInventoryActiveText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  metricsBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 8,
    marginBottom: 24,
  },
  metricItem: {
    flex: 1,
    alignItems: "center",
  },
  metricValue: {
    fontSize: 17,
    fontWeight: "800",
    color: "#1800ad",
  },
  metricValueSmall: {
    fontSize: 12,
    fontWeight: "800",
    color: "#1800ad",
  },
  metricLabel: {
    fontSize: 10,
    color: "#64748B",
    marginTop: 4,
    textAlign: "center",
  },
  metricDivider: {
    width: 1,
    height: 32,
    backgroundColor: "#E2E8F0",
  },
  sectionHeader: {
    marginBottom: 12,
  },
  activityHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1800ad",
  },
  viewAllLink: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1E40AF",
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
  },
  infoLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1800ad",
    width: 90,
  },
  infoValue: {
    fontSize: 13,
    color: "#1800ad",
    fontWeight: "500",
  },
  supplierWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  rowBorder: {
    height: 1,
    backgroundColor: "#F1F5F9",
  },
  descBlock: {
    paddingVertical: 10,
    marginBottom: 20,
  },
  descValue: {
    fontSize: 12,
    lineHeight: 18,
    color: "#475569",
    marginTop: 6,
  },
  tableCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
  },
  tableHeader: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  thText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#64748B",
  },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  tdText: {
    fontSize: 12,
    color: "#1800ad",
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  userNameText: {
    fontWeight: "700",
    color: "#1800ad",
  },
  emptyActivityBox: {
    alignItems: "center",
    paddingVertical: 24,
    gap: 6,
  },
  emptyActivityText: {
    fontSize: 12,
    color: "#94A3B8",
  },
  viewMoreBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingVertical: 12,
    marginTop: 12,
    gap: 6,
  },
  viewMoreBtnText: {
    color: "#1800ad",
    fontSize: 14,
    fontWeight: "700",
  },
});
