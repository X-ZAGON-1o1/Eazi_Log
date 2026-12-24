import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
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
import { api } from "../../services/api";
import { useLoadingStore } from "../../store/useLoadingStore";

type AlertFilter = "All" | "Low Stock" | "Out of Stock" | "Expiring Soon";

interface ProductRecord {
  _id: string;
  id?: string;
  name: string;
  sku?: string;
  quantity?: number;
  reorderLevel?: number;
  expiryDate?: string;
  imageUrl?: string;
  images?: string[];
  form?: string;
  price?: number;
}

interface AlertItem {
  id: string;
  name: string;
  sku: string;
  type: "Low Stock" | "Out of Stock" | "Expiring Soon";
  detail: string;
  timestamp: string;
  imageUrl: string;
  currentStock: number;
}

export default function AlertsScreen() {
  const router = useRouter();
  const [activeFilter, setActiveFilter] = useState<AlertFilter>("All");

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

  // Fetch live products to compute alerts
  const {
    data: products = [],
    isLoading,
    isRefetching,
    refetch,
  } = useQuery<ProductRecord[]>({
    queryKey: ["products"],
    queryFn: async () => {
      const res = await api.get("/api/products");
      const raw = res.data?.data || res.data?.products || res.data;
      return Array.isArray(raw) ? raw : [];
    },
    staleTime: 1000 * 20,
  });

  // Calculate live alert items from real inventory records
  const { alertItems, lowStockCount, outOfStockCount, expiringSoonCount } =
    useMemo(() => {
      const items: AlertItem[] = [];
      let lowCount = 0;
      let outCount = 0;
      let expCount = 0;

      const now = new Date();
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(now.getDate() + 30);

      products.forEach((prod) => {
        const pid = prod._id || prod.id || "";
        const stock = Number(prod.quantity ?? 0);
        const threshold = Number(prod.reorderLevel ?? 5);
        const img =
          prod.imageUrl ||
          (prod.images && prod.images.length > 0 ? prod.images[0] : null) ||
          "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=150";

        // 1. Out of Stock
        if (stock === 0) {
          outCount += 1;
          items.push({
            id: pid,
            name: prod.name || "Unnamed Product",
            sku: prod.sku || "N/A",
            type: "Out of Stock",
            detail: "0 left in stock",
            timestamp: "Urgent",
            imageUrl: img,
            currentStock: 0,
          });
        }
        // 2. Low Stock
        else if (stock <= threshold) {
          lowCount += 1;
          items.push({
            id: pid,
            name: prod.name || "Unnamed Product",
            sku: prod.sku || "N/A",
            type: "Low Stock",
            detail: `${stock} left (reorder at: ${threshold})`,
            timestamp: "Action Needed",
            imageUrl: img,
            currentStock: stock,
          });
        }

        // 3. Expiring Soon (Within 30 Days)
        if (prod.expiryDate) {
          const expDate = new Date(prod.expiryDate);
          if (
            !isNaN(expDate.getTime()) &&
            expDate <= thirtyDaysFromNow &&
            expDate >= now
          ) {
            expCount += 1;
            const diffDays = Math.ceil(
              (expDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
            );
            items.push({
              id: pid,
              name: prod.name || "Unnamed Product",
              sku: prod.sku || "N/A",
              type: "Expiring Soon",
              detail: `Expires in ${diffDays} day${diffDays === 1 ? "" : "s"}`,
              timestamp: expDate.toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
              }),
              imageUrl: img,
              currentStock: stock,
            });
          }
        }
      });

      return {
        alertItems: items,
        lowStockCount: lowCount,
        outOfStockCount: outCount,
        expiringSoonCount: expCount,
      };
    }, [products]);

  const filterTabs = [
    { label: `All (${alertItems.length})`, value: "All" as AlertFilter },
    {
      label: `Low Stock (${lowStockCount})`,
      value: "Low Stock" as AlertFilter,
    },
    {
      label: `Out of Stock (${outOfStockCount})`,
      value: "Out of Stock" as AlertFilter,
    },
    {
      label: `Expiring Soon (${expiringSoonCount})`,
      value: "Expiring Soon" as AlertFilter,
    },
  ];

  const filteredItems = useMemo(() => {
    if (activeFilter === "All") return alertItems;
    return alertItems.filter((item) => item.type === activeFilter);
  }, [activeFilter, alertItems]);

  const renderBadge = (type: AlertItem["type"]) => {
    switch (type) {
      case "Low Stock":
        return (
          <View style={[styles.badge, styles.badgeLow]}>
            <Text style={styles.badgeTextLow}>Low Stock</Text>
          </View>
        );
      case "Out of Stock":
        return (
          <View style={[styles.badge, styles.badgeOut]}>
            <Text style={styles.badgeTextOut}>Out of Stock</Text>
          </View>
        );
      case "Expiring Soon":
        return (
          <View style={[styles.badge, styles.badgeExpiring]}>
            <Text style={styles.badgeTextExpiring}>Expiring Soon</Text>
          </View>
        );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      {/* Top Header */}
      <View style={styles.topBar}>
        <View style={styles.titleContainer}>
          <Text style={styles.screenTitle}>Alerts</Text>
          <Text style={styles.screenSubtitle}>
            Stay on top of critical stock levels and expiring products.
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            colors={["#1800ad"]}
            tintColor="#1800ad"
          />
        }
      >
        {/* 2x2 Metric Cards Grid */}
        <View style={styles.metricsGrid}>
          {/* Low Stock */}
          <TouchableOpacity
            style={[
              styles.metricCard,
              activeFilter === "Low Stock" && styles.metricCardSelected,
            ]}
            onPress={() => setActiveFilter("Low Stock")}
            activeOpacity={0.8}
          >
            <View style={styles.metricTop}>
              <View
                style={[styles.metricIconWrap, { backgroundColor: "#FEF3C7" }]}
              >
                <MaterialCommunityIcons
                  name="alert"
                  size={14}
                  color="#D97706"
                />
              </View>
              <Text style={styles.metricHeaderTitle}>Low Stock</Text>
            </View>
            <Text style={styles.metricValue}>{lowStockCount}</Text>
            <Text style={styles.metricSub}>items need restocking</Text>
          </TouchableOpacity>

          {/* Out of Stock */}
          <TouchableOpacity
            style={[
              styles.metricCard,
              activeFilter === "Out of Stock" && styles.metricCardSelected,
            ]}
            onPress={() => setActiveFilter("Out of Stock")}
            activeOpacity={0.8}
          >
            <View style={styles.metricTop}>
              <View
                style={[styles.metricIconWrap, { backgroundColor: "#FEE2E2" }]}
              >
                <MaterialCommunityIcons
                  name="minus-circle"
                  size={14}
                  color="#DC2626"
                />
              </View>
              <Text style={styles.metricHeaderTitle}>Out of Stock</Text>
            </View>
            <Text
              style={[
                styles.metricValue,
                outOfStockCount > 0 && { color: "#DC2626" },
              ]}
            >
              {outOfStockCount}
            </Text>
            <Text style={styles.metricSub}>items are exhausted</Text>
          </TouchableOpacity>

          {/* Expiring Soon */}
          <TouchableOpacity
            style={[
              styles.metricCard,
              activeFilter === "Expiring Soon" && styles.metricCardSelected,
            ]}
            onPress={() => setActiveFilter("Expiring Soon")}
            activeOpacity={0.8}
          >
            <View style={styles.metricTop}>
              <View
                style={[styles.metricIconWrap, { backgroundColor: "#FFEDD5" }]}
              >
                <MaterialCommunityIcons
                  name="clock-outline"
                  size={14}
                  color="#EA580C"
                />
              </View>
              <Text style={styles.metricHeaderTitle}>Expiring Soon</Text>
            </View>
            <Text style={styles.metricValue}>{expiringSoonCount}</Text>
            <Text style={styles.metricSub}>within 30 days</Text>
          </TouchableOpacity>

          {/* All Tracked */}
          <TouchableOpacity
            style={[
              styles.metricCard,
              activeFilter === "All" && styles.metricCardSelected,
            ]}
            onPress={() => setActiveFilter("All")}
            activeOpacity={0.8}
          >
            <View style={styles.metricTop}>
              <View
                style={[styles.metricIconWrap, { backgroundColor: "#DCFCE7" }]}
              >
                <MaterialCommunityIcons
                  name="check-circle-outline"
                  size={14}
                  color="#15803D"
                />
              </View>
              <Text style={styles.metricHeaderTitle}>Total Items</Text>
            </View>
            <Text style={styles.metricValue}>{products.length}</Text>
            <Text style={styles.metricSub}>tracked in catalog</Text>
          </TouchableOpacity>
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
                  <Text
                    style={[styles.chipText, isActive && styles.chipTextActive]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        </View>

        {/* Alert Items List */}
        <View style={styles.listContainer}>
          {isLoading ? (
            <ActivityIndicator
              size="small"
              color="#1800ad"
              style={{ marginVertical: 20 }}
            />
          ) : filteredItems.length > 0 ? (
            filteredItems.map((item, index) => (
              <TouchableOpacity
                key={`${item.id}-${item.type}-${index}`}
                style={styles.alertCard}
                activeOpacity={0.7}
                onPress={() =>
                  navigateWithLoader("/stock-adjust", {
                    productId: item.id,
                    id: item.id,
                    name: item.name,
                    sku: item.sku,
                    currentStock: String(item.currentStock),
                    imageUrl: item.imageUrl,
                  })
                }
              >
                <View style={styles.thumbWrap}>
                  <Image source={{ uri: item.imageUrl }} style={styles.thumb} />
                </View>

                <View style={styles.cardInfo}>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.cardSku}>SKU: {item.sku}</Text>

                  <View style={styles.badgeRow}>{renderBadge(item.type)}</View>

                  <View style={styles.metaRowWrap}>
                    <Text style={styles.metaDetailText}>{item.detail}</Text>
                    <Text style={styles.metaDivider}>•</Text>
                    <Text style={styles.metaTimestamp}>{item.timestamp}</Text>
                  </View>
                </View>

                <MaterialCommunityIcons
                  name="chevron-right"
                  size={22}
                  color="#1800ad"
                />
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons
                name="check-all"
                size={40}
                color="#16A34A"
              />
              <Text style={styles.emptyTitle}>All Healthy!</Text>
              <Text style={styles.emptyText}>
                No items matching "{activeFilter}" right now.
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
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
  },
  titleContainer: {
    flex: 1,
    paddingRight: 12,
  },
  screenTitle: {
    fontSize: 25,
    fontWeight: "800",
    color: "#1800ad",
    letterSpacing: -0.5,
  },
  screenSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    color: "#475569",
    marginTop: 4,
  },
  topBarRight: {
    flexDirection: "row",
    alignItems: "center",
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
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 20,
  },
  metricCard: {
    width: "48%",
    backgroundColor: "#F1F5F9",
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: "#DBEAFE",
    padding: 14,
  },
  metricCardSelected: {
    borderColor: "#1800ad",
    backgroundColor: "#F1F5F9",
  },
  metricTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  metricIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  metricHeaderTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1800ad",
    flex: 1,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: "800",
    color: "#1800ad",
    marginBottom: 4,
  },
  metricSub: {
    fontSize: 11,
    color: "#64748B",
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
    backgroundColor: "#E2E8F0",
  },
  chipActive: {
    backgroundColor: "#1800ad",
  },
  chipText: {
    fontSize: 13,
    color: "#1800ad",
    fontWeight: "600",
  },
  chipTextActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  listContainer: {
    gap: 12,
  },
  alertCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: "#DBEAFE",
    padding: 14,
  },
  thumbWrap: {
    width: 58,
    height: 58,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
    marginRight: 14,
    backgroundColor: "#F8FAFC",
  },
  thumb: {
    width: "100%",
    height: "100%",
  },
  cardInfo: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1800ad",
  },
  cardSku: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: "row",
    marginTop: 6,
    marginBottom: 6,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeLow: {
    backgroundColor: "#FEF3C7",
  },
  badgeTextLow: {
    fontSize: 11,
    fontWeight: "700",
    color: "#D97706",
  },
  badgeOut: {
    backgroundColor: "#FEE2E2",
  },
  badgeTextOut: {
    fontSize: 11,
    fontWeight: "700",
    color: "#DC2626",
  },
  badgeExpiring: {
    backgroundColor: "#FFEDD5",
  },
  badgeTextExpiring: {
    fontSize: 11,
    fontWeight: "700",
    color: "#EA580C",
  },
  metaRowWrap: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 4,
  },
  metaDetailText: {
    fontSize: 12,
    color: "#1800ad",
    fontWeight: "600",
  },
  metaDivider: {
    fontSize: 12,
    color: "#94A3B8",
  },
  metaTimestamp: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "500",
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1800ad",
  },
  emptyText: {
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
  },
});
