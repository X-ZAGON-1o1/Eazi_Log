import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

type FilterTab = "All" | "Alerts" | "Activity";

interface NotificationItem {
  id: string;
  productId?: string;
  productName?: string;
  sku?: string;
  type: "OUT_OF_STOCK" | "LOW_STOCK" | "SALE" | "REFUND";
  severity: "critical" | "warning" | "info";
  title: string;
  message: string;
  currentStock?: number;
  reorderLevel?: number;
  timestamp: string;
  read: boolean;
}

export default function NotificationsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<FilterTab>("All");

  // Persistent read state storage key scoped strictly to the user account
  const storageKey = `stockwise_read_notifs_${user?.id || "guest"}`;
  const [readMap, setReadMap] = useState<Record<string, boolean>>({});

  // Load saved read states from AsyncStorage on mount
  useEffect(() => {
    AsyncStorage.getItem(storageKey).then((saved) => {
      if (saved) {
        try {
          setReadMap(JSON.parse(saved));
        } catch (e) {
          console.warn("Failed to parse read notifications cache", e);
        }
      }
    });
  }, [storageKey]);

  // Fetch dynamic alerts & notifications
  const {
    data: rawNotifications = [],
    isLoading,
    isRefetching,
    refetch,
  } = useQuery<NotificationItem[]>({
    queryKey: ["notifications"],
    queryFn: async () => {
      const res = await api.get("/api/notifications");
      const raw = res.data?.data || res.data?.notifications || res.data;
      return Array.isArray(raw) ? raw : [];
    },
    refetchInterval: 5000,
  });

  // Helper to get a stable unique identifier for any notification
  const getStableKey = (item: NotificationItem) => {
    if (item.productId) {
      return `prod_${item.productId}_${item.type}`;
    }
    // Fallback signature hash for activity items (title + message)
    return `act_${item.title}_${item.message}`.replace(/\s+/g, "_");
  };

  // Mark an individual item as read permanently
  const handleMarkAsRead = async (item: NotificationItem) => {
    const stableKey = getStableKey(item);
    const updated = { ...readMap, [stableKey]: true, [item.id]: true };
    setReadMap(updated);
    await AsyncStorage.setItem(storageKey, JSON.stringify(updated));

    // Optimistically update React Query cache so background refetches don't overwrite it
    queryClient.setQueryData(["notifications"], (oldData: any) => {
      if (!oldData) return oldData;
      const list = Array.isArray(oldData) ? oldData : (oldData.data || oldData.notifications || []);
      const newList = list.map((n: NotificationItem) => {
        if (n.id === item.id || getStableKey(n) === stableKey) {
          return { ...n, read: true };
        }
        return n;
      });
      if (Array.isArray(oldData)) return newList;
      return { ...oldData, data: newList, notifications: newList };
    });
  };

  // Mark all items as read
  const markAllAsRead = async () => {
    const updated = { ...readMap };
    rawNotifications.forEach((n) => {
      updated[getStableKey(n)] = true;
      updated[n.id] = true;
    });
    setReadMap(updated);
    await AsyncStorage.setItem(storageKey, JSON.stringify(updated));

    // Update query cache for all items
    queryClient.setQueryData(["notifications"], (oldData: any) => {
      if (!oldData) return oldData;
      const list = Array.isArray(oldData) ? oldData : (oldData.data || oldData.notifications || []);
      const newList = list.map((n: NotificationItem) => ({ ...n, read: true }));
      if (Array.isArray(oldData)) return newList;
      return { ...oldData, data: newList, notifications: newList };
    });
  };

  // Filter list by selected tab and apply persistent read states
  const filteredNotifications = useMemo(() => {
    return rawNotifications
      .map((item) => {
        const stableKey = getStableKey(item);
        const isLocallyRead = Boolean(readMap[stableKey] || readMap[item.id]);

        return {
          ...item,
          stableKey,
          read: item.read || isLocallyRead,
        };
      })
      .filter((item) => {
        if (activeTab === "Alerts") {
          return item.type === "OUT_OF_STOCK" || item.type === "LOW_STOCK";
        }
        if (activeTab === "Activity") {
          return item.type === "SALE" || item.type === "REFUND";
        }
        return true;
      });
  }, [rawNotifications, activeTab, readMap]);

  const renderIcon = (
    type: NotificationItem["type"],
    severity: NotificationItem["severity"],
  ) => {
    if (type === "OUT_OF_STOCK") {
      return (
        <View style={[styles.iconWrap, { backgroundColor: "#FEE2E2" }]}>
          <MaterialCommunityIcons
            name="alert-octagon"
            size={20}
            color="#DC2626"
          />
        </View>
      );
    }
    if (type === "LOW_STOCK") {
      return (
        <View style={[styles.iconWrap, { backgroundColor: "#FEF3C7" }]}>
          <Feather name="alert-triangle" size={18} color="#D97706" />
        </View>
      );
    }
    if (type === "REFUND") {
      return (
        <View style={[styles.iconWrap, { backgroundColor: "#EDE9FE" }]}>
          <MaterialCommunityIcons
            name="keyboard-return"
            size={19}
            color="#7C3AED"
          />
        </View>
      );
    }
    return (
      <View style={[styles.iconWrap, { backgroundColor: "#DCFCE7" }]}>
        <Ionicons name="cart-outline" size={19} color="#16A34A" />
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      {/* Top Header */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#1800ad" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={markAllAsRead}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="check-all" size={22} color="#1800ad" />
        </TouchableOpacity>
      </View>

      {/* Filter Tabs */}
      <View style={styles.tabBar}>
        {(["All", "Alerts", "Activity"] as FilterTab[]).map((tab) => {
          const isActive = activeTab === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={[styles.tabItem, isActive && styles.tabItemActive]}
              onPress={() => setActiveTab(tab)}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                {tab}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Notifications List */}
      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#1800ad" />
        </View>
      ) : (
        <FlatList
          data={filteredNotifications}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor="#1800ad"
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons
                name="bell-check-outline"
                size={48}
                color="#94A3B8"
              />
              <Text style={styles.emptyTitle}>All Caught Up</Text>
              <Text style={styles.emptySubtitle}>
                No low stock warnings or critical inventory notices right now.
              </Text>
            </View>
          }
          renderItem={({
            item,
          }: {
            item: NotificationItem & { stableKey: string };
          }) => {
            const isRead = item.read;
            const isStockAlert =
              item.type === "LOW_STOCK" || item.type === "OUT_OF_STOCK";

            return (
              <TouchableOpacity
                style={[styles.notificationCard, !isRead && styles.unreadCard]}
                activeOpacity={0.85}
                onPress={async () => {
                  await handleMarkAsRead(item);

                  if (item.productId) {
                    router.push({
                      pathname: "/product-details" as any,
                      params: { id: item.productId, name: item.productName },
                    });
                  }
                }}
              >
                <View style={styles.cardHeaderRow}>
                  {renderIcon(item.type, item.severity)}
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.cardTitle,
                        !isRead && { fontWeight: "800" },
                      ]}
                    >
                      {item.title}
                    </Text>
                    <Text style={styles.timestampText}>
                      {new Date(item.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </Text>
                  </View>
                  {!isRead && <View style={styles.unreadDot} />}
                </View>

                <Text style={styles.cardMessage}>{item.message}</Text>

                {/* Quick Action for Stock Alerts */}
                {isStockAlert && item.productId && (
                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={styles.restockBtn}
                      activeOpacity={0.8}
                      onPress={async () => {
                        await handleMarkAsRead(item);
                        router.push({
                          pathname: "/stock-adjust" as any,
                          params: {
                            productId: item.productId,
                            name: item.productName,
                            currentStock: String(item.currentStock ?? 0),
                            sku: item.sku,
                          },
                        });
                      }}
                    >
                      <Feather
                        name="plus-circle"
                        size={13}
                        color="#1800ad"
                        style={{ marginRight: 4 }}
                      />
                      <Text style={styles.restockBtnText}>Restock Now</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </TouchableOpacity>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  iconBtn: { padding: 4 },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: "800", color: "#1800ad", textAlign: "center" },
  tabBar: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  tabItem: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#F1F5F9",
  },
  tabItemActive: { backgroundColor: "#1800ad" },
  tabText: { fontSize: 13, fontWeight: "600", color: "#64748B" },
  tabTextActive: { color: "#FFFFFF", fontWeight: "700" },
  listContent: { padding: 16, paddingBottom: 40 },
  notificationCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 14,
    marginBottom: 12,
  },
  unreadCard: {
    borderColor: "#BFDBFE",
    backgroundColor: "#F8FAFC",
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 8,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  cardTitle: { fontSize: 14, fontWeight: "700", color: "#1800ad" },
  timestampText: { fontSize: 11, color: "#94A3B8", marginTop: 2 },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#2563EB",
  },
  cardMessage: { fontSize: 13, color: "#475569", lineHeight: 18 },
  actionRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  restockBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#DBEAFE",
  },
  restockBtnText: { fontSize: 12, fontWeight: "700", color: "#1800ad" },
  centerContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  emptyContainer: {
    alignItems: "center",
    paddingTop: 80,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1800ad",
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
    marginTop: 4,
  },
});