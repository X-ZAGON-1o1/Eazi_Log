import React, { useState, useMemo } from "react";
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
import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { api } from "../services/api";

type ActionTab = "Record Sale" | "Adjust Stock" | "Edit Product";

interface Product {
  _id: string;
  id?: string;
  name: string;
  sku?: string;
  price?: number;
  costPrice?: number;
  quantity?: number;
  form?: string;
  dosageForm?: string;
  images?: string[];
}

const PAYMENT_METHODS = [
  "Cash",
  "Bank Transfer",
  "POS / Card",
  "Credit / Pay Later",
];

export default function SalesEntryScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams();

  const initialId =
    (params.productId as string) ||
    (params.id as string) ||
    (params._id as string) ||
    "";

  // 1. Fetch entire product catalog to enable item switching
  const { data: catalog = [], isLoading: isCatalogLoading } = useQuery<Product[]>({
    queryKey: ["products"],
    queryFn: async () => {
      const res = await api.get("/api/products");
      const raw = res.data?.data || res.data?.products || res.data;
      return Array.isArray(raw) ? raw : [];
    },
    staleTime: 1000 * 20,
  });

  const [selectedProductId, setSelectedProductId] = useState<string>(initialId);

  // 2. Fetch fresh single product details
  const activeId = selectedProductId || initialId;
  const { data: serverProduct } = useQuery({
    queryKey: ["product", activeId],
    queryFn: async () => {
      if (!activeId) return null;
      const res = await api.get(`/api/products/${activeId}`);
      return res.data?.data || res.data?.product || res.data;
    },
    enabled: Boolean(activeId),
    staleTime: 1000 * 20,
  });

  // Resolve active product object
  const activeProduct = useMemo(() => {
    if (activeId) {
      const foundInCatalog = catalog.find((p) => (p._id || p.id) === activeId);
      if (foundInCatalog) return { ...foundInCatalog, ...serverProduct };
      if (serverProduct) return serverProduct;
    }
    if (catalog.length > 0) return catalog[0];
    return null;
  }, [catalog, activeId, serverProduct]);

  const currentProductId = activeProduct?._id || activeProduct?.id || activeId;
  const productName = activeProduct?.name || (params.name as string) || "Select Product";
  const dosageForm =
    activeProduct?.form ||
    activeProduct?.dosageForm ||
    (params.dosageForm as string) ||
    (params.form as string) ||
    "Item";
  const sku = activeProduct?.sku || (params.sku as string) || "N/A";
  const currentStock = Number(activeProduct?.quantity ?? params.currentStock ?? params.quantity ?? 0);
  const costPrice = Number(activeProduct?.costPrice ?? params.costPrice ?? 0);
  const initialSellingPriceNum = Number(activeProduct?.price ?? params.sellingPrice ?? 0);

  const productImage =
    (activeProduct?.images && activeProduct.images.length > 0
      ? activeProduct.images[0]
      : null) ||
    (params.imageUrl as string) ||
    "null";

  // Form states
  const [activeTab, setActiveTab] = useState<ActionTab>("Record Sale");
  const [quantitySold, setQuantitySold] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [unitPrice, setUnitPrice] = useState("");
  const [note, setNote] = useState("");

  // Modals state
  const [isPaymentModalVisible, setIsPaymentModalVisible] = useState(false);
  const [isProductModalVisible, setIsProductModalVisible] = useState(false);
  const [productSearchQuery, setProductSearchQuery] = useState("");

  const effectivePrice =
    parseFloat(unitPrice.replace(/,/g, "")) || initialSellingPriceNum;

  const filteredProducts = useMemo(() => {
    if (!productSearchQuery.trim()) return catalog;
    const q = productSearchQuery.toLowerCase();
    return catalog.filter(
      (p) =>
        p.name?.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q)
    );
  }, [catalog, productSearchQuery]);

  const handleDecrement = () => {
    if (quantitySold > 1) {
      setQuantitySold((prev) => prev - 1);
    }
  };

  const handleIncrement = () => {
    if (quantitySold < currentStock) {
      setQuantitySold((prev) => prev + 1);
    } else {
      Alert.alert("Stock Limit", `Only ${currentStock} units available in stock.`);
    }
  };

  // Submit sale mutation
  const recordSaleMutation = useMutation({
    mutationFn: async () => {
      const priceNum = effectivePrice;
      const totalAmount = priceNum * quantitySold;
      const remainingStock = Math.max(0, currentStock - quantitySold);

      const payload = {
        productId: currentProductId,
        product: currentProductId,
        items: [
          {
            product: currentProductId,
            productId: currentProductId,
            quantity: quantitySold,
            price: priceNum,
            unitPrice: priceNum,
            subtotal: totalAmount,
          },
        ],
        quantity: quantitySold,
        unitPrice: priceNum,
        price: priceNum,
        totalAmount,
        paymentMethod: paymentMethod === "POS / Card" ? "POS" : paymentMethod,
        notes: note.trim() || undefined,
        note: note.trim() || undefined,
        type: "Sale",
      };

      try {
        const res = await api.post("/api/sales", payload);
        return res.data;
      } catch (err: any) {
        const updateRes = await api.put(`/api/products/${currentProductId}`, {
          quantity: remainingStock,
        });
        return updateRes.data;
      }
    },
   onSuccess: (data: any) => {
      // Invalidate caches
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product", currentProductId] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["reports-summary"] });

      const saleRecord = data?.data || data?.sale || {};
      const refNumber = saleRecord.id || `TX-${Date.now().toString().slice(-6)}`;
      const priceNum = effectivePrice;
      const totalAmount = priceNum * quantitySold;

      // Navigate to post-checkout confirmation receipt screen
      router.replace({
        pathname: "/stock-success" as any,
        params: {
          transactionId: refNumber,
          productId: currentProductId,
          productName,
          sku,
          quantity: String(quantitySold),
          unitPrice: String(priceNum),
          totalAmount: String(totalAmount),
          paymentMethod,
          customerNote: note.trim() || "",
          date: new Date().toISOString(),
        },
      });
    },
    onError: (err: any) => {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Failed to record the sale. Please check your network and stock levels.";
      Alert.alert("Transaction Failed", message);
    },
  });

  const handleConfirmSale = () => {
    if (!currentProductId) {
      Alert.alert("Missing Product", "Please select a product for this transaction.");
      return;
    }
    if (currentStock <= 0) {
      Alert.alert("Out of Stock", "This item is currently out of stock.");
      return;
    }
    if (quantitySold <= 0) {
      Alert.alert("Invalid Quantity", "Please enter a valid quantity.");
      return;
    }
    if (quantitySold > currentStock) {
      Alert.alert("Insufficient Stock", `You only have ${currentStock} units available.`);
      return;
    }

    recordSaleMutation.mutate();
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

        <Text style={styles.headerTitle}>Record Sales</Text>

        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Product Identity Header with Change Action */}
        <TouchableOpacity
          style={styles.productHeader}
          activeOpacity={0.8}
          onPress={() => setIsProductModalVisible(true)}
        >
          <View style={styles.imageBox}>
            <Image source={{ uri: productImage }} style={styles.productImg} />
          </View>
          <View style={styles.productHeaderText}>
            <Text style={styles.productNameText} numberOfLines={1}>
              {productName}
            </Text>
            <Text style={styles.dosageText}>{dosageForm}</Text>
            <View style={styles.skuBadge}>
              <Text style={styles.skuText}>{sku}</Text>
            </View>
          </View>
          <View style={styles.changeProductBtn}>
            <Feather name="refresh-cw" size={13} color="#FFFFFF" />
            <Text style={styles.changeProductBtnText}>Change</Text>
          </View>
        </TouchableOpacity>

        {/* Action Navigation Tabs */}
        <View style={styles.actionGrid}>
          <TouchableOpacity
            style={[
              styles.actionBtn,
              activeTab === "Adjust Stock" && styles.actionBtnActive,
            ]}
            onPress={() => {
              setActiveTab("Adjust Stock");
              router.push({
                pathname: "/stock-adjust" as any,
                params: {
                  productId: currentProductId,
                  id: currentProductId,
                  name: productName,
                  currentStock: String(currentStock),
                  sku,
                  imageUrl: productImage,
                },
              });
            }}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="tune-variant"
              size={14}
              color={activeTab === "Adjust Stock" ? "#FFFFFF" : "#FFFFFF"}
            />
            <Text
              style={[
                styles.actionBtnText,
                activeTab === "Adjust Stock" && styles.actionBtnTextActive,
              ]}
            >
              Adjust Stock
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionBtn,
              activeTab === "Edit Product" && styles.actionBtnActive,
            ]}
            onPress={() => {
              setActiveTab("Edit Product");
              router.push({
                pathname: "/add-product" as any,
                params: {
                  editMode: "true",
                  productId: currentProductId,
                  name: productName,
                  sku,
                  price: String(initialSellingPriceNum),
                  costPrice: String(costPrice),
                  quantity: String(currentStock),
                },
              });
            }}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="pencil-outline"
              size={14}
              color={activeTab === "Edit Product" ? "#FFFFFF" : "#FFFFFF"}
            />
            <Text
              style={[
                styles.actionBtnText,
                activeTab === "Edit Product" && styles.actionBtnTextActive,
              ]}
            >
              Edit Product
            </Text>
          </TouchableOpacity>
        </View>

        {/* View Details Button */}
        <TouchableOpacity
          style={styles.viewProductDetailsBtn}
          activeOpacity={0.7}
          onPress={() =>
            router.push({
              pathname: "/product-details" as any,
              params: {
                id: currentProductId,
                productId: currentProductId,
                name: productName,
                currentStock,
                sku,
                dosageForm,
                sellingPrice: initialSellingPriceNum,
                costPrice,
                imageUrl: productImage,
              },
            })
          }
        >
          <MaterialCommunityIcons name="list-box-outline" size={16} color="#FFFFFF" />
          <Text style={styles.viewProductDetails}>Product Details</Text>
        </TouchableOpacity>

        {/* 3-Column Metrics Card */}
        <View style={styles.metricsBox}>
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Current stock</Text>
            <Text style={styles.metricValue}>{currentStock} units</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Selling Price</Text>
            <Text style={styles.metricValue}>
              ₦{initialSellingPriceNum.toLocaleString()}
            </Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Cost price</Text>
            <Text style={styles.metricValue}>
              {costPrice > 0 ? `₦${costPrice.toLocaleString()}` : "—"}
            </Text>
          </View>
        </View>

        {/* Quantity Sold with Stepper */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>Quantity sold *</Text>
          <View style={styles.stepperContainer}>
            <TextInput
              style={styles.stepperValueText}
              keyboardType="number-pad"
              value={String(quantitySold)}
              onChangeText={(val) => {
                const parsed = parseInt(val.replace(/[^0-9]/g, ""), 10);
                if (!val) {
                  setQuantitySold(0);
                } else if (!isNaN(parsed)) {
                  setQuantitySold(Math.min(parsed, currentStock || 1));
                }
              }}
            />
            <View style={styles.stepperControls}>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={handleDecrement}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons name="minus" size={18} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={handleIncrement}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons name="plus" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Payment Method Dropdown */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>Payment method</Text>
          <TouchableOpacity
            style={styles.dropdownInput}
            onPress={() => setIsPaymentModalVisible(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.dropdownValue}>{paymentMethod}</Text>
            <MaterialCommunityIcons name="chevron-down" size={22} color="#1800ad" />
          </TouchableOpacity>
        </View>

        {/* Unit Price (Optional override) */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>Unit price (Optional override)</Text>
          <View style={styles.currencyInputWrap}>
            <Text style={styles.currencyPrefix}>₦</Text>
            <TextInput
              style={styles.currencyInput}
              placeholder={String(initialSellingPriceNum || "0.00")}
              placeholderTextColor="#94A3B8"
              keyboardType="numeric"
              value={unitPrice}
              onChangeText={setUnitPrice}
            />
          </View>
        </View>

        {/* Note (optional) */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>Note (optional)</Text>
          <TextInput
            style={styles.noteInput}
            placeholder="e.g. Customer purchase, counter order"
            placeholderTextColor="#94A3B8"
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            value={note}
            onChangeText={setNote}
          />
        </View>

        {/* Informational Callout */}
        <View style={styles.infoBanner}>
          <MaterialCommunityIcons
            name="information-outline"
            size={22}
            color="#1800ad"
            style={{ marginTop: 2 }}
          />
          <Text style={styles.infoBannerText}>
            After confirming, the stock will be deducted from your inventory and recorded under your sales activity ledger.
          </Text>
        </View>

        {/* Confirm Sale Action Button */}
        <TouchableOpacity
          style={[
            styles.confirmBtn,
            (recordSaleMutation.isPending || currentStock <= 0) && styles.confirmBtnDisabled,
          ]}
          onPress={handleConfirmSale}
          disabled={recordSaleMutation.isPending || currentStock <= 0}
          activeOpacity={0.85}
        >
          {recordSaleMutation.isPending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.confirmBtnText}>
              {currentStock <= 0
                ? "Out of Stock"
                : `Confirm Sale (₦${(effectivePrice * quantitySold).toLocaleString()})`}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* Payment Method Selection Modal */}
      <Modal
        visible={isPaymentModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setIsPaymentModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Payment Method</Text>
              <TouchableOpacity onPress={() => setIsPaymentModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color="#1800ad" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={PAYMENT_METHODS}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.modalItemRow,
                    paymentMethod === item && styles.modalItemActive,
                  ]}
                  onPress={() => {
                    setPaymentMethod(item);
                    setIsPaymentModalVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      paymentMethod === item && styles.modalItemTextActive,
                    ]}
                  >
                    {item}
                  </Text>
                  {paymentMethod === item && (
                    <MaterialCommunityIcons name="check" size={20} color="#0F3764" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Product Selection Modal */}
      <Modal
        visible={isProductModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setIsProductModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalContent, { maxHeight: "75%" }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Product to Sell</Text>
              <TouchableOpacity onPress={() => setIsProductModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color="#1800ad" />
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
              <ActivityIndicator size="small" color="#1800ad" style={{ marginVertical: 20 }} />
            ) : (
              <FlatList
                data={filteredProducts}
                keyExtractor={(item) => item._id || item.id || String(Math.random())}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => {
                  const itemId = item._id || item.id || "";
                  const isSelected = currentProductId === itemId;
                  const itemStock = Number(item.quantity ?? 0);

                  return (
                    <TouchableOpacity
                      style={[
                        styles.productListItem,
                        isSelected && styles.productListItemActive,
                      ]}
                      onPress={() => {
                        setSelectedProductId(itemId);
                        setUnitPrice("");
                        setQuantitySold(1);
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
                        <Text style={styles.productListItemName} numberOfLines={1}>
                          {item.name}
                        </Text>
                        <Text style={styles.productListItemSku}>
                          {item.sku || "N/A"} • ₦{(item.price || 0).toLocaleString()}
                        </Text>
                      </View>
                      <View style={{ alignItems: "flex-end", marginLeft: 8 }}>
                        <Text
                          style={[
                            styles.productListItemStock,
                            itemStock <= 0 && { color: "#DC2626" },
                          ]}
                        >
                          {itemStock > 0 ? `${itemStock} in stock` : "Out of stock"}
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
                      No matching products found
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
    padding: 18,
    paddingBottom: 40,
  },
  productHeader: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  imageBox: {
    width: 60,
    height: 60,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
    marginRight: 12,
    backgroundColor: "#FFFFFF",
  },
  productImg: {
    width: "100%",
    height: "100%",
  },
  productHeaderText: {
    flex: 1,
  },
  productNameText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1800ad",
    letterSpacing: -0.3,
  },
  dosageText: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  skuBadge: {
    backgroundColor: "#EDF2F7",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: "flex-start",
    marginTop: 4,
  },
  skuText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1800ad",
  },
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
  changeProductBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  actionGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 12,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 15,
    paddingHorizontal: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#1800ad",
  },
  actionBtnActive: {
    backgroundColor: "#1800ad",
  },
  actionBtnText: {
    fontSize: 15,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  actionBtnTextActive: {
    color: "#FFFFFF",
  },
  viewProductDetailsBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingVertical: 15,
    marginBottom: 16,
    backgroundColor: "#1800ad",
  },
  viewProductDetails: {
    fontSize: 15,
    fontWeight: "900",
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
    paddingHorizontal: 12,
    marginBottom: 20,
    backgroundColor: "#F1F5F9",
  },
  metricItem: {
    flex: 1,
    alignItems: "center",
  },
  metricLabel: {
    fontSize: 11,
    color: "#64748B",
    marginBottom: 4,
    textAlign: "center",
  },
  metricValue: {
    fontSize: 15,
    fontWeight: "800",
    color: "#1800ad",
    textAlign: "center",
  },
  metricDivider: {
    width: 1,
    height: 32,
    backgroundColor: "#E2E8F0",
  },
  fieldSection: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "600",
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
    height: 60,
  },
  stepperValueText: {
    fontSize: 26,
    fontWeight: "800",
    color: "#1800ad",
    flex: 1,
  },
  stepperControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    color:"#1800ad",
  },
  stepperBtn: {
    width: 32,
    height: 32,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#1800ad",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor:"#1800ad",
    
    
  },
  dropdownInput: {
    height: 48,
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
  },
  dropdownValue: {
    fontSize: 14,
    color: "#1800ad",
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
    color: "#1800ad",
    fontWeight: "600",
    marginRight: 6,
  },
  currencyInput: {
    flex: 1,
    height: "100%",
    fontSize: 14,
    color: "#1800ad",
  },
  noteInput: {
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: "#1800ad",
    minHeight: 76,
  },
  infoBanner: {
    flexDirection: "row",
    backgroundColor: "#EDF2F7",
    borderRadius: 10,
    padding: 14,
    gap: 10,
    marginBottom: 20,
    alignItems: "flex-start",
  },
  infoBannerText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: "#1800ad",
    fontWeight: "500",
  },
  confirmBtn: {
    backgroundColor: "#1800ad",
    height: 52,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  confirmBtnDisabled: {
    opacity: 0.5,
  },
  confirmBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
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
    paddingHorizontal: 8,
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
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#1800ad",
  },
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
  productListItemName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1800ad",
  },
  productListItemSku: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  productListItemStock: {
    fontSize: 12,
    fontWeight: "600",
    color: "#1800ad",
  },
});