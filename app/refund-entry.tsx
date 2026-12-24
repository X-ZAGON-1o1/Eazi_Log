import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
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
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "../services/api";

interface Product {
  _id: string;
  id?: string;
  name: string;
  sku?: string;
  price?: number;
  quantity?: number;
  images?: string[];
}

const REFUND_REASONS = [
  "Damaged / Defective",
  "Expired product",
  "Wrong item dispensed",
  "Customer changed mind",
  "Over-billed / Price error",
];

export default function RefundEntryScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams();

  // 1. Fetch entire product catalog to enable item selection/switching
  const { data: catalog = [], isLoading: isCatalogLoading } = useQuery<
    Product[]
  >({
    queryKey: ["products"],
    queryFn: async () => {
      const res = await api.get("/api/products");
      const raw = res.data?.data || res.data?.products || res.data;
      return Array.isArray(raw) ? raw : [];
    },
  });

  // Track the active product ID in local state (initialized from route params if present)
  const initialId =
    (params.productId as string) ||
    (params.id as string) ||
    (params._id as string) ||
    "";

  const [selectedProductId, setSelectedProductId] = useState<string>(initialId);

  // Modals & Search state
  const [isProductModalVisible, setIsProductModalVisible] = useState(false);
  const [productSearchQuery, setProductSearchQuery] = useState("");

  // Form States
  const [returnQuantity, setReturnQuantity] = useState(1);
  const [reason, setReason] = useState(REFUND_REASONS[0]);
  const [isReasonModalVisible, setIsReasonModalVisible] = useState(false);
  const [refundAmountOverride, setRefundAmountOverride] = useState("");
  const [notes, setNotes] = useState("");

  // Resolve active product entity
  const activeProduct = useMemo(() => {
    if (selectedProductId) {
      const found = catalog.find((p) => (p._id || p.id) === selectedProductId);
      if (found) return found;
    }
    // Fallback to route parameters if catalog hasn't loaded yet
    if (params.name) {
      return {
        _id: initialId,
        name: params.name as string,
        sku: (params.sku as string) || "N/A",
        price: Number(params.price || 0),
        quantity: Number(params.currentStock || 0),
        images: params.imageUrl ? [params.imageUrl as string] : [],
      };
    }
    // Default to first item if available and none selected
    return catalog[0] || null;
  }, [catalog, selectedProductId, params, initialId]);

  const productName = activeProduct?.name || "Select Product";
  const sku = activeProduct?.sku || "N/A";
  const currentStock = Number(activeProduct?.quantity ?? 0);
  const unitPrice = Number(activeProduct?.price ?? 0);
  const productImage =
    activeProduct?.images && activeProduct.images.length > 0
      ? activeProduct.images[0]
      : "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=150";

  const totalCalculatedRefund =
    parseFloat(refundAmountOverride.replace(/,/g, "")) ||
    unitPrice * returnQuantity;

  // Filtered products list for selector modal
  const filteredProducts = useMemo(() => {
    if (!productSearchQuery.trim()) return catalog;
    const q = productSearchQuery.toLowerCase();
    return catalog.filter(
      (p) =>
        p.name?.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q),
    );
  }, [catalog, productSearchQuery]);

  // Mutation to process refund
  const refundMutation = useMutation({
    mutationFn: async () => {
      const pId = activeProduct?._id || activeProduct?.id || selectedProductId;
      const payload = {
        productId: pId,
        quantity: returnQuantity,
        refundAmount: totalCalculatedRefund,
        reason,
        notes: notes.trim(),
        paymentMethod: "Cash",
      };

      const res = await api.post("/api/sales/refund", payload);
      return res.data;
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product"] });
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["reports-summary"] });

      const refundRecord = data?.data || data?.refund || {};
      const refNumber =
        refundRecord.id || `REF-${Date.now().toString().slice(-6)}`;

      // Navigate to post-checkout confirmation / refund receipt screen
      router.replace({
        pathname: "/stock-success" as any,
        params: {
          type: "refund",
          transactionId: refNumber,
          productId:
            activeProduct?._id || activeProduct?.id || selectedProductId,
          productName,
          sku,
          quantity: String(returnQuantity),
          unitPrice: String(unitPrice),
          totalAmount: String(totalCalculatedRefund),
          paymentMethod: "Cash",
          reason,
          customerNote: notes.trim(),
          date: new Date().toISOString(),
        },
      });
    },
    onError: (err: any) => {
      const message =
        err?.response?.data?.message ||
        "Failed to process refund. Please check connection.";
      Alert.alert("Refund Failed", message);
    },
  });

  const handleSubmitRefund = () => {
    if (!activeProduct) {
      Alert.alert(
        "Missing Product",
        "Please select a product to process a refund.",
      );
      return;
    }
    if (returnQuantity <= 0) {
      Alert.alert(
        "Invalid Quantity",
        "Please enter at least 1 unit to return.",
      );
      return;
    }

    Alert.alert(
      "Confirm Refund",
      `Process refund of ₦${totalCalculatedRefund.toLocaleString()} for "${productName}" and return ${returnQuantity} unit(s) to stock?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Confirm", onPress: () => refundMutation.mutate() },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      {/* Top App Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#1800ad" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Process Refund / Return</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Selected Product Card with Change Trigger */}
        <TouchableOpacity
          style={styles.productCard}
          activeOpacity={0.8}
          onPress={() => setIsProductModalVisible(true)}
        >
          <Image source={{ uri: productImage }} style={styles.productImg} />
          <View style={styles.productInfo}>
            <Text style={styles.productName} numberOfLines={1}>
              {productName}
            </Text>
            <Text style={styles.skuText}>
              SKU: {sku} • ₦{unitPrice.toLocaleString()}
            </Text>
            <View style={styles.stockBadge}>
              <Text style={styles.stockText}>
                Current Stock: {currentStock} units
              </Text>
            </View>
          </View>
          <View style={styles.changeProductBtn}>
            <Feather name="refresh-cw" size={14} color="#FFFFFF" />
            <Text style={styles.changeProductText}>Change</Text>
          </View>
        </TouchableOpacity>

        {/* Quantity Stepper */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>Quantity to Return *</Text>
          <View style={styles.stepperContainer}>
            <TouchableOpacity
              style={styles.stepperBtn}
              onPress={() => setReturnQuantity((prev) => Math.max(1, prev - 1))}
            >
              <MaterialCommunityIcons name="minus" size={20} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.stepperValue}>{returnQuantity}</Text>
            <TouchableOpacity
              style={styles.stepperBtn}
              onPress={() => setReturnQuantity((prev) => prev + 1)}
            >
              <MaterialCommunityIcons name="plus" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Reason Dropdown */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>Reason for Return *</Text>
          <TouchableOpacity
            style={styles.dropdownInput}
            onPress={() => setIsReasonModalVisible(true)}
            activeOpacity={0.8}
          >
            <Text style={styles.dropdownValue}>{reason}</Text>
            <MaterialCommunityIcons
              name="chevron-down"
              size={22}
              color="#1800ad"
            />
          </TouchableOpacity>
        </View>

        {/* Refund Amount */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>Total Refund Amount (₦)</Text>
          <View style={styles.currencyInputWrap}>
            <Text style={styles.currencyPrefix}>₦</Text>
            <TextInput
              style={styles.currencyInput}
              keyboardType="numeric"
              placeholder={String(unitPrice * returnQuantity || "0.00")}
              placeholderTextColor="#94A3B8"
              value={refundAmountOverride}
              onChangeText={setRefundAmountOverride}
            />
          </View>
          <Text style={styles.hintText}>
            Default: ₦{(unitPrice * returnQuantity).toLocaleString()} (leave
            empty to use default price)
          </Text>
        </View>

        {/* Internal Notes */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>Notes (optional)</Text>
          <TextInput
            style={styles.noteInput}
            placeholder="e.g., Customer receipt #1042, batch issue"
            placeholderTextColor="#94A3B8"
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            value={notes}
            onChangeText={setNotes}
          />
        </View>

        {/* Action Notice */}
        <View style={styles.infoBanner}>
          <Feather
            name="info"
            size={18}
            color="#1800ad"
            style={{ marginTop: 2 }}
          />
          <Text style={styles.infoBannerText}>
            Confirming will add{" "}
            <Text style={{ fontWeight: "700" }}>+{returnQuantity} units</Text>{" "}
            back to "{productName}" and deduct{" "}
            <Text style={{ fontWeight: "700" }}>
              ₦{totalCalculatedRefund.toLocaleString()}
            </Text>{" "}
            from sales revenue.
          </Text>
        </View>

        {/* Confirm Button */}
        <TouchableOpacity
          style={[
            styles.confirmBtn,
            refundMutation.isPending && styles.confirmBtnDisabled,
          ]}
          onPress={handleSubmitRefund}
          disabled={refundMutation.isPending || !activeProduct}
          activeOpacity={0.85}
        >
          {refundMutation.isPending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.confirmBtnText}>
              Process Return (₦{totalCalculatedRefund.toLocaleString()})
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* 1. Reason Selection Modal */}
      <Modal
        visible={isReasonModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsReasonModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Return Reason</Text>
              <TouchableOpacity onPress={() => setIsReasonModalVisible(false)}>
                <MaterialCommunityIcons
                  name="close"
                  size={24}
                  color="#1800ad"
                />
              </TouchableOpacity>
            </View>

            <FlatList
              data={REFUND_REASONS}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.modalItemRow,
                    reason === item && styles.modalItemActive,
                  ]}
                  onPress={() => {
                    setReason(item);
                    setIsReasonModalVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      reason === item && styles.modalItemTextActive,
                    ]}
                  >
                    {item}
                  </Text>
                  {reason === item && (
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

      {/* 2. Product Selection Modal */}
      <Modal
        visible={isProductModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsProductModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalContent, { maxHeight: "75%" }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Product to Refund</Text>
              <TouchableOpacity onPress={() => setIsProductModalVisible(false)}>
                <MaterialCommunityIcons
                  name="close"
                  size={24}
                  color="#1800ad"
                />
              </TouchableOpacity>
            </View>

            {/* Search Input */}
            <View style={styles.searchBar}>
              <Ionicons name="search-outline" size={18} color="#64748B" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search product name or SKU..."
                placeholderTextColor="#94A3B8"
                value={productSearchQuery}
                onChangeText={setProductSearchQuery}
                clearButtonMode="while-editing"
              />
            </View>

            {isCatalogLoading ? (
              <ActivityIndicator
                size="small"
                color="#1800ad"
                style={{ marginVertical: 20 }}
              />
            ) : (
              <FlatList
                data={filteredProducts}
                keyExtractor={(item) =>
                  item._id || item.id || String(Math.random())
                }
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => {
                  const itemId = item._id || item.id || "";
                  const isSelected =
                    (activeProduct?._id || activeProduct?.id) === itemId;

                  return (
                    <TouchableOpacity
                      style={[
                        styles.productListItem,
                        isSelected && styles.productListItemActive,
                      ]}
                      onPress={() => {
                        setSelectedProductId(itemId);
                        setRefundAmountOverride("");
                        setIsProductModalVisible(false);
                      }}
                      activeOpacity={0.7}
                    >
                      <Image
                        source={{
                          uri:
                            item.images?.[0] ||
                            "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=150",
                        }}
                        style={styles.productListImg}
                      />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={styles.productListItemName}
                          numberOfLines={1}
                        >
                          {item.name}
                        </Text>
                        <Text style={styles.productListItemSku}>
                          {item.sku || "N/A"} • ₦
                          {(item.price || 0).toLocaleString()}
                        </Text>
                      </View>
                      <View style={{ alignItems: "flex-end", marginLeft: 8 }}>
                        <Text style={styles.productListItemStock}>
                          {item.quantity || 0} in stock
                        </Text>
                        {isSelected && (
                          <MaterialCommunityIcons
                            name="check-circle"
                            size={18}
                            color="#1800ad"
                            style={{ marginTop: 2 }}
                          />
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <View style={{ padding: 24, alignItems: "center" }}>
                    <Text style={{ fontSize: 13, color: "#64748B" }}>
                      No products found
                    </Text>
                  </View>
                }
              />
            )}
          </View>
        </View>
      </Modal>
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
  topBarTitle: { fontSize: 18, fontWeight: "800", color: "#1800ad" },
  scrollContent: { padding: 18, paddingBottom: 40 },
  productCard: {
    flexDirection: "row",
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#F8FAFC",
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    marginBottom: 20,
    alignItems: "center",
  },
  productImg: {
    width: 56,
    height: 56,
    borderRadius: 8,
    marginRight: 12,
    backgroundColor: "#E2E8F0",
  },
  productInfo: { flex: 1 },
  productName: { fontSize: 15, fontWeight: "800", color: "#1800ad" },
  skuText: { fontSize: 12, color: "#64748B", marginTop: 2 },
  stockBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#E2E8F0",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 6,
  },
  stockText: { fontSize: 11, fontWeight: "700", color: "#1800ad" },
  changeProductBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#1800ad",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    marginLeft: 8,
  },
  changeProductText: { fontSize: 12, fontWeight: "700", color: "#FFFFFF" },
  fieldSection: { marginBottom: 18 },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1800ad",
    marginBottom: 6,
  },
  stepperContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingHorizontal: 16,
    height: 52,
  },
  stepperBtn: {
    width: 36,
    height: 36,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#1800ad",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#1800ad",
  },
  stepperValue: { fontSize: 20, fontWeight: "800", color: "#1800ad" },
  dropdownInput: {
    height: 48,
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    backgroundColor: "#F1F5F9",
   
  },
  dropdownValue: { fontSize: 14, color: "#1800ad", fontWeight: "500" },
  currencyInputWrap: {
    height: 48,
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    
  },
  currencyPrefix: {
    fontSize: 14,
    color: "#1800ad",
    fontWeight: "600",
    marginRight: 6,
  },
  currencyInput: { flex: 1, height: "100%", fontSize: 14, color: "#1800ad" },
  hintText: { fontSize: 11, color: "#64748B", marginTop: 4 },
  noteInput: {
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: "#1800ad",
    minHeight: 70,
  },
  infoBanner: {
    flexDirection: "row",
    backgroundColor: "#EFF6FF",
    borderRadius: 8,
    padding: 12,
    gap: 10,
    marginBottom: 20,
    alignItems: "flex-start",
  },
  infoBannerText: { flex: 1, fontSize: 13, lineHeight: 18, color: "#1E40AF" },
  confirmBtn: {
    backgroundColor: "#1800ad",
    height: 52,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  confirmBtnDisabled: { opacity: 0.6 },
  confirmBtnText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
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
  modalTitle: { fontSize: 18, fontWeight: "700", color: "#1800ad" },
  modalItemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F8FAFC",
  },
  modalItemActive: { backgroundColor: "#EFF6FF", borderRadius: 8 },
  modalItemText: { fontSize: 14, color: "#334155" },
  modalItemTextActive: { color: "#1800ad", fontWeight: "700" },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F1F5F9",
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 12,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: "#1800ad" },
  productListItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  productListItemActive: {
    backgroundColor: "#F0F9FF",
    borderRadius: 8,
    paddingHorizontal: 6,
  },
  productListImg: {
    width: 40,
    height: 40,
    borderRadius: 6,
    marginRight: 10,
    backgroundColor: "#E2E8F0",
  },
  productListItemName: { fontSize: 14, fontWeight: "700", color: "#1800ad" },
  productListItemSku: { fontSize: 12, color: "#64748B", marginTop: 2 },
  productListItemStock: { fontSize: 12, fontWeight: "600", color: "#1800ad" },
});
