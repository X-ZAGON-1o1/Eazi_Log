import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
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

const SUPPLIERS = [
  "ABC Pharm",
  "Emzor Pharma",
  "Fidson Healthcare",
  "May & Baker",
];

export default function StockAdjustScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams();

  // Mode: "in" for Add Stock, "out" for Remove Stock
  const initialMode = (params.type as string) === "out" ? "out" : "in";
  const [adjustmentType, setAdjustmentType] = useState<"in" | "out">(
    initialMode,
  );

  // Resolve Product ID
  const resolvedProductId =
    (params.productId as string) ||
    (params.id as string) ||
    (params._id as string) ||
    "";

  // Fetch live product details with extended staleTime to prevent lagging network re-fetches on open
  const { data: serverProduct } = useQuery({
    queryKey: ["product", resolvedProductId],
    queryFn: async () => {
      if (!resolvedProductId) return null;
      const res = await api.get(`/api/products/${resolvedProductId}`);
      return res.data?.data || res.data?.product || res.data;
    },
    enabled: Boolean(resolvedProductId),
    staleTime: 1000 * 60 * 5, // Cached for 5 minutes to ensure instant screen load
  });

  const productName =
    serverProduct?.name || (params.name as string) || "Product";
  const sku = serverProduct?.sku || (params.sku as string) || "N/A";
  const dosageForm = serverProduct?.form || (params.form as string) || "Item";
  const initialStock = Number(
    serverProduct?.quantity ?? serverProduct?.stock ?? params.currentStock ?? 0,
  );
  const productImage =
    (serverProduct?.images && serverProduct.images.length > 0
      ? serverProduct.images[0]
      : null) ||
    (params.imageUrl as string) ||
    "null";

  const [quantityToAdjust, setQuantityToAdjust] = useState(0);
  const [unitCost, setUnitCost] = useState(
    String(serverProduct?.costPrice || ""),
  );
  const [selectedSupplier, setSelectedSupplier] = useState(
    serverProduct?.supplier || "ABC Pharm",
  );
  const [note, setNote] = useState("");
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);

  // Projected new stock calculation based strictly on adjustmentType
  const newStockQuantity =
    adjustmentType === "out"
      ? Math.max(0, initialStock - (quantityToAdjust || 0))
      : initialStock + (quantityToAdjust || 0);

  const handleDecrement = () => {
    if (quantityToAdjust > 0) {
      setQuantityToAdjust((prev) => prev - 1);
    }
  };

  const handleIncrement = () => {
    setQuantityToAdjust((prev) => prev + 1);
  };

  // Stock Adjustment Mutation
  const adjustMutation = useMutation({
    mutationFn: async () => {
      const deltaQty = Math.max(1, parseInt(String(quantityToAdjust), 10) || 1);

      const payload = {
        productId: resolvedProductId,
        type: adjustmentType, // "in" or "out"
        quantity: deltaQty,
        reason:
          note.trim() ||
          (adjustmentType === "out"
            ? "Manual stock removal"
            : "Restock shipment"),
        unitCost:
          adjustmentType === "in" ? Number(unitCost) || undefined : undefined,
        supplier: adjustmentType === "in" ? selectedSupplier : undefined,
      };

      const res = await api.post("/api/inventory/adjust", payload);
      return res.data;
    },
    onSuccess: (data: any) => {
      // Invalidate queries so inventory lists and dashboards update immediately
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({
        queryKey: ["product", resolvedProductId],
      });
      queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] });
      queryClient.invalidateQueries({ queryKey: ["reports-summary"] });

      const deltaQty = Math.max(1, parseInt(String(quantityToAdjust), 10) || 1);
      const updatedStock =
        data?.newStock ??
        (adjustmentType === "in"
          ? initialStock + deltaQty
          : Math.max(0, initialStock - deltaQty));

      if (adjustmentType === "in") {
        router.replace({
          pathname: "/stock-success" as any,
          params: {
            name: productName,
            sku,
            form: dosageForm,
            previousStock: initialStock,
            addedQuantity: deltaQty,
            newStock: updatedStock,
          },
        });
      } else {
        Alert.alert(
          "Stock Deducted",
          `${deltaQty} unit(s) removed. Current stock is now ${updatedStock}.`,
          [{ text: "OK", onPress: () => router.back() }],
        );
      }
    },
    onError: (err: any) => {
      Alert.alert(
        "Adjustment Failed",
        err?.response?.data?.message ||
          err?.message ||
          "Failed to adjust stock.",
      );
    },
  });

  const handleConfirm = () => {
    if (!resolvedProductId) {
      Alert.alert(
        "Missing Product",
        "Unable to resolve product ID for this adjustment.",
      );
      return;
    }
    if (quantityToAdjust <= 0) {
      Alert.alert(
        "Invalid Quantity",
        "Please specify a quantity greater than 0.",
      );
      return;
    }
    if (adjustmentType === "out" && quantityToAdjust > initialStock) {
      Alert.alert(
        "Stock Underflow",
        `Cannot remove ${quantityToAdjust} units. Current stock is only ${initialStock}.`,
      );
      return;
    }
    adjustMutation.mutate();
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

        <Text style={styles.headerTitle}>Adjust Stock</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Product Identity Header */}
        <View style={styles.productHeader}>
          <View style={styles.imageBox}>
            <Image source={{ uri: productImage }} style={styles.productImg} />
          </View>
          <View style={styles.productHeaderText}>
            <Text style={styles.productNameText}>{productName}</Text>
            <Text style={styles.currentStockText}>
              Current stock:{" "}
              <Text style={styles.boldStock}>{initialStock}</Text> units
            </Text>
          </View>
        </View>

        {/* Adjustment Type Switcher (Add vs. Remove) */}
        <View style={styles.segmentedControl}>
          <TouchableOpacity
            style={[
              styles.segmentBtn,
              adjustmentType === "in" && styles.segmentBtnActive,
            ]}
            onPress={() => setAdjustmentType("in")}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="plus-circle-outline"
              size={16}
              color={adjustmentType === "in" ? "#FFFFFF" : "#1800ad"}
            />
            <Text
              style={[
                styles.segmentText,
                adjustmentType === "in" && styles.segmentTextActive,
              ]}
            >
              Add Stock
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.segmentBtn,
              adjustmentType === "out" && styles.segmentBtnActive,
            ]}
            onPress={() => setAdjustmentType("out")}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="minus-circle-outline"
              size={16}
              color={adjustmentType === "out" ? "#FFFFFF" : "#1800ad"}
            />
            <Text
              style={[
                styles.segmentText,
                adjustmentType === "out" && styles.segmentTextActive,
              ]}
            >
              Remove Stock
            </Text>
          </TouchableOpacity>
        </View>

        {/* View Product Details Shortcut */}
        <TouchableOpacity
          style={styles.viewInventoryBtn}
          activeOpacity={0.7}
          onPress={() =>
            router.push({
              pathname: "/product-details" as any,
              params: {
                id: resolvedProductId,
                productId: resolvedProductId,
                name: productName,
                currentStock: initialStock,
                sku,
                dosageForm,
                imageUrl: productImage,
              },
            })
          }
        >
          <Ionicons name="eye-outline" size={16} color="#1800ad" />
          <Text style={styles.viewInventoryText}>View Product Details</Text>
        </TouchableOpacity>

        {/* Quantity Stepper */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>
            {adjustmentType === "out"
              ? "Quantity to remove *"
              : "Quantity to add *"}
          </Text>
          <View style={styles.stepperContainer}>
            <TextInput
              style={styles.stepperValueText}
              keyboardType="number-pad"
              value={String(quantityToAdjust)}
              onChangeText={(val) => {
                const parsed = parseInt(val.replace(/[^0-9]/g, ""), 10);
                setQuantityToAdjust(isNaN(parsed) ? 0 : parsed);
              }}
            />
            <View style={styles.stepperControls}>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={handleDecrement}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons
                  name="minus"
                  size={18}
                  color="#1800ad"
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={handleIncrement}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons name="plus" size={18} color="#1800ad" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Unit Cost (Add Stock only) */}
        {adjustmentType === "in" && (
          <View style={styles.fieldSection}>
            <Text style={styles.fieldLabel}>Unit Cost Price (Optional)</Text>
            <View style={styles.currencyInputWrap}>
              <Text style={styles.currencyPrefix}>₦</Text>
              <TextInput
                style={styles.currencyInput}
                placeholder="Enter cost price"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                value={unitCost}
                onChangeText={setUnitCost}
              />
            </View>
          </View>
        )}

        {/* Supplier (Add Stock only) - Linked to Supplier Modal */}
        {adjustmentType === "in" && (
          <View style={styles.fieldSection}>
            <Text style={styles.fieldLabel}>Supplier (Optional)</Text>
            <TouchableOpacity
              style={styles.dropdownInput}
              activeOpacity={0.8}
              onPress={() => setIsSupplierModalOpen(true)}
            >
              <Text style={styles.dropdownValue}>{selectedSupplier}</Text>
              <MaterialCommunityIcons
                name="chevron-down"
                size={20}
                color="#64748B"
              />
            </TouchableOpacity>
          </View>
        )}

        {/* Note / Reason */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>
            {adjustmentType === "out"
              ? "Reason for Removal *"
              : "Note / Shipment Ref (Optional)"}
          </Text>
          <TextInput
            style={styles.noteInput}
            placeholder={
              adjustmentType === "out"
                ? "e.g. Damaged bottles, expired stock, inventory write-off"
                : "e.g. Restock shipment from depot, PO #10842"
            }
            placeholderTextColor="#94A3B8"
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            value={note}
            onChangeText={setNote}
          />
        </View>

        {/* Projected New Stock Banner */}
        <View style={styles.infoBanner}>
          <Ionicons
            name="information-circle-outline"
            size={24}
            color="#1800ad"
          />
          <View style={styles.infoBannerContent}>
            <Text style={styles.infoBannerTitle}>Projected New Stock</Text>
            <Text style={styles.infoBannerValue}>{newStockQuantity} units</Text>
          </View>
        </View>

        {/* Action Button */}
        <TouchableOpacity
          style={[
            styles.confirmBtn,
            adjustmentType === "out" && styles.confirmBtnRemove,
            adjustMutation.isPending && styles.confirmBtnDisabled,
          ]}
          onPress={handleConfirm}
          disabled={adjustMutation.isPending}
          activeOpacity={0.85}
        >
          {adjustMutation.isPending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.confirmBtnText}>
              {adjustmentType === "out" ? "Confirm Removal" : "Confirm Restock"}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* Supplier Modal */}
      <Modal
        visible={isSupplierModalOpen}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setIsSupplierModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Supplier</Text>
              <TouchableOpacity onPress={() => setIsSupplierModalOpen(false)}>
                <MaterialCommunityIcons
                  name="close"
                  size={24}
                  color="#1800ad"
                />
              </TouchableOpacity>
            </View>
            <FlatList
              data={SUPPLIERS}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.modalItemRow,
                    selectedSupplier === item && styles.modalItemActive,
                  ]}
                  onPress={() => {
                    setSelectedSupplier(item);
                    setIsSupplierModalOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      selectedSupplier === item && styles.modalItemTextActive,
                    ]}
                  >
                    {item}
                  </Text>
                  {selectedSupplier === item && (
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
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  iconBtn: { padding: 2 },
  headerTitle: { fontSize: 18, fontWeight: "800", color: "#1800ad" },
  scrollContent: { padding: 18, paddingBottom: 40 },
  productHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
  },
  imageBox: {
    width: 64,
    height: 64,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
    marginRight: 14,
    backgroundColor: "#F8FAFC",
  },
  productImg: { width: "100%", height: "100%" },
  productHeaderText: { flex: 1 },
  productNameText: {
    fontSize: 17,
    fontWeight: "800",
    color: "#1800ad",
    letterSpacing: -0.3,
  },
  currentStockText: { fontSize: 13, color: "#64748B", marginTop: 3 },
  boldStock: { fontWeight: "800", color: "#1800ad" },
  segmentedControl: {
    flexDirection: "row",
    backgroundColor: "#F1F5F9",
    borderRadius: 10,
    padding: 4,
    marginBottom: 16,
    gap: 6,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
  },
  segmentBtnActive: {
    backgroundColor: "#1800ad",
  },
  segmentText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1800ad",
  },
  segmentTextActive: {
    color: "#FFFFFF",
  },
  viewInventoryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingVertical: 10,
    marginBottom: 18,
  },
  viewInventoryText: { fontSize: 13, fontWeight: "700", color: "#1800ad" },
  fieldSection: { marginBottom: 16 },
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
    height: 56,
  },
  stepperValueText: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1800ad",
    flex: 1,
  },
  stepperControls: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepperBtn: {
    width: 32,
    height: 32,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    justifyContent: "center",
    alignItems: "center",
  },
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
    color: "#64748B",
    fontWeight: "600",
    marginRight: 6,
  },
  currencyInput: { flex: 1, height: "100%", fontSize: 14, color: "#0F172A" },
  dropdownInput: {
    height: 48,
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    backgroundColor: "#FFFFFF",
  },
  dropdownValue: { fontSize: 14, color: "#0F172A", fontWeight: "500" },
  noteInput: {
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: "#0F172A",
    minHeight: 70,
  },
  infoBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#DBEAFE",
    borderRadius: 10,
    padding: 14,
    gap: 12,
    marginBottom: 18,
  },
  infoBannerContent: { flex: 1 },
  infoBannerTitle: { fontSize: 12, fontWeight: "700", color: "#1E40AF" },
  infoBannerValue: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1800ad",
    marginTop: 2,
  },
  confirmBtn: {
    backgroundColor: "#1800ad",
    height: 50,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  confirmBtnRemove: {
    backgroundColor: "#DC2626",
  },
  confirmBtnDisabled: { opacity: 0.6 },
  confirmBtnText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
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
    maxHeight: "50%",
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
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F8FAFC",
  },
  modalItemActive: { backgroundColor: "#EFF6FF", borderRadius: 8 },
  modalItemText: { fontSize: 15, color: "#334155" },
  modalItemTextActive: { color: "#1800ad", fontWeight: "700" },
});
