import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { BackHandler } from "react-native";

import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useMemo } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { LineChart } from "react-native-gifted-charts";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../../context/AuthContext";
import { Product } from "../../hooks/useInventory";
import { api } from "../../services/api";

const { width } = Dimensions.get("window");

interface DashboardMetrics {
  totalRevenue: number;
  totalSales: number;
  lowStockCount: number;
  trendData: Array<{
    value: number;
    label: string;
    rawRevenue: number;
  }>;
}

// Helper to determine time-based greeting
const getTimeBasedGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

export default function HomeScreen() {
  const router = useRouter();
  const { user, token: authToken } = useAuth();

  // Prevent back button from logging out or navigating back; exit the app instead
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        // Option 1: Directly exit the app without prompting
        BackHandler.exitApp();
        return true;

        /* 
          // Option 2: If you prefer to ask the user before closing the app, uncomment this:
          Alert.alert("Hold on", "Are you sure you want to exit?", [
            { text: "Cancel", onPress: () => null, style: "cancel" },
            { text: "YES", onPress: () => BackHandler.exitApp() }
          ]);
          return true;
        */
      };

      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        onBackPress,
      );
      return () => subscription.remove();
    }, []),
  );

  // 1. Fetch live business info for the logged-in user
  const { data: businessData } = useQuery({
    queryKey: ["business-settings", user?.id],
    queryFn: async () => {
      try {
        const res = await api.get("/api/business/settings", {
          headers: {
            Authorization: authToken ? `Bearer ${authToken}` : undefined,
            "x-user-id": user?.id,
          },
        });
        return res.data?.data || res.data?.business || res.data;
      } catch {
        const res = await api.get("/api/business", {
          headers: {
            Authorization: authToken ? `Bearer ${authToken}` : undefined,
            "x-user-id": user?.id,
          },
        });
        return res.data?.data || res.data?.business || res.data;
      }
    },
    enabled: Boolean(user?.id),
    staleTime: 1000 * 30,
  });

  const avatarUri =
    (user as any)?.profilePicture ||
    (user as any)?.avatar ||
    (user as any)?.imageUrl ||
    null;

  const firstName =
    (user as any)?.firstName ||
    (user?.name ? user.name.trim().split(" ")[0] : "") ||
    "there";

  const greeting = `${getTimeBasedGreeting()}, ${firstName}`;

  const businessName =
    businessData?.name ||
    businessData?.businessName ||
    (user as any)?.businessName ||
    (user as any)?.storeName ||
    "Storewise Pharmacy";

  // 2. Fetch live products for inventory counts and alert notifications
  const {
    data: products = [],
    isLoading: isLoadingProducts,
    refetch: refetchProducts,
    isRefetching: isRefetchingProducts,
  } = useQuery<Product[]>({
    queryKey: ["products", user?.id],
    queryFn: async () => {
      try {
        const res = await api.get("/api/products", {
          headers: {
            Authorization: authToken ? `Bearer ${authToken}` : undefined,
            "x-user-id": user?.id,
          },
        });
        const raw = res.data?.data || res.data?.products || res.data;
        return Array.isArray(raw) ? raw : [];
      } catch {
        return [];
      }
    },
    enabled: Boolean(user?.id),
    staleTime: 1000 * 20,
  });

  // 3. Fetch dashboard trend & sales summary metrics
  const {
    data: metrics,
    isLoading: isLoadingMetrics,
    refetch: refetchMetrics,
    isRefetching: isRefetchingMetrics,
  } = useQuery<DashboardMetrics>({
    queryKey: ["dashboard-metrics", user?.id],
    queryFn: async () => {
      try {
        const res = await api.get("/api/dashboard/metrics", {
          headers: {
            Authorization: authToken ? `Bearer ${authToken}` : undefined,
            "x-user-id": user?.id,
          },
        });
        const raw = res.data?.data || res.data?.metrics || res.data;
        return {
          totalRevenue: Number(
            raw?.totalRevenue ?? raw?.revenue ?? raw?.totalSalesAmount ?? 0,
          ),
          totalSales: Number(
            raw?.salesCount ?? raw?.totalSales ?? raw?.transactionsCount ?? 0,
          ),
          lowStockCount: Number(raw?.lowStockCount ?? 0),
          trendData: Array.isArray(raw?.trendData) ? raw.trendData : [],
        };
      } catch {
        return {
          totalRevenue: 0,
          totalSales: 0,
          lowStockCount: 0,
          trendData: [
            { value: 0, label: "Mon", rawRevenue: 0 },
            { value: 0, label: "Tue", rawRevenue: 0 },
            { value: 0, label: "Wed", rawRevenue: 0 },
            { value: 0, label: "Thu", rawRevenue: 0 },
            { value: 0, label: "Fri", rawRevenue: 0 },
            { value: 0, label: "Sat", rawRevenue: 0 },
            { value: 0, label: "Sun", rawRevenue: 0 },
          ],
        };
      }
    },
    enabled: Boolean(user?.id),
    staleTime: 1000 * 10,
  });

  const isRefreshing = isRefetchingProducts || isRefetchingMetrics;

  const handleRefreshAll = () => {
    refetchProducts();
    refetchMetrics();
  };

  // Compute live stock summary metrics
  const { totalInventoryValue, outOfStockCount, lowStockItems } =
    useMemo(() => {
      let value = 0;
      let outCount = 0;
      const lowList: Product[] = [];

      products.forEach((p: any) => {
        const qty = Number(p.quantity ?? 0);
        const price = Number(p.price ?? 0);
        const threshold = Number(p.reorderLevel ?? 5);

        value += qty * price;

        if (qty <= 0) {
          outCount += 1;
          lowList.push(p);
        } else if (qty <= threshold) {
          lowList.push(p);
        }
      });

      return {
        totalInventoryValue: value,
        outOfStockCount: outCount,
        lowStockItems: lowList.slice(0, 3),
      };
    }, [products]);

  // Chart data configuration: handles both small numbers (₦100) and thousands
  const chartPoints = useMemo(() => {
    const rawTrend = metrics?.trendData;
    if (Array.isArray(rawTrend) && rawTrend.length > 0) {
      return rawTrend.map((d: any) => {
        const val = Number(d.rawRevenue ?? d.value ?? 0);
        let dataPointText = "";
        if (val >= 1000) {
          dataPointText = `₦${(val / 1000).toFixed(1)}k`;
        } else if (val > 0) {
          dataPointText = `₦${val}`;
        }

        return {
          value: val,
          label: d.label,
          dataPointText,
        };
      });
    }

    return [
      { value: 0, label: "Mon", dataPointText: "" },
      { value: 0, label: "Tue", dataPointText: "" },
      { value: 0, label: "Wed", dataPointText: "" },
      { value: 0, label: "Thu", dataPointText: "" },
      { value: 0, label: "Fri", dataPointText: "" },
      { value: 0, label: "Sat", dataPointText: "" },
      { value: 0, label: "Sun", dataPointText: "" },
    ];
  }, [metrics]);

  // Calculate dynamic max value for the Y-axis so ₦100 rises cleanly above the floor
  const maxRevenueValue = useMemo(() => {
    const values = chartPoints.map((p) => p.value);
    const highest = Math.max(...values, 0);
    if (highest === 0) return 1000;
    if (highest <= 1000) return 1200;
    return Math.ceil(highest * 1.25);
  }, [chartPoints]);

  const isLoading = isLoadingProducts && isLoadingMetrics;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      {/* Top Header / Greeting Bar */}
      <View style={styles.topBar}>
        <View style={styles.greetingCol}>
          <Text style={styles.greetingTitle}>{greeting}</Text>
          <Text style={styles.storeNameSubtitle}>{businessName}</Text>
        </View>

        <View style={styles.topBarActions}>
          <TouchableOpacity
            style={styles.headerIconBtn}
            activeOpacity={0.7}
            onPress={() => router.push("/notifications" as any)}
          >
            <MaterialCommunityIcons
              name="bell-outline"
              size={24}
              color="#1800ad"
            />
            {lowStockItems.length > 0 && <View style={styles.notifBadge} />}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.headerProfileBtn}
            activeOpacity={0.7}
            onPress={() => router.push("../profile" as any)}
          >
            {avatarUri ? (
              <Image
                source={{ uri: avatarUri }}
                style={styles.headerAvatarImage}
              />
            ) : (
              <View style={styles.headerAvatarFallback}>
                <Text style={styles.headerAvatarInitials}>
                  {firstName.slice(0, 1).toUpperCase()}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefreshAll}
            colors={["#1800ad"]}
            tintColor="#1800ad"
          />
        }
      >
        {/* Quick Action Shortcuts */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: "#1800ad" }]}
            activeOpacity={0.85}
            onPress={() => router.push("/add-product" as any)}
          >
            <Ionicons name="add-circle-outline" size={15} color="#FFFFFF" />
            <Text style={styles.actionCardTextLight}>Add</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCard2, { backgroundColor: "#F1F5F9" }]}
            activeOpacity={0.85}
            onPress={() => router.push("/sales-entry" as any)}
          >
            <MaterialCommunityIcons name="cart" size={15} color="#1800ad" />
            <Text style={styles.actionCardTextDark}>Record Sales</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCard2, { backgroundColor: "#F1F5F9" }]}
            activeOpacity={0.85}
            onPress={() => router.push("/refund-entry" as any)}
          >
            <MaterialCommunityIcons
              name="keyboard-return"
              size={15}
              color="#1800ad"
            />
            <Text style={styles.actionCardTextDark}>Refund</Text>
          </TouchableOpacity>
        </View>

        {/* 2x2 Primary KPI Metric Cards */}
        <View style={styles.kpiGrid}>
          {/* Total Revenue */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiCardTop}>
              <View
                style={[styles.kpiIconWrap, { backgroundColor: "#EFF6FF" }]}
              >
                <Feather name="dollar-sign" size={15} color="#1E40AF" />
              </View>
              <Text style={styles.kpiCardLabel}>Today's Sales</Text>
            </View>
            <Text style={styles.kpiCardValue} numberOfLines={1}>
              ₦{(metrics?.totalRevenue ?? 0).toLocaleString()}
            </Text>
            <Text style={styles.kpiCardSub}>
              {metrics?.totalSales ?? 0} transactions completed
            </Text>
          </View>

          {/* Catalog Valuation */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiCardTop}>
              <View
                style={[styles.kpiIconWrap, { backgroundColor: "#DCFCE7" }]}
              >
                <MaterialCommunityIcons
                  name="cube-outline"
                  size={16}
                  color="#15803D"
                />
              </View>
              <Text style={styles.kpiCardLabel}>Stock Value</Text>
            </View>
            <Text style={styles.kpiCardValue} numberOfLines={1}>
              ₦{totalInventoryValue.toLocaleString()}
            </Text>
            <Text style={styles.kpiCardSub}>
              {products.length} products in catalog
            </Text>
          </View>

          {/* Low Stock Alerts */}
          <TouchableOpacity
            style={styles.kpiCard}
            activeOpacity={0.8}
            onPress={() => router.push("/(tabs)/alerts" as any)}
          >
            <View style={styles.kpiCardTop}>
              <View
                style={[styles.kpiIconWrap, { backgroundColor: "#FEF3C7" }]}
              >
                <Feather name="alert-triangle" size={14} color="#D97706" />
              </View>
              <Text style={styles.kpiCardLabel}>Low Stock</Text>
            </View>
            <Text style={[styles.kpiCardValue, { color: "#D97706" }]}>
              {lowStockItems.length}
            </Text>
            <Text style={styles.kpiCardSub}>Needs replenishment</Text>
          </TouchableOpacity>

          {/* Out of Stock */}
          <TouchableOpacity
            style={styles.kpiCard}
            activeOpacity={0.8}
            onPress={() => router.push("/(tabs)/alerts" as any)}
          >
            <View style={styles.kpiCardTop}>
              <View
                style={[styles.kpiIconWrap, { backgroundColor: "#FEE2E2" }]}
              >
                <MaterialCommunityIcons
                  name="alert-octagon"
                  size={15}
                  color="#DC2626"
                />
              </View>
              <Text style={styles.kpiCardLabel}>Out of Stock</Text>
            </View>
            <Text
              style={[
                styles.kpiCardValue,
                outOfStockCount > 0 && { color: "#DC2626" },
              ]}
            >
              {outOfStockCount}
            </Text>
            <Text style={styles.kpiCardSub}>Unavailable for sale</Text>
          </TouchableOpacity>
        </View>

        {/* Weekly Revenue Trend Chart */}
        <View style={styles.chartSectionCard}>
          <View style={styles.chartHeader}>
            <View>
              <Text style={styles.sectionTitle}>Weekly Revenue Trend</Text>
              <Text style={styles.sectionSubtitle}>
                Last 7 days performance
              </Text>
            </View>
            <TouchableOpacity
              style={styles.reportBtn}
              activeOpacity={0.7}
              onPress={() => router.push("/reports" as any)}
            >
              <Text style={styles.reportBtnText}>Full Report</Text>
              <Feather name="arrow-up-right" size={13} color="#1800ad" />
            </TouchableOpacity>
          </View>

          {isLoading ? (
            <View style={styles.chartLoadingContainer}>
              <ActivityIndicator color="#1800ad" />
            </View>
          ) : (
            <View style={styles.chartWrapper}>
              <LineChart
                data={chartPoints}
                height={160}
                width={width - 80}
                color="#1800ad"
                thickness={2.5}
                startFillColor="rgba(15, 38, 76, 0.25)"
                endFillColor="rgba(15, 38, 76, 0.01)"
                startOpacity={0.9}
                endOpacity={0.1}
                areaChart
                curved
                hideDataPoints={false}
                dataPointsColor="#1800ad"
                dataPointsRadius={4}
                maxValue={maxRevenueValue}
                noOfSections={3}
                yAxisColor="#CBD5E1"
                xAxisColor="#CBD5E1"
                formatYLabel={(yVal) => {
                  const num = Number(yVal);
                  if (num >= 1000) return `₦${(num / 1000).toFixed(0)}k`;
                  if (num > 0) return `₦${num}`;
                  return "₦0";
                }}
                yAxisTextStyle={{ color: "#94A3B8", fontSize: 10 }}
                xAxisLabelTextStyle={{
                  color: "#64748B",
                  fontSize: 10,
                  fontWeight: "600",
                }}
              />
            </View>
          )}
        </View>

        {/* Critical Low Stock Quick-List */}
        <View style={styles.lowStockSection}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Stock Attention Required</Text>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => router.push("/(tabs)/alerts" as any)}
            >
              <Text style={styles.seeAllText}>View All</Text>
            </TouchableOpacity>
          </View>

          {lowStockItems.length > 0 ? (
            lowStockItems.map((prod: any, idx: number) => {
              const stock = Number(prod.quantity ?? 0);
              const isOut = stock <= 0;

              return (
                <TouchableOpacity
                  key={prod._id || prod.id || idx}
                  style={styles.lowStockCard}
                  activeOpacity={0.7}
                  onPress={() =>
                    router.push({
                      pathname: "/stock-adjust" as any,
                      params: {
                        productId: prod._id || prod.id,
                        name: prod.name,
                        sku: prod.sku,
                        currentStock: String(stock),
                      },
                    })
                  }
                >
                  <View style={styles.lowStockLeft}>
                    <View
                      style={[
                        styles.indicatorDot,
                        { backgroundColor: isOut ? "#DC2626" : "#D97706" },
                      ]}
                    />
                    <View>
                      <Text style={styles.prodNameText} numberOfLines={1}>
                        {prod.name}
                      </Text>
                      <Text style={styles.prodSkuText}>
                        SKU: {prod.sku || "N/A"}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.lowStockRight}>
                    <Text
                      style={[
                        styles.stockUnitsText,
                        { color: isOut ? "#DC2626" : "#D97706" },
                      ]}
                    >
                      {stock} left
                    </Text>
                    <View style={styles.restockShortcutBtn}>
                      <Text style={styles.restockShortcutText}>Restock</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          ) : (
            <View style={styles.emptyHealthyBox}>
              <MaterialCommunityIcons
                name="check-circle-outline"
                size={28}
                color="#16A34A"
              />
              <Text style={styles.emptyHealthyText}>
                All stock levels look healthy!
              </Text>
            </View>
          )}
        </View>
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
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  greetingCol: {
    flex: 1,
  },
  greetingTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1800ad",
    letterSpacing: -0.4,
  },
  storeNameSubtitle: {
    fontSize: 15,
    color: "#64748B",
    marginTop: 2,
    fontWeight: "500",
  },
  topBarActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerIconBtn: {
    position: "relative",
    padding: 4,
  },
  notifBadge: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#DC2626",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 20,
  },
  actionCard: {
    
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 10,
    gap: 6,
  },
  actionCard2: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 10,
    gap: 6,
  },
  actionCardTextLight: {
    fontSize: 12,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  actionCardTextDark: {
    fontSize: 12,
    fontWeight: "900",
    color: "#1800ad",
  },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 20,
  },
  kpiCard: {
    width: "48%",
    backgroundColor: "#F1F5F9",
    borderWidth: 1.2,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    padding: 14,
  },
  kpiCardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  kpiIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  kpiCardLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#64748B",
  },
  kpiCardValue: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1800ad",
    marginBottom: 2,
  },
  kpiCardSub: {
    fontSize: 11,
    color: "#94A3B8",
  },
  chartSectionCard: {
    backgroundColor: "#F1F5F9",
    borderWidth: 1.2,
    borderColor: "#E2E8F0",
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
  },
  chartHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1800ad",
  },
  sectionSubtitle: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  reportBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  reportBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1800ad",
  },
  chartLoadingContainer: {
    height: 160,
    justifyContent: "center",
    alignItems: "center",
  },
  chartWrapper: {
    alignItems: "center",
    marginLeft: -16,
  },
  lowStockSection: {
    gap: 10,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1800ad",
  },
  lowStockCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#F1F5F9",
    borderWidth: 1.2,
    borderColor: "#E2E8F0",
    borderRadius: 10,
    padding: 12,
  },
  lowStockLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  indicatorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  prodNameText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1800ad",
    maxWidth: width * 0.45,
  },
  prodSkuText: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 1,
  },
  lowStockRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  stockUnitsText: {
    fontSize: 13,
    fontWeight: "700",
  },
  restockShortcutBtn: {
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#DBEAFE",
  },
  restockShortcutText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1800ad",
  },
  emptyHealthyBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#DCFCE7",
    borderRadius: 10,
    paddingVertical: 14,
  },
  emptyHealthyText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#15803D",
  },
  headerProfileBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },
  headerAvatarImage: {
    width: "100%",
    height: "100%",
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: "#1800ad",
  },
  headerAvatarFallback: {
    width: "100%",
    height: "100%",
    borderRadius: 18,
    backgroundColor: "#1800ad",
    justifyContent: "center",
    alignItems: "center",
  },
  headerAvatarInitials: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
});
