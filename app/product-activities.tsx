import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    RefreshControl,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

type FilterType = "all" | "sale" | "restocked" | "refund" | "edited";

export default function ProductActivitiesScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { user, token: authToken } = useAuth();

  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const {
    data: activities = [],
    isLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ["product-activities", id],
    queryFn: async () => {
      const res = await api.get(`/api/products/${id}/activities`, {
        headers: {
          Authorization: authToken ? `Bearer ${authToken}` : undefined,
          "x-user-id": user?.id,
        },
      });
      return res.data?.data || res.data?.activities || [];
    },
    enabled: Boolean(id),
  });

  const filteredList = useMemo(() => {
    return activities.filter((item: any) => {
      const matchesFilter =
        activeFilter === "all" || item.type?.toLowerCase() === activeFilter;
      const matchesSearch =
        searchQuery.trim() === "" ||
        item.userName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.notes?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [activities, activeFilter, searchQuery]);

  const getActivityBadge = (type: string) => {
    switch (type.toLowerCase()) {
      case "added":
        return { text: "Added", bg: "#EFF6FF", color: "#1E40AF" };
      case "sale":
        return { text: "Sale", bg: "#DCFCE7", color: "#15803D" };
      case "refund":
        return { text: "Refund", bg: "#FEF3C7", color: "#B45309" };
      case "restocked":
        return { text: "Restocked", bg: "#F3E8FF", color: "#7E22CE" };
      case "deducted":
      case "removed":
        return { text: "Removed", bg: "#FEE2E2", color: "#DC2626" };
      case "edited":
      default:
        return { text: "Edited", bg: "#F1F5F9", color: "#475569" };
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      {/* Header */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#1800ad" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Product Activity History</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Search Bar */}
      <View style={styles.searchWrapper}>
        <Feather
          name="search"
          size={16}
          color="#64748B"
          style={{ marginRight: 8 }}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Filter by staff name or action notes..."
          placeholderTextColor="#94A3B8"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery("")}>
            <Feather name="x" size={16} color="#64748B" />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Chips */}
      <View style={styles.filterRow}>
        {(["all", "sale", "restocked", "refund", "edited"] as FilterType[]).map(
          (f) => (
            <TouchableOpacity
              key={f}
              style={[
                styles.filterChip,
                activeFilter === f && styles.filterChipActive,
              ]}
              onPress={() => setActiveFilter(f)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  activeFilter === f && styles.filterChipTextActive,
                ]}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </TouchableOpacity>
          ),
        )}
      </View>

      {/* Activities List */}
      {isLoading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#1800ad" />
        </View>
      ) : (
        <FlatList
          data={filteredList}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor="#1800ad"
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <MaterialCommunityIcons
                name="clipboard-text-clock-outline"
                size={38}
                color="#94A3B8"
              />
              <Text style={styles.emptyTitle}>No activities found</Text>
              <Text style={styles.emptySub}>
                Activities performed by team members will appear here.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const badge = getActivityBadge(item.type);
            const dateStr = new Date(item.createdAt).toLocaleString("en-GB", {
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <View style={styles.activityCard}>
                <View style={styles.cardTopRow}>
                  <View
                    style={[styles.badgeWrap, { backgroundColor: badge.bg }]}
                  >
                    <Text style={[styles.badgeText, { color: badge.color }]}>
                      {badge.text}
                    </Text>
                  </View>
                  <Text style={styles.timeText}>{dateStr}</Text>
                </View>

                <View style={styles.cardDetailsRow}>
                  <Text style={styles.performerText}>
                    By{" "}
                    <Text style={{ color: "#1800ad", fontWeight: "800" }}>
                      {item.userName}
                    </Text>
                    {item.userRole ? ` (${item.userRole})` : ""}
                  </Text>
                  {item.quantity > 0 && (
                    <Text style={styles.qtyPill}>Qty: {item.quantity}</Text>
                  )}
                </View>

                {item.notes ? (
                  <Text style={styles.notesText}>{item.notes}</Text>
                ) : null}
              </View>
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
  topBarTitle: { fontSize: 17, fontWeight: "800", color: "#1800ad" },
  searchWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1.2,
    borderColor: "#E2E8F0",
    borderRadius: 8,
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: { flex: 1, fontSize: 13, color: "#0F172A" },
  filterRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    gap: 8,
    marginTop: 10,
    marginBottom: 6,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#F1F5F9",
  },
  filterChipActive: { backgroundColor: "#1800ad" },
  filterChipText: { fontSize: 12, fontWeight: "600", color: "#64748B" },
  filterChipTextActive: { color: "#FFFFFF", fontWeight: "700" },
  listContent: { padding: 16, gap: 10 },
  activityCard: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1.2,
    borderColor: "#E2E8F0",
    borderRadius: 10,
    padding: 14,
  },
  cardTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  badgeWrap: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 5 },
  badgeText: { fontSize: 11, fontWeight: "800" },
  timeText: { fontSize: 11, color: "#94A3B8" },
  cardDetailsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  performerText: { fontSize: 13, color: "#475569" },
  qtyPill: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1800ad",
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  notesText: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 6,
    fontStyle: "italic",
  },
  centerBox: { flex: 1, justifyContent: "center", alignItems: "center" },
  emptyBox: { alignItems: "center", paddingVertical: 60 },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#334155",
    marginTop: 10,
  },
  emptySub: {
    fontSize: 12,
    color: "#94A3B8",
    marginTop: 4,
    textAlign: "center",
  },
});
