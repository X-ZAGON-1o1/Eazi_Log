import DropdownPicker from "@/components/DropdownPicker";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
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
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

const CURRENCIES = [
  "NGN (₦)",
  "USD ($)",
  "GBP (£)",
  "EUR (€)",
  "GHS (₵)",
  "KES (KSh)",
];

function BusinessInfoScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  // Role guard: Only Owner or Admin can edit business details
  const userRole = (user?.role || "").toLowerCase();
  const isOwner = userRole === "owner" || userRole === "admin";

  // Form states initialize cleanly with user details or empty strings
  const [logoUri, setLogoUri] = useState<string | null>(null);
  const [businessName, setBusinessName] = useState(user?.businessName || "");
  const [phoneNumber, setPhoneNumber] = useState(user?.phone || "");
  const [emailAddress, setEmailAddress] = useState(user?.email || "");
  const [businessType, setBusinessType] = useState("");
  const [defaultCurrency, setDefaultCurrency] = useState("NGN (₦)");
  const [storeAddress, setStoreAddress] = useState("");

  const [businessTypes, setBusinessTypes] = useState([
    "Pharmacy & Retail",
    "Wholesale Pharmacy",
    "Beverage Store",
    "General Retail",
  ]);

  const [isCurrencyModalVisible, setIsCurrencyModalVisible] = useState(false);

  // Storage key is strictly tied to the logged-in user account
  const userStorageKey = `stockwise_business_${user?.id || "guest"}`;

  // 1. Fetch live user-scoped business info
  const { data: businessData, isLoading } = useQuery({
    queryKey: ["business-settings", user?.id],
    queryFn: async () => {
      // Check local scoped device cache first
      const cached = await AsyncStorage.getItem(userStorageKey);
      let localFallback = cached ? JSON.parse(cached) : null;

      try {
        const res = await api.get("/api/business/settings");
        const liveData = res.data?.data || res.data?.business || res.data;

        if (liveData) {
          await AsyncStorage.setItem(userStorageKey, JSON.stringify(liveData));
          return liveData;
        }
      } catch (err) {
        console.warn(
          "Network fetch failed, using user-scoped offline cache:",
          err,
        );
      }

      return (
        localFallback || {
          name: user?.businessName || "Stockwise Store",
          businessName: user?.businessName || "Stockwise Store",
          phone: user?.phone || "",
          email: user?.email || "",
          address: "",
          type: "Pharmacy & Retail",
          currency: "NGN (₦)",
        }
      );
    },
    enabled: Boolean(user?.id),
    staleTime: 1000 * 30, // 30 seconds
  });

  // 2. Prefill form when data is loaded
  useEffect(() => {
    if (businessData) {
      const resolvedName = businessData.name || businessData.businessName;
      if (resolvedName) {
        setBusinessName(resolvedName);
      }
      if (businessData.phone !== undefined) setPhoneNumber(businessData.phone);
      if (businessData.email !== undefined) setEmailAddress(businessData.email);
      if (businessData.address !== undefined)
        setStoreAddress(businessData.address);
      if (businessData.currency) setDefaultCurrency(businessData.currency);
      if (businessData.logo || businessData.logoUrl) {
        setLogoUri(businessData.logo || businessData.logoUrl);
      }
      if (businessData.type) {
        if (!businessTypes.includes(businessData.type)) {
          setBusinessTypes((prev) => [...prev, businessData.type]);
        }
        setBusinessType(businessData.type);
      }
    }
  }, [businessData]);

  const handlePickImage = async () => {
    if (!isOwner) {
      Alert.alert(
        "Permission Denied",
        "Only business owners can change the store logo.",
      );
      return;
    }

    try {
      const permissionResult =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert(
          "Permission Denied",
          "Permission to access gallery is required.",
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
        setLogoUri(result.assets[0].uri);
      }
    } catch {
      Alert.alert("Error", "Could not open image picker.");
    }
  };

  // 3. Save Mutation with multipart form-data handling for local logos
  const saveMutation = useMutation({
    mutationFn: async () => {
      const isNewLocalLogo = logoUri && logoUri.startsWith("file://");

      let payload: any;
      let headers: any = {};

      if (isNewLocalLogo) {
        payload = new FormData();
        payload.append("name", businessName.trim());
        payload.append("businessName", businessName.trim());
        payload.append("phone", phoneNumber.trim());
        payload.append("email", emailAddress.trim());
        payload.append("type", businessType);
        payload.append("currency", defaultCurrency);
        payload.append("address", storeAddress.trim());

        const filename = logoUri.split("/").pop() || "business_logo.jpg";
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : "image/jpeg";

        payload.append("logo", {
          uri: logoUri,
          name: filename,
          type,
        } as any);

        headers["Content-Type"] = "multipart/form-data";
      } else {
        payload = {
          name: businessName.trim(),
          businessName: businessName.trim(),
          phone: phoneNumber.trim(),
          email: emailAddress.trim(),
          type: businessType,
          currency: defaultCurrency,
          address: storeAddress.trim(),
          logo: logoUri || undefined,
        };
      }

      const res = await api.put("/api/business/settings", payload, { headers });
      const updatedData = res.data?.data || res.data?.business || res.data;

      // Save to local device storage using user-scoped key
      await AsyncStorage.setItem(userStorageKey, JSON.stringify(updatedData));
      return updatedData;
    },
    onSuccess: (data) => {
      const resolvedLogo = data?.logo || data?.logoUrl || logoUri;
      setLogoUri(resolvedLogo);

      queryClient.setQueryData(["business-settings", user?.id], data);
      queryClient.invalidateQueries({ queryKey: ["business-settings"] });
      Alert.alert("Saved", "Business details updated successfully.");
    },
    onError: (err: any) => {
      Alert.alert(
        "Save Failed",
        err?.response?.data?.message ||
          err?.message ||
          "Could not save settings.",
      );
    },
  });

  const handleSaveChanges = () => {
    if (!isOwner) {
      Alert.alert(
        "Access Denied",
        "Only business owners can update business details.",
      );
      return;
    }
    if (!businessName.trim()) {
      Alert.alert("Required", "Business name is required.");
      return;
    }
    saveMutation.mutate();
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

        <Text style={styles.topBarTitle}>Business Settings</Text>

        <View style={{ width: 24 }} />
      </View>

      {isLoading && !businessData ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1800ad" />
          <Text style={styles.loadingText}>Loading business profile...</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.subtitle}>
            {isOwner
              ? "Update your business information and setup."
              : "View your business information and setup."}
          </Text>

          {/* Role Access Restriction Banner for Non-Owners */}
          {!isOwner && (
            <View style={styles.readOnlyBanner}>
              <Feather
                name="lock"
                size={16}
                color="#B45309"
                style={{ marginTop: 2 }}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.readOnlyBannerTitle}>View-Only Mode</Text>
                <Text style={styles.readOnlyBannerText}>
                  Only the business owner has permission to edit company
                  identity, currency, and store address.
                </Text>
              </View>
            </View>
          )}

          {/* Business Logo Card */}
          <View style={styles.logoCard}>
            <View style={styles.logoPlaceholder}>
              {logoUri ? (
                <Image source={{ uri: logoUri }} style={styles.logoImage} />
              ) : (
                <MaterialCommunityIcons
                  name="camera-outline"
                  size={32}
                  color="#1800ad"
                />
              )}
            </View>

            <View style={styles.logoInfoCol}>
              <Text style={styles.logoLabel}>Business Logo</Text>
              <Text style={styles.logoFormatText}>JPG, PNG (Max 2MB)</Text>
              {isOwner ? (
                <TouchableOpacity
                  style={styles.chooseFileBtn}
                  activeOpacity={0.7}
                  onPress={handlePickImage}
                >
                  <Text style={styles.chooseFileBtnText}>Choose file</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.disabledBadge}>
                  <Text style={styles.disabledBadgeText}>Locked</Text>
                </View>
              )}
            </View>
          </View>

          {/* Business Name */}
          <View style={styles.fieldSection}>
            <Text style={styles.fieldLabel}>Business name</Text>
            <TextInput
              style={[styles.input, !isOwner && styles.inputDisabled]}
              value={businessName}
              onChangeText={setBusinessName}
              editable={isOwner}
              placeholder="e.g. MedCare Pharmacy"
              placeholderTextColor="#94A3B8"
            />
          </View>

          {/* Phone Number */}
          <View style={styles.fieldSection}>
            <Text style={styles.fieldLabel}>Phone Number</Text>
            <TextInput
              style={[styles.input, !isOwner && styles.inputDisabled]}
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              editable={isOwner}
              keyboardType="phone-pad"
              placeholder="+234 812 345 6789"
              placeholderTextColor="#94A3B8"
            />
          </View>

          {/* Email Address */}
          <View style={styles.fieldSection}>
            <Text style={styles.fieldLabel}>Email Address</Text>
            <TextInput
              style={[styles.input, !isOwner && styles.inputDisabled]}
              value={emailAddress}
              onChangeText={setEmailAddress}
              editable={isOwner}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="business@store.com"
              placeholderTextColor="#94A3B8"
            />
          </View>

          {/* Business Type */}
          <View style={styles.fieldSection}>
            {isOwner ? (
              <DropdownPicker
                label="Business Type"
                selectedValue={businessType}
                options={businessTypes}
                onSelect={(type) => setBusinessType(type)}
                addNewLabel="+ Add new business type"
                onAddNew={(newType) => {
                  setBusinessTypes((prev) => [...prev, newType]);
                  setBusinessType(newType);
                }}
              />
            ) : (
              <>
                <Text style={styles.fieldLabel}>Business Type</Text>
                <View
                  style={[
                    styles.input,
                    styles.inputDisabled,
                    { justifyContent: "center" },
                  ]}
                >
                  <Text style={{ color: "#64748B", fontSize: 14 }}>
                    {businessType}
                  </Text>
                </View>
              </>
            )}
          </View>

          {/* Default Currency */}
          <View style={styles.fieldSection}>
            <Text style={styles.fieldLabel}>Default Currency</Text>
            <TouchableOpacity
              style={[styles.dropdownInput, !isOwner && styles.inputDisabled]}
              onPress={() => isOwner && setIsCurrencyModalVisible(true)}
              activeOpacity={isOwner ? 0.7 : 1}
              disabled={!isOwner}
            >
              <Text style={styles.dropdownValueText}>{defaultCurrency}</Text>
              {isOwner && (
                <MaterialCommunityIcons
                  name="chevron-down"
                  size={22}
                  color="#1800ad"
                />
              )}
            </TouchableOpacity>
          </View>

          {/* Store Address */}
          <View style={styles.fieldSection}>
            <Text style={styles.fieldLabel}>Store Address</Text>
            <TextInput
              style={[styles.addressInput, !isOwner && styles.inputDisabled]}
              value={storeAddress}
              onChangeText={setStoreAddress}
              editable={isOwner}
              placeholder="Enter store physical address"
              placeholderTextColor="#94A3B8"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          {/* Save Changes Button */}
          {isOwner && (
            <TouchableOpacity
              style={[
                styles.saveBtn,
                saveMutation.isPending && styles.saveBtnDisabled,
              ]}
              activeOpacity={0.85}
              onPress={handleSaveChanges}
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.saveBtnText}>Save Changes</Text>
              )}
            </TouchableOpacity>
          )}
        </ScrollView>
      )}

      {/* Currency Modal */}
      <Modal
        visible={isCurrencyModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsCurrencyModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Default Currency</Text>
              <TouchableOpacity
                onPress={() => setIsCurrencyModalVisible(false)}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={24}
                  color="#1800ad"
                />
              </TouchableOpacity>
            </View>
            <FlatList
              data={CURRENCIES}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.modalItemRow,
                    defaultCurrency === item && styles.modalItemActive,
                  ]}
                  onPress={() => {
                    setDefaultCurrency(item);
                    setIsCurrencyModalVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      defaultCurrency === item && styles.modalItemTextActive,
                    ]}
                  >
                    {item}
                  </Text>
                  {defaultCurrency === item && (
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

export default BusinessInfoScreen;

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
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  subtitle: {
    fontSize: 13,
    color: "#475569",
    marginTop: 4,
    marginBottom: 16,
    lineHeight: 18,
  },
  readOnlyBanner: {
    flexDirection: "row",
    backgroundColor: "#FEF3C7",
    borderWidth: 1,
    borderColor: "#FDE68A",
    borderRadius: 8,
    padding: 12,
    gap: 10,
    marginBottom: 18,
  },
  readOnlyBannerTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#92400E",
  },
  readOnlyBannerText: {
    fontSize: 12,
    color: "#B45309",
    lineHeight: 16,
    marginTop: 2,
  },
  logoCard: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.2,
    borderColor: "#DBEAFE",
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  logoPlaceholder: {
    width: 90,
    height: 90,
    borderRadius: 8,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
    overflow: "hidden",
  },
  logoImage: {
    width: "100%",
    height: "100%",
  },
  logoInfoCol: {
    flex: 1,
  },
  logoLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1800ad",
  },
  logoFormatText: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
    marginBottom: 10,
  },
  chooseFileBtn: {
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 14,
    alignSelf: "flex-start",
  },
  chooseFileBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1800ad",
  },
  disabledBadge: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: "flex-start",
  },
  disabledBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#94A3B8",
  },
  fieldSection: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1800ad",
    marginBottom: 6,
  },
  input: {
    height: 48,
    borderWidth: 1.2,
    borderColor: "#1800ad",
    borderRadius: 8,
    paddingHorizontal: 14,
    fontSize: 14,
    color: "#0F172A",
  },
  inputDisabled: {
    backgroundColor: "#F8FAFC",
    borderColor: "#E2E8F0",
    color: "#64748B",
  },
  dropdownInput: {
    height: 48,
    borderWidth: 1.2,
    borderColor: "#1800ad",
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
  },
  dropdownValueText: {
    fontSize: 14,
    color: "#0F172A",
  },
  addressInput: {
    height: 100,
    borderWidth: 1.2,
    borderColor: "#1800ad",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingTop: 12,
    fontSize: 14,
    color: "#0F172A",
  },
  saveBtn: {
    height: 50,
    backgroundColor: "#1800ad",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
    marginBottom: 20,
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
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
    fontSize: 14,
    color: "#334155",
  },
  modalItemTextActive: {
    color: "#1800ad",
    fontWeight: "700",
  },
});
