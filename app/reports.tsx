import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import * as FileSystem from "expo-file-system/legacy";
import * as Print from "expo-print";
import { useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

type ReportTab = "Overview" | "Sales" | "Inventory" | "Stock Movement";

type TimeframeOption = {
  label: string;
  value: "today" | "yesterday" | "week" | "month" | "all";
};

const TIMEFRAME_OPTIONS: TimeframeOption[] = [
  { label: "Today", value: "today" },
  { label: "Yesterday", value: "yesterday" },
  { label: "This Week", value: "week" },
  { label: "This Month", value: "month" },
  { label: "All-Time", value: "all" },
];

interface ReportMetrics {
  totalRevenue: number;
  totalSales: number;
  salesCount: number;
  transactionsCount?: number;
  totalUnitsSold?: number;
  unitsSold?: number;
  totalProductsSold?: number;
  totalProducts: number;
  totalInventoryValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  topSellingProducts: Array<{
    _id: string;
    id?: string;
    productId?: string;
    name: string;
    productName?: string;
    price: number;
    soldCount?: number;
    unitsSold?: number;
    totalSold?: number;
    quantity?: number;
    revenue?: number;
    totalRevenue?: number;
    images?: string[];
  }>;
}

export default function ReportsScreen() {
  const router = useRouter();
  const { user, token: authToken } = useAuth();

  const [selectedTab, setSelectedTab] = useState<ReportTab>("Overview");
  const [selectedTimeframe, setSelectedTimeframe] = useState<TimeframeOption>(
    TIMEFRAME_OPTIONS[0],
  );
  const [isTimeframeModalVisible, setIsTimeframeModalVisible] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Fetch live reports filtered by user and selected timeframe
  const {
    data: metrics,
    isLoading,
    refetch,
  } = useQuery<ReportMetrics>({
    queryKey: ["reports-summary", user?.id, selectedTimeframe.value],
    queryFn: async () => {
      const res = await api.get(
        `/api/reports/summary?range=${selectedTimeframe.value}`,
        {
          headers: {
            Authorization: authToken ? `Bearer ${authToken}` : undefined,
            "x-user-id": user?.id,
          },
        },
      );
      return res.data?.data || res.data?.metrics || res.data;
    },
    enabled: Boolean(user?.id),
    refetchInterval: 5000,
  });

  const totalRevenue = Number(metrics?.totalRevenue ?? 0);

  // Physical units of items sold
  const totalUnitsSold = Number(
    metrics?.totalUnitsSold ??
      metrics?.unitsSold ??
      metrics?.totalProductsSold ??
      0,
  );

  // Distinct order receipts/transactions completed
  const totalOrdersCount = Number(
    metrics?.transactionsCount ??
      metrics?.salesCount ??
      (totalUnitsSold > 0 ? 1 : 0),
  );

  // Average order value per completed sale ticket
  const avgOrderValue =
    totalOrdersCount > 0 ? Math.round(totalRevenue / totalOrdersCount) : 0;

  const lowStockItems = Number(metrics?.lowStockCount ?? 0);

  // Extract units and revenue dynamically
  const topProducts = useMemo(() => {
    const rawList = metrics?.topSellingProducts;
    if (!rawList || !Array.isArray(rawList) || rawList.length === 0) {
      return [];
    }

    return rawList
      .map((prod) => {
        const units = Number(
          prod.unitsSold ??
            prod.soldCount ??
            prod.totalSold ??
            prod.quantity ??
            0,
        );
        const prodRev = Number(
          prod.revenue ?? prod.totalRevenue ?? units * (prod.price || 0),
        );
        const percent =
          totalRevenue > 0 ? Math.round((prodRev / totalRevenue) * 100) : 0;

        return {
          id: prod._id || prod.id || prod.productId || String(Math.random()),
          name: prod.name || prod.productName || "Product Item",
          qtySold: units,
          revenue: `₦${prodRev.toLocaleString()}`,
          rawRevenue: prodRev,
          percentage: `${percent}% of sale`,
          image:
            prod.images?.[0] ||
            "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=150",
        };
      })
      .filter((p) => p.qtySold > 0 || p.rawRevenue > 0);
  }, [metrics, totalRevenue]);

  const handleExport = async () => {
    try {
      setIsExporting(true);

      const rowsHtml = topProducts
        .map(
          (p) => `
          <tr>
            <td style="padding: 10px; border-bottom: 1px solid #E2E8F0;">${p.name}</td>
            <td style="padding: 10px; border-bottom: 1px solid #E2E8F0; text-align: center;">${p.qtySold}</td>
            <td style="padding: 10px; border-bottom: 1px solid #E2E8F0; text-align: right;">${p.revenue}</td>
            <td style="padding: 10px; border-bottom: 1px solid #E2E8F0; text-align: right;">${p.percentage}</td>
          </tr>`,
        )
        .join("");

      const htmlContent = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8" />
            <title>Stockwise Performance Report</title>
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #1800ad; padding: 24px; }
              .header { border-bottom: 2px solid #1800ad; padding-bottom: 14px; margin-bottom: 20px; }
              .title { font-size: 24px; font-weight: 800; margin: 0; }
              .subtitle { font-size: 13px; color: #64748B; margin-top: 4px; }
              .badge { display: inline-block; background: #DBEAFE; color: #1E40AF; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 700; margin-top: 6px; }
              .grid { display: flex; justify-content: space-between; margin-bottom: 24px; }
              .card { background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 8px; padding: 14px; width: 22%; box-sizing: border-box; }
              .label { font-size: 11px; font-weight: 700; color: #64748B; margin-bottom: 4px; }
              .val { font-size: 18px; font-weight: 800; color: #1800ad; }
              table { width: 100%; border-collapse: collapse; margin-top: 14px; }
              th { background: #1800ad; color: #FFFFFF; padding: 10px; font-size: 12px; text-align: left; }
              th.center { text-align: center; }
              th.right { text-align: right; }
              .footer { margin-top: 30px; font-size: 11px; color: #94A3B8; text-align: center; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1 class="title">Stockwise Africa - Performance Report</h1>
              <div class="subtitle">Generated on ${new Date().toLocaleString()}</div>
              <div class="badge">Timeframe: ${selectedTimeframe.label}</div>
            </div>

            <div class="grid">
              <div class="card">
                <div class="label">Total Sales</div>
                <div class="val">₦${totalRevenue.toLocaleString()}</div>
              </div>
              <div class="card">
                <div class="label">Units Sold</div>
                <div class="val">${totalUnitsSold}</div>
              </div>
              <div class="card">
                <div class="label">Avg Order Value</div>
                <div class="val">₦${avgOrderValue.toLocaleString()}</div>
              </div>
              <div class="card">
                <div class="label">Low Stock Items</div>
                <div class="val">${lowStockItems}</div>
              </div>
            </div>

            <h3 style="font-size: 16px; font-weight: 700; margin-bottom: 8px;">Top Selling Products (${selectedTimeframe.label})</h3>
            <table>
              <thead>
                <tr>
                  <th>Product Name</th>
                  <th class="center">Units Sold</th>
                  <th class="right">Revenue</th>
                  <th class="right">Contribution</th>
                </tr>
              </thead>
              <tbody>
                ${rowsHtml || '<tr><td colspan="4" style="padding: 16px; text-align: center; color: #64748B;">No sales recorded for this period</td></tr>'}
              </tbody>
            </table>

            <div class="footer">
              This report was generated automatically by Stockwise Africa inventory management system.
            </div>
          </body>
        </html>
      `;

      const { base64 } = await Print.printToFileAsync({
        html: htmlContent,
        base64: true,
      });

      if (!base64) {
        throw new Error("Could not extract Base64 data from PDF generator");
      }

      const filename = `Stockwise_Report_${selectedTimeframe.value}_${Date.now()}.pdf`;
      const targetUri = `${FileSystem.documentDirectory}${filename}`;

      await FileSystem.writeAsStringAsync(targetUri, base64, {
        encoding: FileSystem.EncodingType.Base64,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(targetUri, {
          mimeType: "application/pdf",
          dialogTitle: `Download ${selectedTimeframe.label} Report PDF`,
          UTI: "com.adobe.pdf",
        });
      } else {
        Alert.alert("PDF Saved", `File saved at: ${targetUri}`);
      }
    } catch (err: any) {
      console.error("Export error:", err);
      Alert.alert(
        "Export Failed",
        err.message || "Could not generate PDF report.",
      );
    } finally {
      setIsExporting(false);
    }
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

        <Text style={styles.topBarTitle}>Reports</Text>

        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.subtitle}>
          Access live reports on your inventory, sales, and business performance
        </Text>

        {/* Timeframe Dropdown Trigger */}
        <TouchableOpacity
          style={styles.dateSelector}
          activeOpacity={0.7}
          onPress={() => setIsTimeframeModalVisible(true)}
        >
          <View style={styles.dateSelectorLeft}>
            <MaterialCommunityIcons
              name="calendar-clock"
              size={20}
              color="#1800ad"
            />
            <Text style={styles.dateSelectorText}>
              {selectedTimeframe.label}
            </Text>
          </View>
          <MaterialCommunityIcons
            name="chevron-down"
            size={22}
            color="#1800ad"
          />
        </TouchableOpacity>

        {/* Export Report Button */}
        <TouchableOpacity
          style={[styles.exportBtn, isExporting && styles.exportBtnDisabled]}
          activeOpacity={0.85}
          onPress={handleExport}
          disabled={isExporting}
        >
          {isExporting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Feather
                name="download"
                size={18}
                color="#FFFFFF"
                style={{ marginRight: 8 }}
              />
              <Text style={styles.exportBtnText}>
                Export {selectedTimeframe.label} Report
              </Text>
            </>
          )}
        </TouchableOpacity>

        {/* 2x2 Metric Cards Grid */}
        <View style={styles.metricsGrid}>
          {/* Total Sales / Revenue */}
          <View style={styles.metricCard}>
            <View style={styles.metricHeaderRow}>
              <View
                style={[styles.metricIconWrap, { backgroundColor: "#F1F5F9" }]}
              >
                <MaterialCommunityIcons
                  name="cart-outline"
                  size={14}
                  color="#64748B"
                />
              </View>
              <Text style={styles.metricLabel}>Total Sales</Text>
            </View>
            {isLoading ? (
              <ActivityIndicator
                size="small"
                color="#1800ad"
                style={{ marginVertical: 6 }}
              />
            ) : (
              <Text style={styles.metricValue}>
                ₦{totalRevenue.toLocaleString()}
              </Text>
            )}
            <View style={styles.trendRow}>
              <View style={[styles.trendBadge, styles.trendBadgeUp]}>
                <Text style={styles.trendBadgeTextUp}>
                  {selectedTimeframe.label}
                </Text>
              </View>
              <Text style={styles.trendContext}>revenue</Text>
            </View>
          </View>

          {/* Total Units Sold */}
          <View style={styles.metricCard}>
            <View style={styles.metricHeaderRow}>
              <View
                style={[styles.metricIconWrap, { backgroundColor: "#F1F5F9" }]}
              >
                <MaterialCommunityIcons
                  name="package-variant-closed"
                  size={14}
                  color="#64748B"
                />
              </View>
              <Text style={styles.metricLabel}>Total Units Sold</Text>
            </View>
            {isLoading ? (
              <ActivityIndicator
                size="small"
                color="#1800ad"
                style={{ marginVertical: 6 }}
              />
            ) : (
              <Text style={styles.metricValue}>{totalUnitsSold}</Text>
            )}
            <View style={styles.trendRow}>
              <View style={[styles.trendBadge, styles.trendBadgeUp]}>
                <Text style={styles.trendBadgeTextUp}>
                  {selectedTimeframe.label}
                </Text>
              </View>
              <Text style={styles.trendContext}>units Sold</Text>
            </View>
          </View>

          {/* Average Order Value */}
          <View style={styles.metricCard}>
            <View style={styles.metricHeaderRow}>
              <View
                style={[styles.metricIconWrap, { backgroundColor: "#F1F5F9" }]}
              >
                <MaterialCommunityIcons
                  name="calculator-variant-outline"
                  size={14}
                  color="#64748B"
                />
              </View>
              <Text style={styles.metricLabel}>Average Order Value</Text>
            </View>
            {isLoading ? (
              <ActivityIndicator
                size="small"
                color="#1800ad"
                style={{ marginVertical: 6 }}
              />
            ) : (
              <Text style={styles.metricValue}>
                ₦{avgOrderValue.toLocaleString()}
              </Text>
            )}
            <View style={styles.trendRow}>
              <View style={[styles.trendBadge, styles.trendBadgeUp]}>
                <Text style={styles.trendBadgeTextUp}>Avg</Text>
              </View>
              <Text style={styles.trendContext}>per order</Text>
            </View>
          </View>

          {/* Low Stock Items */}
          <View style={styles.metricCard}>
            <View style={styles.metricHeaderRow}>
              <View
                style={[styles.metricIconWrap, { backgroundColor: "#F1F5F9" }]}
              >
                <MaterialCommunityIcons
                  name="alert-outline"
                  size={14}
                  color="#64748B"
                />
              </View>
              <Text style={styles.metricLabel}>Low Stock Items</Text>
            </View>
            {isLoading ? (
              <ActivityIndicator
                size="small"
                color="#1800ad"
                style={{ marginVertical: 6 }}
              />
            ) : (
              <Text
                style={[
                  styles.metricValue,
                  lowStockItems > 0 && { color: "#DC2626" },
                ]}
              >
                {lowStockItems}
              </Text>
            )}
            <View style={styles.trendRow}>
              <View
                style={[
                  styles.trendBadge,
                  lowStockItems > 0
                    ? styles.trendBadgeDown
                    : styles.trendBadgeUp,
                ]}
              >
                <Text
                  style={
                    lowStockItems > 0
                      ? styles.trendBadgeTextDown
                      : styles.trendBadgeTextUp
                  }
                >
                  {lowStockItems > 0 ? "Action Needed" : "Healthy"}
                </Text>
              </View>
              <Text style={styles.trendContext}>in inventory</Text>
            </View>
          </View>
        </View>

        {/* Tab Filters */}
      { /* <ScrollView 
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabScroll}
        >
          {(
            ["Overview", "Sales", "Inventory", "Stock Movement"] as ReportTab[]
          ).map((tab) => {
            const isActive = selectedTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[styles.tabChip, isActive && styles.tabChipActive]}
                onPress={() => setSelectedTab(tab)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.tabChipText,
                    isActive && styles.tabChipTextActive,
                  ]}
                >
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView> */}

        {/* Top Selling Products */}
        <View style={styles.topProductsSection}>
          <View style={styles.topProductsHeader}>
            <Text style={styles.sectionTitle}>Top Selling Products</Text>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => router.push("/(tabs)/sales" as any)}
            >
              <Text style={styles.viewAllText}>Open Sales</Text>
            </TouchableOpacity>
          </View>

          {topProducts.length === 0 ? (
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons
                name="chart-line-variant"
                size={32}
                color="#94A3B8"
              />
              <Text style={styles.emptyText}>
                No sales for {selectedTimeframe.label}
              </Text>
              <Text style={styles.emptySubtext}>
                Record sales from Sales Entry or select another timeframe.
              </Text>
            </View>
          ) : (
            topProducts.map((prod) => (
              <View key={prod.id} style={styles.productRow}>
                <Image source={{ uri: prod.image }} style={styles.prodThumb} />
                <View style={styles.prodInfoCol}>
                  <Text style={styles.prodName}>{prod.name}</Text>
                  <Text style={styles.prodQty}>Qty Sold: {prod.qtySold}</Text>
                </View>
                <Text style={styles.prodRevenue}>{prod.revenue}</Text>
                <View style={styles.prodPercentBadge}>
                  <Text style={styles.prodPercentText}>{prod.percentage}</Text>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Timeframe Selection Modal */}
      <Modal
        visible={isTimeframeModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsTimeframeModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Report Timeframe</Text>
              <TouchableOpacity
                onPress={() => setIsTimeframeModalVisible(false)}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={24}
                  color="#1800ad"
                />
              </TouchableOpacity>
            </View>

            <FlatList
              data={TIMEFRAME_OPTIONS}
              keyExtractor={(item) => item.value}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.modalItemRow,
                    selectedTimeframe.value === item.value &&
                      styles.modalItemActive,
                  ]}
                  onPress={() => {
                    setSelectedTimeframe(item);
                    setIsTimeframeModalVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      selectedTimeframe.value === item.value &&
                        styles.modalItemTextActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                  {selectedTimeframe.value === item.value && (
                    <MaterialCommunityIcons
                      name="check"
                      size={20}
                      color="#1800ad"
                    />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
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
  topBarTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1800ad",
  },
  topBarRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  mainTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: "#1800ad",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    color: "#475569",
    marginTop: 4,
    marginBottom: 16,
    lineHeight: 18,
  },
  dateSelector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingHorizontal: 14,
    height: 48,
    marginBottom: 12,
  },
  dateSelectorLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  dateSelectorText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1800ad",
  },
  exportBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1800ad",
    borderRadius: 8,
    height: 48,
    marginBottom: 20,
  },
  exportBtnDisabled: {
    opacity: 0.6,
  },
  exportBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 16,
  },
  metricCard: {
    width: "48%",
    backgroundColor: "#F1F5F9",
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: "#DBEAFE",
    padding: 14,
  },
  metricHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  metricIconWrap: {
    width: 22,
    height: 22,
    borderRadius: 5,
    justifyContent: "center",
    alignItems: "center",
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#475569",
    flex: 1,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1800ad",
    marginBottom: 6,
  },
  trendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  trendBadge: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  trendBadgeUp: {
    backgroundColor: "#DCFCE7",
  },
  trendBadgeTextUp: {
    fontSize: 10,
    fontWeight: "700",
    color: "#16A34A",
  },
  trendBadgeDown: {
    backgroundColor: "#FEE2E2",
  },
  trendBadgeTextDown: {
    fontSize: 10,
    fontWeight: "700",
    color: "#DC2626",
  },
  trendContext: {
    fontSize: 9,
    color: "#64748B",
    
  },
  tabScroll: {
    gap: 8,
    marginBottom: 16,
  },
  tabChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#E2E8F0",
  },
  tabChipActive: {
    backgroundColor: "#1800ad",
  },
  tabChipText: {
    fontSize: 13,
    color: "#1800ad",
    fontWeight: "600",
  },
  tabChipTextActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  topProductsSection: {
    marginTop: 4,
  },
  topProductsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1800ad",
  },
  viewAllText: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "600",
  },
  emptyContainer: {
    padding: 24,
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  emptyText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#334155",
    marginTop: 8,
  },
  emptySubtext: {
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
    marginTop: 4,
  },
  productRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  prodThumb: {
    width: 38,
    height: 38,
    borderRadius: 6,
    marginRight: 12,
    backgroundColor: "#F1F5F9",
  },
  prodInfoCol: {
    flex: 1,
  },
  prodName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1800ad",
  },
  prodQty: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },
  prodRevenue: {
    fontSize: 13,
    fontWeight: "800",
    color: "#1800ad",
    marginRight: 8,
  },
  prodPercentBadge: {
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  prodPercentText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#1E40AF",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: "45%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1800ad",
  },
  modalItemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F8FAFC",
  },
  modalItemActive: {
    backgroundColor: "#EFF6FF",
    borderRadius: 8,
  },
  modalItemText: {
    fontSize: 15,
    color: "#1800ad",
  },
  modalItemTextActive: {
    color: "#1800ad",
    fontWeight: "700",
  },
});
