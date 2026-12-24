import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { LineChart } from "react-native-gifted-charts";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "../../services/api";

const { width } = Dimensions.get("window");

type DateRangeFilter = "today" | "7days" | "month" | "all";
type PaymentMethodFilter = "all" | "cash" | "card" | "transfer";

interface BackendSale {
  _id: string;
  id?: string;
  product?: {
    _id?: string;
    name?: string;
    imageUrl?: string;
    images?: string[];
  };
  productName?: string;
  customerName?: string;
  customer?: { name?: string };
  createdAt?: string;
  date?: string;
  quantity?: number;
  unitPrice?: number;
  totalAmount?: number;
  price?: number;
  paymentMethod?: string;
  status?: string;
  items?: Array<{
    product?: { name?: string; images?: string[] } | string;
    productName?: string;
    quantity?: number;
    unitPrice?: number;
    subtotal?: number;
  }>;
}

const DATE_RANGE_LABELS: Record<DateRangeFilter, string> = {
  today: "Today",
  "7days": "Last 7 Days",
  month: "This Month",
  all: "All Time",
};

export default function SalesScreen() {
  const router = useRouter();

  // Filter States
  const [dateRange, setDateRange] = useState<DateRangeFilter>("7days");
  const [isDateModalVisible, setIsDateModalVisible] = useState(false);
  const [paymentFilter, setPaymentFilter] =
    useState<PaymentMethodFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // 1. Fetch live sales records
  const {
    data: salesData,
    isLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ["sales"],
    queryFn: async () => {
      try {
        const res = await api.get("/api/sales");
        const raw = res.data?.data || res.data?.sales || res.data;
        return Array.isArray(raw) ? (raw as BackendSale[]) : [];
      } catch {
        return [];
      }
    },
    staleTime: 1000 * 20,
  });

  const rawSales = useMemo(() => salesData || [], [salesData]);

  // 2. Filter sales by date range
  const dateFilteredSales = useMemo(() => {
    if (dateRange === "all") return rawSales;

    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );

    return rawSales.filter((sale) => {
      const rawDate = sale.createdAt || sale.date;
      if (!rawDate) return false;
      const saleDate = new Date(rawDate);

      if (dateRange === "today") {
        return saleDate >= startOfToday;
      }
      if (dateRange === "7days") {
        const sevenDaysAgo = new Date(now);
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        return saleDate >= sevenDaysAgo;
      }
      if (dateRange === "month") {
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        return saleDate >= startOfMonth;
      }
      return true;
    });
  }, [rawSales, dateRange]);

  // 3. Compute dynamic KPI metrics based on filtered timeframe
  const { totalRevenue, totalTransactions, avgSaleValue, totalRefunds } =
    useMemo(() => {
      let revenue = 0;
      let refunds = 0;
      let completedCount = 0;

      dateFilteredSales.forEach((sale) => {
        const isRefund =
          sale.status?.toLowerCase() === "refund" ||
          sale.status?.toLowerCase() === "refunded" ||
          sale.status?.toLowerCase() === "cancelled";

        const amount = Number(
          sale.totalAmount ??
            sale.price ??
            (sale.quantity && sale.unitPrice
              ? sale.quantity * sale.unitPrice
              : 0),
        );

        if (isRefund) {
          refunds += 1;
        } else {
          completedCount += 1;
          revenue += isNaN(amount) ? 0 : amount;
        }
      });

      const avg = completedCount > 0 ? Math.round(revenue / completedCount) : 0;

      return {
        totalRevenue: revenue,
        totalTransactions: completedCount,
        avgSaleValue: avg,
        totalRefunds: refunds,
      };
    }, [dateFilteredSales]);

  // 4. Generate dynamic chart points based on the selected range
  const chartPoints = useMemo(() => {
    const daysMap: Record<string, number> = {};
    const now = new Date();

    const numberOfDays =
      dateRange === "today" ? 1 : dateRange === "month" ? 30 : 7;

    for (let i = numberOfDays - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split("T")[0];
      daysMap[key] = 0;
    }

    dateFilteredSales.forEach((sale) => {
      const isRefund =
        sale.status?.toLowerCase() === "refund" ||
        sale.status?.toLowerCase() === "refunded" ||
        sale.status?.toLowerCase() === "cancelled";

      if (!isRefund) {
        const rawDate = sale.createdAt || sale.date;
        if (rawDate) {
          const key = new Date(rawDate).toISOString().split("T")[0];
          if (daysMap[key] !== undefined) {
            const amount = Number(
              sale.totalAmount ??
                sale.price ??
                (sale.quantity && sale.unitPrice
                  ? sale.quantity * sale.unitPrice
                  : 0),
            );
            daysMap[key] += isNaN(amount) ? 0 : amount;
          }
        }
      }
    });

    const points = Object.entries(daysMap).map(([dateKey, total]) => {
      const d = new Date(dateKey);
      const label = d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: numberOfDays > 7 ? undefined : "short",
      });
      return {
        value: Math.round(total / 1000), // Rendered in thousands
        label: numberOfDays > 14 ? (d.getDate() % 5 === 0 ? label : "") : label,
        dataPointText: total > 0 ? `₦${Math.round(total / 1000)}k` : undefined,
      };
    });

    return points.length > 0
      ? points
      : [
          { value: 0, label: "Mon" },
          { value: 0, label: "Tue" },
          { value: 0, label: "Wed" },
          { value: 0, label: "Thu" },
          { value: 0, label: "Fri" },
          { value: 0, label: "Sat" },
          { value: 0, label: "Sun" },
        ];
  }, [dateFilteredSales, dateRange]);

  // 5. Filter list by payment method and search query
  const displaySales = useMemo(() => {
    return dateFilteredSales.filter((sale) => {
      // Payment filter
      const method = (sale.paymentMethod || "cash").toLowerCase();
      if (paymentFilter === "cash" && !method.includes("cash")) return false;
      if (
        paymentFilter === "card" &&
        !method.includes("card") &&
        !method.includes("pos")
      )
        return false;
      if (paymentFilter === "transfer" && !method.includes("transfer"))
        return false;

      // Search query
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();

      const prodName = (
        sale.productName ||
        sale.product?.name ||
        sale.items?.[0]?.productName ||
        ""
      ).toLowerCase();

      const custName = (
        sale.customerName ||
        sale.customer?.name ||
        ""
      ).toLowerCase();
      const idStr = (sale._id || sale.id || "").toLowerCase();

      return prodName.includes(q) || custName.includes(q) || idStr.includes(q);
    });
  }, [dateFilteredSales, paymentFilter, searchQuery]);

  const renderPaymentBadge = (method?: string) => {
    const norm = (method || "Cash").toLowerCase();

    if (norm.includes("card") || norm.includes("pos")) {
      return (
        <View style={[styles.badge, styles.badgeCard]}>
          <Text style={styles.badgeTextCard}>POS / Card</Text>
        </View>
      );
    }
    if (norm.includes("transfer")) {
      return (
        <View style={[styles.badge, styles.badgeTransfer]}>
          <Text style={styles.badgeTextTransfer}>Transfer</Text>
        </View>
      );
    }
    return (
      <View style={[styles.badge, styles.badgeCash]}>
        <Text style={styles.badgeTextCash}>Cash</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      {/* Top Header Bar */}
      <View style={styles.topBar}>
        <View style={styles.titleContainer}>
          <Text style={styles.screenTitle}>Sales</Text>
          <Text style={styles.screenSubtitle}>
            Live transactions, automated metrics, and daily turnover.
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
        {/* Dynamic Date Range Dropdown Trigger */}
        <TouchableOpacity
          style={styles.dateSelector}
          activeOpacity={0.8}
          onPress={() => setIsDateModalVisible(true)}
        >
          <View style={styles.dateSelectorLeft}>
            <MaterialCommunityIcons
              name="calendar-month-outline"
              size={18}
              color="#1800ad"
            />
            <Text style={styles.dateSelectorText}>
              Period: {DATE_RANGE_LABELS[dateRange]}
            </Text>
          </View>
          <MaterialCommunityIcons
            name="chevron-down"
            size={20}
            color="#1800ad"
          />
        </TouchableOpacity>

        {/* Primary Action Buttons */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.recordSaleBtn}
            activeOpacity={0.85}
            onPress={() => router.push("/sales-entry" as any)}
          >
            <MaterialCommunityIcons
              name="cart-outline"
              size={18}
              color="#FFFFFF"
            />
            <Text style={styles.recordSaleBtnText}>Record Sale</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.refundBtn}
            activeOpacity={0.85}
            onPress={() => router.push("/refund-entry" as any)}
          >
            <MaterialCommunityIcons
              name="backup-restore"
              size={18}
              color="#1800ad"
            />
            <Text style={styles.refundBtnText}>Submit Refund</Text>
          </TouchableOpacity>
        </View>

        {/* 2x2 Metric Cards Grid (Fully Live) */}
        <View style={styles.metricsGrid}>
          {/* Total Sales Value */}
          <View style={styles.metricCard}>
            <View style={styles.metricHeader}>
              <View style={[styles.iconBubble, { backgroundColor: "#EFF6FF" }]}>
                <MaterialCommunityIcons
                  name="currency-ngn"
                  size={16}
                  color="#1E40AF"
                />
              </View>
              <Text style={styles.metricTitle}>Gross Revenue</Text>
            </View>
            <Text style={styles.metricValue} numberOfLines={1}>
              ₦{totalRevenue.toLocaleString()}
            </Text>
            <View style={styles.trendRow}>
              <View style={styles.trendPillGreen}>
                <Text style={styles.trendPillTextGreen}>Live Total</Text>
              </View>
              <Text style={styles.trendLabel}>
                {DATE_RANGE_LABELS[dateRange]}
              </Text>
            </View>
          </View>

          {/* Transactions Count */}
          <View style={styles.metricCard}>
            <View style={styles.metricHeader}>
              <View style={[styles.iconBubble, { backgroundColor: "#F0FDF4" }]}>
                <MaterialCommunityIcons
                  name="receipt"
                  size={15}
                  color="#16A34A"
                />
              </View>
              <Text style={styles.metricTitle}>Orders Completed</Text>
            </View>
            <Text style={styles.metricValue}>{totalTransactions}</Text>
            <View style={styles.trendRow}>
              <View style={styles.trendPillGreen}>
                <Text style={styles.trendPillTextGreen}>Count</Text>
              </View>
              <Text style={styles.trendLabel}>fulfilled</Text>
            </View>
          </View>

          {/* Average Basket Size */}
          <View style={styles.metricCard}>
            <View style={styles.metricHeader}>
              <View style={[styles.iconBubble, { backgroundColor: "#FEF3C7" }]}>
                <MaterialCommunityIcons
                  name="chart-bell-curve"
                  size={16}
                  color="#B45309"
                />
              </View>
              <Text style={styles.metricTitle}>Average Basket</Text>
            </View>
            <Text style={styles.metricValue} numberOfLines={1}>
              ₦{avgSaleValue.toLocaleString()}
            </Text>
            <View style={styles.trendRow}>
              <View style={styles.trendPillGreen}>
                <Text style={styles.trendPillTextGreen}>Per Order</Text>
              </View>
              <Text style={styles.trendLabel}>average</Text>
            </View>
          </View>

          {/* Refunds Count */}
          <View style={styles.metricCard}>
            <View style={styles.metricHeader}>
              <View style={[styles.iconBubble, { backgroundColor: "#FEE2E2" }]}>
                <MaterialCommunityIcons
                  name="backup-restore"
                  size={16}
                  color="#DC2626"
                />
              </View>
              <Text style={styles.metricTitle}>Refunds</Text>
            </View>
            <Text
              style={[
                styles.metricValue,
                totalRefunds > 0 && { color: "#DC2626" },
              ]}
            >
              {totalRefunds}
            </Text>
            <View style={styles.trendRow}>
              <View
                style={
                  totalRefunds > 0 ? styles.trendPillRed : styles.trendPillGray
                }
              >
                <Text
                  style={
                    totalRefunds > 0
                      ? styles.trendPillTextRed
                      : styles.trendLabel
                  }
                >
                  {totalRefunds > 0 ? "Actioned" : "None"}
                </Text>
              </View>
              <Text style={styles.trendLabel}>processed</Text>
            </View>
          </View>
        </View>

        {/* Dynamic Sales Overview Chart Card */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <View>
              <Text style={styles.chartTitle}>Revenue Progression</Text>
              <Text style={styles.chartSubtitle}>
                Filtered by {DATE_RANGE_LABELS[dateRange]}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.chartPillBadge}
              onPress={() => setIsDateModalVisible(true)}
            >
              <Text style={styles.chartPillBadgeText}>
                {DATE_RANGE_LABELS[dateRange]}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.chartWrap}>
            <LineChart
              data={chartPoints}
              width={width - 82}
              height={150}
              curved
              isAnimated
              color="#1800ad"
              thickness={2.5}
              startFillColor="#2563EB"
              endFillColor="#FFFFFF"
              startOpacity={0.25}
              endOpacity={0.02}
              areaChart
              dataPointsColor="#1800ad"
              dataPointsRadius={4}
              yAxisColor="transparent"
              xAxisColor="#CBD5E1"
              yAxisTextStyle={styles.axisText}
              xAxisLabelTextStyle={styles.axisText}
              formatYLabel={(val) => (val === "0" ? "₦0" : `₦${val}k`)}
              rulesColor="#F1F5F9"
              rulesType="solid"
              yAxisLabelWidth={38}
            />
          </View>
        </View>

        {/* Search & Payment Method Filter Bar */}
        <View style={styles.searchFilterSection}>
          <View style={styles.searchInputContainer}>
            <Feather
              name="search"
              size={16}
              color="#64748B"
              style={{ marginRight: 8 }}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search product, customer, or order ID..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery("")}>
                <MaterialCommunityIcons
                  name="close-circle"
                  size={16}
                  color="#94A3B8"
                />
              </TouchableOpacity>
            )}
          </View>

          {/* Payment Method Filter Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.paymentChipsRow}
          >
            {(["all", "cash", "card", "transfer"] as PaymentMethodFilter[]).map(
              (method) => {
                const isSelected = paymentFilter === method;
                return (
                  <TouchableOpacity
                    key={method}
                    style={[
                      styles.paymentChip,
                      isSelected && styles.paymentChipActive,
                    ]}
                    onPress={() => setPaymentFilter(method)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.paymentChipText,
                        isSelected && styles.paymentChipTextActive,
                      ]}
                    >
                      {method === "all"
                        ? "All Methods"
                        : method === "card"
                          ? "POS / Card"
                          : method === "cash"
                            ? "Cash"
                            : "Transfer"}
                    </Text>
                  </TouchableOpacity>
                );
              },
            )}
          </ScrollView>
        </View>

        {/* Live Transactions List */}
        <View style={styles.recentSalesCard}>
          <View style={styles.recentSalesHeader}>
            <View>
              <Text style={styles.recentSalesTitle}>Transactions Feed</Text>
              <Text style={styles.recentSalesSub}>
                {displaySales.length} record
                {displaySales.length === 1 ? "" : "s"} matching criteria
              </Text>
            </View>
            {isLoading && <ActivityIndicator size="small" color="#1800ad" />}
          </View>

          {displaySales.length > 0 ? (
            displaySales.map((sale) => {
              const firstItem =
                sale.items && sale.items.length > 0 ? sale.items[0] : null;

              const name =
                sale.productName ||
                sale.product?.name ||
                firstItem?.productName ||
                (typeof firstItem?.product === "object"
                  ? firstItem?.product?.name
                  : null) ||
                "Product Purchase";

              const customer =
                sale.customerName || sale.customer?.name || "Walk-in Customer";

              const dateFormatted = sale.createdAt
                ? new Date(sale.createdAt).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : sale.date || "Recent";

              const qty = Number(sale.quantity ?? firstItem?.quantity ?? 1);
              const price = Number(sale.unitPrice ?? firstItem?.unitPrice ?? 0);
              const total = Number(
                sale.totalAmount ?? (price > 0 ? price * qty : 0),
              );

              const isRefund =
                sale.status?.toLowerCase() === "refund" ||
                sale.status?.toLowerCase() === "refunded" ||
                sale.status?.toLowerCase() === "cancelled";

              const img =
                sale.product?.imageUrl ||
                (sale.product?.images && sale.product.images.length > 0
                  ? sale.product.images[0]
                  : null) ||
                null;

              return (
                <View key={sale._id || sale.id} style={styles.saleRow}>
                  {/* Dynamic Product Avatar or Fallback Initials */}
                  <View style={styles.saleThumbnailWrap}>
                    {img ? (
                      <Image
                        source={{ uri: img }}
                        style={styles.saleThumbnail}
                      />
                    ) : (
                      <View style={styles.fallbackThumbnail}>
                        <Text style={styles.fallbackThumbnailText}>
                          {name.slice(0, 2).toUpperCase()}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.saleInfoCol}>
                    <Text style={styles.saleProductName} numberOfLines={1}>
                      {name}
                    </Text>
                    <Text style={styles.saleCustomerMeta} numberOfLines={1}>
                      {customer} • {dateFormatted}
                    </Text>
                  </View>

                  <View style={styles.salePricingCol}>
                    <Text style={styles.saleQtyMultiplier}>{qty}x</Text>
                    <Text
                      style={[
                        styles.saleTotalBreakdown,
                        isRefund && { color: "#DC2626" },
                      ]}
                    >
                      {isRefund ? "-" : ""}₦{total.toLocaleString()}
                    </Text>
                  </View>

                  <View style={styles.badgeWrap}>
                    {isRefund ? (
                      <View style={[styles.badge, styles.badgeRefund]}>
                        <Text style={styles.badgeTextRefund}>Refund</Text>
                      </View>
                    ) : (
                      renderPaymentBadge(sale.paymentMethod)
                    )}
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons
                name="cart-off"
                size={34}
                color="#94A3B8"
              />
              <Text style={styles.emptyText}>
                No transactions match this period/filter.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Date Range Selection Modal */}
      <Modal
        visible={isDateModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsDateModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setIsDateModalVisible(false)}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalHeaderTitle}>
              Select Reporting Timeframe
            </Text>
            {(["today", "7days", "month", "all"] as DateRangeFilter[]).map(
              (range) => {
                const isSelected = dateRange === range;
                return (
                  <TouchableOpacity
                    key={range}
                    style={[
                      styles.modalItemRow,
                      isSelected && styles.modalItemRowActive,
                    ]}
                    onPress={() => {
                      setDateRange(range);
                      setIsDateModalVisible(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.modalItemLabel,
                        isSelected && styles.modalItemLabelActive,
                      ]}
                    >
                      {DATE_RANGE_LABELS[range]}
                    </Text>
                    {isSelected && (
                      <Ionicons
                        name="checkmark-circle"
                        size={18}
                        color="#1800ad"
                      />
                    )}
                  </TouchableOpacity>
                );
              },
            )}
          </View>
        </TouchableOpacity>
      </Modal>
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
    paddingBottom: 12,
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
    fontSize: 12,
    lineHeight: 16,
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
  dateSelector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingHorizontal: 14,
    height: 46,
    marginTop: 6,
    marginBottom: 12,
    backgroundColor: "#F8FAFC",
  },
  dateSelectorLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dateSelectorText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1800ad",
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
  },
  recordSaleBtn: {
    flex: 1.2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1800ad",
    borderRadius: 8,
    height: 46,
    gap: 6,
  },
  recordSaleBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  refundBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#1800ad",
    borderRadius: 8,
    height: 46,
    gap: 6,
  },
  refundBtnText: {
    color: "#1800ad",
    fontSize: 14,
    fontWeight: "700",
  },
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 16,
  },
  metricCard: {
    width: (width - 52) / 2,
    backgroundColor: "#F1F5F9",
    borderRadius: 12,
    padding: 13,
    borderWidth: 1.2,
    borderColor: "#E2E8F0",
  },
  metricHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  iconBubble: {
    width: 26,
    height: 26,
    borderRadius: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  metricTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: "#64748B",
    flex: 1,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1800ad",
    marginBottom: 6,
  },
  trendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  trendPillGreen: {
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  trendPillTextGreen: {
    fontSize: 10,
    fontWeight: "700",
    color: "#15803D",
  },
  trendPillRed: {
    backgroundColor: "#FEE2E2",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  trendPillTextRed: {
    fontSize: 10,
    fontWeight: "700",
    color: "#DC2626",
  },
  trendPillGray: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  trendLabel: {
    fontSize: 10,
    color: "#64748B",
  },
  chartCard: {
    backgroundColor: "#F1F5F9",
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: "#E2E8F0",
    padding: 16,
    marginBottom: 16,
  },
  chartHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 14,
  },
  chartTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#1800ad",
  },
  chartSubtitle: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },
  chartPillBadge: {
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  chartPillBadgeText: {
    fontSize: 11,
    color: "#1800ad",
    fontWeight: "700",
  },
  chartWrap: {
    alignItems: "center",
    marginLeft: -16,
  },
  axisText: {
    color: "#64748B",
    fontSize: 10,
  },
  searchFilterSection: {
    marginBottom: 14,
  },
  searchInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F1F5F9",
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: "#1800ad",
  },
  paymentChipsRow: {
    flexDirection: "row",
    gap: 8,
    paddingBottom: 4,
  },
  paymentChip: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  paymentChipActive: {
    backgroundColor: "#1800ad",
    borderColor: "#1800ad",
  },
  paymentChipText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#64748B",
  },
  paymentChipTextActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  recentSalesCard: {
    backgroundColor: "#F1F5F9",
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: "#E2E8F0",
    padding: 16,
  },
  recentSalesHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  recentSalesTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#1800ad",
  },
  recentSalesSub: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 1,
  },
  saleRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F8FAFC",
  },
  saleThumbnailWrap: {
    width: 40,
    height: 40,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
    marginRight: 10,
  },
  saleThumbnail: {
    width: "100%",
    height: "100%",
  },
  fallbackThumbnail: {
    width: "100%",
    height: "100%",
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
  },
  fallbackThumbnailText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#1800ad",
  },
  saleInfoCol: {
    flex: 1.5,
  },
  saleProductName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1800ad",
  },
  saleCustomerMeta: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },
  salePricingCol: {
    alignItems: "flex-end",
    marginRight: 8,
  },
  saleQtyMultiplier: {
    fontSize: 11,
    color: "#64748B",
  },
  saleTotalBreakdown: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1800ad",
    marginTop: 1,
  },
  badgeWrap: {
    marginRight: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
  },
  badgeCash: {
    backgroundColor: "#F1F5F9",
  },
  badgeTextCash: {
    fontSize: 10,
    fontWeight: "700",
    color: "#334155",
  },
  badgeCard: {
    backgroundColor: "#FEF3C7",
  },
  badgeTextCard: {
    fontSize: 10,
    fontWeight: "700",
    color: "#D97706",
  },
  badgeTransfer: {
    backgroundColor: "#EDE9FE",
  },
  badgeTextTransfer: {
    fontSize: 10,
    fontWeight: "700",
    color: "#6D28D9",
  },
  badgeRefund: {
    backgroundColor: "#FEE2E2",
  },
  badgeTextRefund: {
    fontSize: 10,
    fontWeight: "700",
    color: "#DC2626",
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: 30,
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    color: "#94A3B8",
    fontWeight: "500",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  modalCard: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 18,
    elevation: 5,
  },
  modalHeaderTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1800ad",
    marginBottom: 14,
  },
  modalItemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F8FAFC",
  },
  modalItemRowActive: {
    backgroundColor: "#F1F5F9",
    borderRadius: 8,
    paddingHorizontal: 10,
  },
  modalItemLabel: {
    fontSize: 14,
    color: "#475569",
    fontWeight: "600",
  },
  modalItemLabelActive: {
    color: "#1800ad",
    fontWeight: "800",
  },
});
