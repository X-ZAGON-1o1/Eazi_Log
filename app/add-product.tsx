import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import DropdownPicker from "../components/DropdownPicker";
import { api } from "../services/api";

export default function AddProductScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams();

  // Mode resolution
  const isEditMode = params.editMode === "true";
  const resolvedProductId =
    (params.productId as string) ||
    (params.id as string) ||
    (params._id as string) ||
    "";

  // Dropdown categories and suppliers
  const [categories, setCategories] = useState([
    "Grocery",
    "Fashion",
    "Edibles",
    "Cosmetics & Beauty",
    "Meds & Drugs",
    "Computers & Electronics",
    "Stationary",
  ]);
  const [selectedCategory, setSelectedCategory] = useState("Grocery");

  const [suppliers, setSuppliers] = useState([
    "M & B",
    "Coca-cola",
    "Dangote Foods",
    "Yale",
    "Nestle",
  ]);
  const [selectedSupplier, setSelectedSupplier] = useState("");

  // Accordion collapsed/expanded states
  const [section1Open, setSection1Open] = useState(true);
  const [section2Open, setSection2Open] = useState(true);
  const [section3Open, setSection3Open] = useState(true);

  // Form State
  const [productImage, setProductImage] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [reorderLevel, setReorderLevel] = useState("5");
  const [formType, setFormType] = useState("Tablet");
  const [batchNumber, setBatchNumber] = useState("BCHN1124");

  // Calendar / Expiry Date State
  const [expiryDate, setExpiryDate] = useState<Date | null>(null);
  const [isCalendarVisible, setIsCalendarVisible] = useState(false);
  const [calendarViewDate, setCalendarViewDate] = useState(new Date());

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch product data if in Edit Mode
  const { data: existingProduct, isLoading: isLoadingExisting } = useQuery({
    queryKey: ["product", resolvedProductId],
    queryFn: async () => {
      if (!resolvedProductId) return null;
      const res = await api.get(`/api/products/${resolvedProductId}`);
      return res.data?.data || res.data?.product || res.data;
    },
    enabled: Boolean(isEditMode && resolvedProductId),
  });

  // Prepopulate form when product data arrives in Edit Mode
  useEffect(() => {
    if (existingProduct) {
      setName(existingProduct.name || "");
      setSku(existingProduct.sku || "");
      setSellingPrice(
        existingProduct.price !== undefined
          ? String(existingProduct.price)
          : "",
      );
      setCostPrice(
        existingProduct.costPrice !== undefined
          ? String(existingProduct.costPrice)
          : "",
      );
      setQuantity(
        existingProduct.quantity !== undefined
          ? String(existingProduct.quantity)
          : "",
      );
      setReorderLevel(
        existingProduct.reorderLevel !== undefined
          ? String(existingProduct.reorderLevel)
          : "5",
      );
      if (existingProduct.category) {
        if (!categories.includes(existingProduct.category)) {
          setCategories((prev) => [...prev, existingProduct.category]);
        }
        setSelectedCategory(existingProduct.category);
      }
      if (existingProduct.supplier) {
        if (!suppliers.includes(existingProduct.supplier)) {
          setSuppliers((prev) => [...prev, existingProduct.supplier]);
        }
        setSelectedSupplier(existingProduct.supplier);
      }
      if (existingProduct.batchNumber) {
        setBatchNumber(existingProduct.batchNumber);
      }
      if (existingProduct.form) {
        setFormType(existingProduct.form);
      }
      if (existingProduct.expiryDate) {
        const parsed = new Date(existingProduct.expiryDate);
        if (!isNaN(parsed.getTime())) {
          setExpiryDate(parsed);
          setCalendarViewDate(parsed);
        }
      }
      if (existingProduct.imageUrl) {
        setProductImage(existingProduct.imageUrl);
      } else if (existingProduct.images && existingProduct.images.length > 0) {
        setProductImage(existingProduct.images[0]);
      }
    } else if (isEditMode) {
      // Fallback prefill from route params
      if (params.name) setName(params.name as string);
      if (params.sku) setSku(params.sku as string);
      if (params.price) setSellingPrice(params.price as string);
      if (params.costPrice) setCostPrice(params.costPrice as string);
      if (params.quantity) setQuantity(params.quantity as string);
      if (params.imageUrl) setProductImage(params.imageUrl as string);
    }
  }, [existingProduct, isEditMode]);

  // Pick Image Handler
  const handlePickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Permission Denied",
        "Please allow gallery access to upload product images.",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setProductImage(result.assets[0].uri);
    }
  };

  // Calendar Helpers
  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const changeMonth = (direction: number) => {
    setCalendarViewDate(
      new Date(
        calendarViewDate.getFullYear(),
        calendarViewDate.getMonth() + direction,
        1,
      ),
    );
  };

  const renderCalendarDays = () => {
    const year = calendarViewDate.getFullYear();
    const month = calendarViewDate.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days = [];
    for (let i = 0; i < firstDayIndex; i++) {
      days.push(<View key={`empty-${i}`} style={styles.calendarDayCell} />);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const isSelected =
        expiryDate &&
        expiryDate.getDate() === d &&
        expiryDate.getMonth() === month &&
        expiryDate.getFullYear() === year;

      days.push(
        <TouchableOpacity
          key={`day-${d}`}
          style={[
            styles.calendarDayCell,
            isSelected && styles.calendarDaySelected,
          ]}
          onPress={() => {
            setExpiryDate(new Date(year, month, d));
            setIsCalendarVisible(false);
          }}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.calendarDayText,
              isSelected && styles.calendarDayTextSelected,
            ]}
          >
            {d}
          </Text>
        </TouchableOpacity>,
      );
    }
    return days;
  };

  // Submit Handler: Handles both Add (POST) and Edit (PUT)
  const handleSaveProduct = async () => {
    if (!name.trim()) {
      Alert.alert("Required Field", "Please enter a product name.");
      return;
    }

    if (!sellingPrice.trim() || isNaN(Number(sellingPrice))) {
      Alert.alert("Invalid Price", "Please enter a valid selling price.");
      return;
    }

    if (!quantity.trim() || isNaN(Number(quantity))) {
      Alert.alert("Invalid Quantity", "Please enter a valid stock quantity.");
      return;
    }

    setIsSubmitting(true);

    try {
      const generatedSku =
        sku.trim() || `SKU-${Date.now().toString().slice(-6)}`;
      const cleanQuantity = parseInt(quantity, 10);
      const cleanSellingPrice = parseFloat(sellingPrice);
      const cleanCostPrice =
        costPrice.trim() && !isNaN(Number(costPrice))
          ? parseFloat(costPrice)
          : 0;
      const cleanReorderLevel = reorderLevel ? parseInt(reorderLevel, 10) : 5;

      // ================= EDIT MODE (PUT) =================
      if (isEditMode && resolvedProductId) {
        const updatePayload = {
          name: name.trim(),
          sku: generatedSku,
          price: cleanSellingPrice,
          costPrice: cleanCostPrice,
          quantity: cleanQuantity,
          reorderLevel: cleanReorderLevel,
          category: selectedCategory || undefined,
          supplier: selectedSupplier || undefined,
          batchNumber: batchNumber.trim() || undefined,
          form: formType || undefined,
          expiryDate: expiryDate ? expiryDate.toISOString() : undefined,
        };

        const res = await api.put(
          `/api/products/${resolvedProductId}`,
          updatePayload,
        );
        const updatedProduct = res.data?.data || res.data?.product || res.data;

        await queryClient.invalidateQueries({ queryKey: ["products"] });
        await queryClient.invalidateQueries({
          queryKey: ["product", resolvedProductId],
        });
        await queryClient.invalidateQueries({ queryKey: ["sales"] });

        Alert.alert(
          "Product Updated",
          `${name.trim()} has been updated successfully.`,
          [
            {
              text: "OK",
              onPress: () => router.back(),
            },
          ],
        );
        return;
      }

      // ================= CREATE MODE (POST) =================
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("sku", generatedSku);
      formData.append("price", String(cleanSellingPrice));
      formData.append("quantity", String(cleanQuantity));
      formData.append("reorderLevel", String(cleanReorderLevel));

      if (selectedCategory) {
        formData.append("category", selectedCategory);
      }
      if (costPrice.trim() && !isNaN(Number(costPrice))) {
        formData.append("costPrice", String(cleanCostPrice));
      }
      if (selectedSupplier) {
        formData.append("supplier", selectedSupplier);
      }
      if (batchNumber.trim()) {
        formData.append("batchNumber", batchNumber.trim());
      }
      if (formType) {
        formData.append("form", formType);
      }
      if (expiryDate) {
        formData.append("expiryDate", expiryDate.toISOString());
      }

      if (productImage && !productImage.startsWith("http")) {
        const filename = productImage.split("/").pop() || "product.jpg";
        const match = /\.(\w+)$/.exec(filename);
        const ext = match ? match[1].toLowerCase() : "jpg";
        const type = ext === "png" ? "image/png" : "image/jpeg";

        formData.append("image", {
          uri:
            Platform.OS === "android"
              ? productImage
              : productImage.replace("file://", ""),
          name: filename,
          type,
        } as any);
      }

      let res;
      try {
        res = await api.post("/api/products", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      } catch (postErr: any) {
        // Fallback to plain JSON if backend throws Multer upload errors
        console.log("Multipart upload failed, falling back to JSON create...");
        res = await api.post("/api/products", {
          name: name.trim(),
          sku: generatedSku,
          price: cleanSellingPrice,
          costPrice: cleanCostPrice,
          quantity: cleanQuantity,
          reorderLevel: cleanReorderLevel,
          category: selectedCategory || undefined,
          supplier: selectedSupplier || undefined,
          batchNumber: batchNumber.trim() || undefined,
          form: formType || undefined,
          expiryDate: expiryDate ? expiryDate.toISOString() : undefined,
        });
      }

      const savedProduct = res.data?.data || res.data?.product || res.data;

      await queryClient.invalidateQueries({ queryKey: ["products"] });

      router.replace({
        pathname: "/stock-success" as any,
        params: {
          productId: savedProduct?._id || savedProduct?.id || "",
          name: savedProduct?.name || name.trim(),
          sku: savedProduct?.sku || generatedSku,
          form: savedProduct?.form || formType,
          previousStock: 0,
          addedQuantity: cleanQuantity,
          newStock: cleanQuantity,
          imageUrl: productImage || undefined,
        },
      });
    } catch (err: any) {
      console.log("Product save error:", err?.response?.data || err?.message);
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Could not save product. Please check your inputs.";
      Alert.alert("Error", message);
    } finally {
      setIsSubmitting(false);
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

        <Text style={styles.headerTitle}>
          {isEditMode ? "Edit Product" : "Add New Product"}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      {isEditMode && isLoadingExisting ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1800ad" />
          <Text style={styles.loadingText}>Loading product details...</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ================= SECTION 1: BASIC INFORMATION ================= */}
          <View style={styles.accordionCard}>
            <TouchableOpacity
              style={styles.accordionHeader}
              onPress={() => setSection1Open(!section1Open)}
              activeOpacity={0.7}
            >
              <View style={styles.accordionTitleRow}>
                <View style={styles.badgeNumber}>
                  <Text style={styles.badgeText}>1</Text>
                </View>
                <Text style={styles.accordionTitle}>Basic Information</Text>
              </View>
              <MaterialCommunityIcons
                name={section1Open ? "chevron-up" : "chevron-down"}
                size={22}
                color="#1800ad"
              />
            </TouchableOpacity>

            {section1Open && (
              <View style={styles.accordionBody}>
                {/* Product Image Upload Box */}
                <View style={styles.uploadContainer}>
                  <TouchableOpacity
                    style={styles.photoPlaceholder}
                    onPress={handlePickImage}
                    activeOpacity={0.8}
                  >
                    {productImage ? (
                      <Image
                        source={{ uri: productImage }}
                        style={styles.previewImage}
                      />
                    ) : (
                      <MaterialCommunityIcons
                        name="camera-outline"
                        size={36}
                        color="#64748B"
                      />
                    )}
                  </TouchableOpacity>

                  <View style={styles.uploadTextCol}>
                    <Text style={styles.uploadTitle}>
                      {isEditMode
                        ? "Change product image"
                        : "Upload product image"}
                    </Text>
                    <Text style={styles.uploadSubtitle}>
                      JPG, PNG (Max 2MB)
                    </Text>
                    <TouchableOpacity
                      style={styles.chooseFileBtn}
                      onPress={handlePickImage}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.chooseFileText}>Choose file</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Product Name */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Product name *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter product name"
                    placeholderTextColor="#94A3B8"
                    value={name}
                    onChangeText={setName}
                  />
                </View>

                {/* Category Dropdown */}
                <DropdownPicker
                  label="Category *"
                  selectedValue={selectedCategory}
                  options={categories}
                  onSelect={(cat) => setSelectedCategory(cat)}
                  addNewLabel="+ Add new category"
                  onAddNew={(newCat) => {
                    setCategories((prev) => [...prev, newCat]);
                    setSelectedCategory(newCat);
                  }}
                />

                {/* SKU */}
                <View style={[styles.fieldGroup, { marginTop: 14 }]}>
                  <Text style={styles.label}>SKU</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Leave empty to Auto-generate"
                    placeholderTextColor="#94A3B8"
                    value={sku}
                    onChangeText={setSku}
                    autoCapitalize="characters"
                  />
                </View>
              </View>
            )}
          </View>

          {/* ================= SECTION 2: PRICING & STOCK ================= */}
          <View style={styles.accordionCard}>
            <TouchableOpacity
              style={styles.accordionHeader}
              onPress={() => setSection2Open(!section2Open)}
              activeOpacity={0.7}
            >
              <View style={styles.accordionTitleRow}>
                <View style={styles.badgeNumber}>
                  <Text style={styles.badgeText}>2</Text>
                </View>
                <Text style={styles.accordionTitle}>Pricing & Stock</Text>
              </View>
              <MaterialCommunityIcons
                name={section2Open ? "chevron-up" : "chevron-down"}
                size={22}
                color="#1800ad"
              />
            </TouchableOpacity>

            {section2Open && (
              <View style={styles.accordionBody}>
                <View style={styles.twoColRow}>
                  <View style={styles.col}>
                    <Text style={styles.label}>Selling price *</Text>
                    <View style={styles.currencyInputWrap}>
                      <Text style={styles.currencyPrefix}>₦</Text>
                      <TextInput
                        style={styles.currencyInput}
                        placeholder="0.00"
                        placeholderTextColor="#94A3B8"
                        keyboardType="numeric"
                        value={sellingPrice}
                        onChangeText={setSellingPrice}
                      />
                    </View>
                  </View>

                  <View style={styles.col}>
                    <Text style={styles.label}>Cost price (optional)</Text>
                    <View style={styles.currencyInputWrap}>
                      <Text style={styles.currencyPrefix}>₦</Text>
                      <TextInput
                        style={styles.currencyInput}
                        placeholder="0.00"
                        placeholderTextColor="#94A3B8"
                        keyboardType="numeric"
                        value={costPrice}
                        onChangeText={setCostPrice}
                      />
                    </View>
                  </View>
                </View>

                <View style={[styles.twoColRow, { marginTop: 14 }]}>
                  <View style={styles.col}>
                    <Text style={styles.label}>Current stock quantity *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter quantity"
                      placeholderTextColor="#94A3B8"
                      keyboardType="numeric"
                      value={quantity}
                      onChangeText={setQuantity}
                    />
                  </View>

                  <View style={styles.col}> 
                    <Text style={styles.label}>Reorder level *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Default is 5"
                      placeholderTextColor="#94A3B8"
                      keyboardType="numeric"
                      value={reorderLevel}
                      onChangeText={setReorderLevel}
                    />
                  </View>
                </View>
              </View>
            )}
          </View>

          {/* ================= SECTION 3: PRODUCT DETAILS ================= */}
          <View style={styles.accordionCard}>
            <TouchableOpacity
              style={styles.accordionHeader}
              onPress={() => setSection3Open(!section3Open)}
              activeOpacity={0.7}
            >
              <View style={styles.accordionTitleRow}>
                <View style={styles.badgeNumber}>
                  <Text style={styles.badgeText}>3</Text>
                </View>
                <Text style={styles.accordionTitle}>Product Details</Text>
              </View>
              <MaterialCommunityIcons
                name={section3Open ? "chevron-up" : "chevron-down"}
                size={22}
                color="#1800ad"
              />
            </TouchableOpacity>

            {section3Open && (
              <View style={styles.accordionBody}>
                <View style={styles.twoColRow}>
                  {/* Supplier Dropdown */}
                  <View style={styles.col}>
                    <DropdownPicker
                      label="Supplier"
                      selectedValue={selectedSupplier}
                      options={suppliers}
                      onSelect={(sup) => setSelectedSupplier(sup)}
                      addNewLabel="+ Add new supplier"
                      onAddNew={(newSup) => {
                        setSuppliers((prev) => [...prev, newSup]);
                        setSelectedSupplier(newSup);
                      }}
                    />
                  </View>

                  {/* Batch Number */}
                  <View style={styles.col}>
                    <Text style={styles.label}>Batch number</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. BCHN1124"
                      placeholderTextColor="#94A3B8"
                      value={batchNumber}
                      onChangeText={setBatchNumber}
                    />
                  </View>
                </View>

                {/* Expiration Date Picker Button */}
                <View style={[styles.fieldGroup, { marginTop: 14 }]}>
                  <Text style={styles.label}>Expiration Date (optional)</Text>
                  <TouchableOpacity
                    style={styles.datePickerBtn}
                    onPress={() => setIsCalendarVisible(true)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.datePickerLeft}>
                      <MaterialCommunityIcons
                        name="calendar-month-outline"
                        size={20}
                        color="#1800ad"
                      />
                      <Text
                        style={[
                          styles.datePickerText,
                          !expiryDate && styles.datePickerPlaceholder,
                        ]}
                      >
                        {expiryDate
                          ? expiryDate.toLocaleDateString("en-GB", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })
                          : "Select expiration date"}
                      </Text>
                    </View>

                    {expiryDate ? (
                      <TouchableOpacity
                        onPress={(e) => {
                          e.stopPropagation();
                          setExpiryDate(null);
                        }}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <MaterialCommunityIcons
                          name="close-circle"
                          size={18}
                          color="#94A3B8"
                        />
                      </TouchableOpacity>
                    ) : (
                      <MaterialCommunityIcons
                        name="chevron-down"
                        size={20}
                        color="#64748B"
                      />
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>

          {/* Submit Action Button */}
          <TouchableOpacity
            style={[styles.saveBtn, isSubmitting && styles.saveBtnDisabled]}
            onPress={handleSaveProduct}
            disabled={isSubmitting}
            activeOpacity={0.85}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveBtnText}>
                {isEditMode ? "Update Product" : "Save Product"}
              </Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* ================= IN-APP CALENDAR MODAL ================= */}
      <Modal
        visible={isCalendarVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsCalendarVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.calendarCard}>
            <View style={styles.calendarNavRow}>
              <TouchableOpacity
                onPress={() => changeMonth(-1)}
                style={styles.calNavBtn}
                activeOpacity={0.7}
              >
                <Feather name="chevron-left" size={20} color="#1800ad" />
              </TouchableOpacity>

              <Text style={styles.calendarMonthTitle}>
                {monthNames[calendarViewDate.getMonth()]}{" "}
                {calendarViewDate.getFullYear()}
              </Text>

              <TouchableOpacity
                onPress={() => changeMonth(1)}
                style={styles.calNavBtn}
                activeOpacity={0.7}
              >
                <Feather name="chevron-right" size={20} color="#1800ad" />
              </TouchableOpacity>
            </View>

            <View style={styles.weekDaysRow}>
              {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
                <Text key={d} style={styles.weekDayLabel}>
                  {d}
                </Text>
              ))}
            </View>

            <View style={styles.calendarDaysGrid}>{renderCalendarDays()}</View>

            <View style={styles.calBottomRow}>
              <TouchableOpacity
                style={styles.calCancelBtn}
                onPress={() => setIsCalendarVisible(false)}
              >
                <Text style={styles.calCancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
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
    letterSpacing: -0.3,
  },
  topBarRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: "#64748B",
    fontWeight: "500",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    backgroundColor: "#F8FAFC",
  },
  accordionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: "#E2E8F0",
    marginBottom: 16,
    overflow: "hidden",
  },
  accordionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  accordionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  badgeNumber: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#1800ad",
    justifyContent: "center",
    alignItems: "center",
  },
  badgeText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 13,
  },
  accordionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1800ad",
  },
  accordionBody: {
    paddingHorizontal: 16,
    paddingBottom: 18,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    paddingTop: 14,
  },
  uploadContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginBottom: 16,
  },
  photoPlaceholder: {
    width: 100,
    height: 90,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  previewImage: {
    width: "100%",
    height: "100%",
  },
  uploadTextCol: {
    flex: 1,
  },
  uploadTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1800ad",
  },
  uploadSubtitle: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
    marginBottom: 8,
  },
  chooseFileBtn: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    alignSelf: "flex-start",
  },
  chooseFileText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1800ad",
  },
  fieldGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1800ad",
    marginBottom: 6,
  },
  input: {
    height: 48,
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingHorizontal: 14,
    fontSize: 14,
    color: "#1800ad",
    backgroundColor: "#FFFFFF",
  },
  twoColRow: {
    flexDirection: "row",
    gap: 12,
  },
  col: {
    flex: 1,
    color: "#1800ad",
  },
  currencyInputWrap: {
    height: 48,
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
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
  datePickerBtn: {
    height: 48,
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F1F5F9",
  },
  datePickerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  datePickerText: {
    fontSize: 14,
    color: "#1800ad",
    fontWeight: "500",
  },
  datePickerPlaceholder: {
    color: "#1800ad",
  },
  saveBtn: {
    backgroundColor: "#1800ad",
    height: 52,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  calendarCard: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  calendarNavRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  calNavBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: "#F1F5F9",
  },
  calendarMonthTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1800ad",
  },
  weekDaysRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  weekDayLabel: {
    width: 36,
    textAlign: "center",
    fontSize: 12,
    fontWeight: "600",
    color: "#1800ad",
  },
  calendarDaysGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-start",
  },
  calendarDayCell: {
    width: `${100 / 7}%`,
    height: 38,
    justifyContent: "center",
    alignItems: "center",
    marginVertical: 2,
    borderRadius: 19,
  },
  calendarDaySelected: {
    backgroundColor: "#1800ad",
  },
  calendarDayText: {
    fontSize: 14,
    color: "#1800ad",
    fontWeight: "500",
  },
  calendarDayTextSelected: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  calBottomRow: {
    marginTop: 16,
    alignItems: "flex-end",
  },
  calCancelBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  calCancelText: {
    color: "#64748B",
    fontSize: 13,
    fontWeight: "600",
  },
});
