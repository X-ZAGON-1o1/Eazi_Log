import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

export default function CustomPermissionsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams();
  const { user, token: authToken } = useAuth();

  // Role guard: Only Admins or Owners can adjust permissions
  const currentUserRole = (user?.role || "").toLowerCase();
  const isAdmin = currentUserRole === "owner" || currentUserRole === "admin";

  const memberId = (params.id as string) || "1";
  const memberName = (params.name as string) || "Alex Morgan";
  const memberRole = (params.role as string) || "Manager";
  const memberEmail = (params.email as string) || "alex.morgan@example.com";
  const memberPhone = (params.phone as string) || "+234 812 345 6789";

  // Section Accordions
  const [inventoryOpen, setInventoryOpen] = useState(true);
  const [stockManagementOpen, setStockManagementOpen] = useState(true);

  // Default permissions based on target member's role
  const isAttendantRole = memberRole.toLowerCase() === "attendant";

  // Inventory Permissions
  const [canViewInventory, setCanViewInventory] = useState(true);
  const [canAddProducts, setCanAddProducts] = useState(!isAttendantRole);
  const [canEditProducts, setCanEditProducts] = useState(!isAttendantRole);
  const [canDeleteProducts, setCanDeleteProducts] = useState(false);

  // Stock Management Permissions
  const [canAddStock, setCanAddStock] = useState(!isAttendantRole);
  const [canRemoveStock, setCanRemoveStock] = useState(!isAttendantRole);
  const [canViewStockHistory, setCanViewStockHistory] = useState(true);

  // Fetch saved permissions for this member if available
  const { data: serverPermissions, isLoading: isLoadingPermissions } = useQuery(
    {
      queryKey: ["team-permissions", memberId],
      queryFn: async () => {
        try {
          const res = await api.get(`/api/team/permissions/${memberId}`, {
            headers: {
              Authorization: authToken ? `Bearer ${authToken}` : undefined,
              "x-user-id": user?.id,
            },
          });
          return res.data?.data || res.data?.permissions;
        } catch {
          return null;
        }
      },
      staleTime: 1000 * 30,
    },
  );

  useEffect(() => {
    if (serverPermissions) {
      if (serverPermissions.inventory) {
        setCanViewInventory(serverPermissions.inventory.view ?? true);
        setCanAddProducts(serverPermissions.inventory.add ?? false);
        setCanEditProducts(serverPermissions.inventory.edit ?? false);
        setCanDeleteProducts(serverPermissions.inventory.delete ?? false);
      }
      if (serverPermissions.stockManagement) {
        setCanAddStock(serverPermissions.stockManagement.add ?? false);
        setCanRemoveStock(serverPermissions.stockManagement.remove ?? false);
        setCanViewStockHistory(
          serverPermissions.stockManagement.history ?? true,
        );
      }
    }
  }, [serverPermissions]);

  // Mutation to save permission adjustments
  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        inventory: {
          view: canViewInventory,
          add: canAddProducts,
          edit: canEditProducts,
          delete: canDeleteProducts,
        },
        stockManagement: {
          add: canAddStock,
          remove: canRemoveStock,
          history: canViewStockHistory,
        },
      };

      const res = await api.put(
        `/api/team/permissions/${memberId}`,
        { permissions: payload },
        {
          headers: {
            Authorization: authToken ? `Bearer ${authToken}` : undefined,
            "x-user-id": user?.id,
          },
        }
      );
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["team-permissions", memberId],
      });
      queryClient.invalidateQueries({ queryKey: ["team-members"] });
      Alert.alert(
        "Permissions Updated",
        `Access settings saved for ${memberName}.`,
        [{ text: "OK", onPress: () => router.back() }],
      );
    },
    onError: (err: any) => {
      console.log("Permission save error:", err?.response?.data || err.message);
      Alert.alert(
        "Save Failed",
        err?.response?.data?.message ||
          "Failed to update permissions on backend.",
      );
    },
  });

  const handleSaveChanges = () => {
    if (!isAdmin) {
      Alert.alert(
        "Access Denied",
        "Only Admins can modify feature permissions.",
      );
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

        <Text style={styles.topBarTitle}>Custom Permissions</Text>

        <View style={styles.topBarRight}>
          <TouchableOpacity
            style={styles.iconBtn}
            activeOpacity={0.7}
            onPress={() => router.push("/notifications" as any)}
          >
            <MaterialCommunityIcons
              name="bell-outline"
              size={24}
              color="#1800ad"
            />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Banner: Permissions Access Level */}
        {!isAdmin && (
          <View style={styles.readOnlyBanner}>
            <Feather
              name="lock"
              size={15}
              color="#B45309"
              style={{ marginTop: 2 }}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.readOnlyTitle}>View-Only Mode</Text>
              <Text style={styles.readOnlyText}>
                You are viewing this member's permission set. Only Store Admins
                can toggle or alter these permissions.
              </Text>
            </View>
          </View>
        )}

        {/* Member Profile Identity Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarWrap}>
            <MaterialCommunityIcons
              name="account-circle"
              size={64}
              color="#1800ad"
            />
          </View>
          <View style={styles.profileInfoCol}>
            <Text style={styles.profileName} numberOfLines={1}>
              {memberName}
            </Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleBadgeText}>{memberRole}</Text>
            </View>
            <Text style={styles.contactMetaText} numberOfLines={1}>
              {memberEmail} {memberPhone ? `• ${memberPhone}` : ""}
            </Text>
          </View>
        </View>

        {isLoadingPermissions ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color="#1800ad" />
            <Text style={styles.loadingText}>
              Fetching permission policies...
            </Text>
          </View>
        ) : (
          <>
            {/* Accordion 1: Inventory */}
            <View style={styles.accordionCard}>
              <TouchableOpacity
                style={styles.accordionHeader}
                onPress={() => setInventoryOpen(!inventoryOpen)}
                activeOpacity={0.7}
              >
                <Text style={styles.accordionTitle}>Inventory Access</Text>
                <MaterialCommunityIcons
                  name={inventoryOpen ? "chevron-up" : "chevron-down"}
                  size={22}
                  color="#1800ad"
                />
              </TouchableOpacity>

              {inventoryOpen && (
                <View style={styles.accordionBody}>
                  <View style={styles.toggleRow}>
                    <View style={styles.labelCol}>
                      <Text
                        style={[
                          styles.toggleLabel,
                          !isAdmin && styles.labelDisabled,
                        ]}
                      >
                        View inventory
                      </Text>
                      <Text style={styles.toggleSub}>
                        Browse catalog and view real-time levels
                      </Text>
                    </View>
                    <Switch
                      value={canViewInventory}
                      onValueChange={setCanViewInventory}
                      disabled={!isAdmin}
                      trackColor={{
                        false: "#E2E8F0",
                        true: isAdmin ? "#1800ad" : "#94A3B8",
                      }}
                      thumbColor="#FFFFFF"
                    />
                  </View>

                  <View style={styles.toggleRow}>
                    <View style={styles.labelCol}>
                      <Text
                        style={[
                          styles.toggleLabel,
                          !isAdmin && styles.labelDisabled,
                        ]}
                      >
                        Add new products
                      </Text>
                      <Text style={styles.toggleSub}>
                        Create new SKUs, variants, and pricing
                      </Text>
                    </View>
                    <Switch
                      value={canAddProducts}
                      onValueChange={setCanAddProducts}
                      disabled={!isAdmin}
                      trackColor={{
                        false: "#E2E8F0",
                        true: isAdmin ? "#1800ad" : "#94A3B8",
                      }}
                      thumbColor="#FFFFFF"
                    />
                  </View>

                  <View style={styles.toggleRow}>
                    <View style={styles.labelCol}>
                      <Text
                        style={[
                          styles.toggleLabel,
                          !isAdmin && styles.labelDisabled,
                        ]}
                      >
                        Edit products
                      </Text>
                      <Text style={styles.toggleSub}>
                        Modify prices, names, and low-stock limits
                      </Text>
                    </View>
                    <Switch
                      value={canEditProducts}
                      onValueChange={setCanEditProducts}
                      disabled={!isAdmin}
                      trackColor={{
                        false: "#E2E8F0",
                        true: isAdmin ? "#1800ad" : "#94A3B8",
                      }}
                      thumbColor="#FFFFFF"
                    />
                  </View>

                  <View style={[styles.toggleRow, styles.lastToggleRow]}>
                    <View style={styles.labelCol}>
                      <Text
                        style={[
                          styles.toggleLabel,
                          !isAdmin && styles.labelDisabled,
                        ]}
                      >
                        Delete products
                      </Text>
                      <Text style={styles.toggleSub}>
                        Permanently delete registered items
                      </Text>
                    </View>
                    <Switch
                      value={canDeleteProducts}
                      onValueChange={setCanDeleteProducts}
                      disabled={!isAdmin}
                      trackColor={{
                        false: "#E2E8F0",
                        true: isAdmin ? "#1800ad" : "#94A3B8",
                      }}
                      thumbColor="#FFFFFF"
                    />
                  </View>
                </View>
              )}
            </View>

            {/* Accordion 2: Stock Management */}
            <View style={styles.accordionCard}>
              <TouchableOpacity
                style={styles.accordionHeader}
                onPress={() => setStockManagementOpen(!stockManagementOpen)}
                activeOpacity={0.7}
              >
                <Text style={styles.accordionTitle}>
                  Stock Management Access
                </Text>
                <MaterialCommunityIcons
                  name={stockManagementOpen ? "chevron-up" : "chevron-down"}
                  size={22}
                  color="#1800ad"
                />
              </TouchableOpacity>

              {stockManagementOpen && (
                <View style={styles.accordionBody}>
                  <View style={styles.toggleRow}>
                    <View style={styles.labelCol}>
                      <Text
                        style={[
                          styles.toggleLabel,
                          !isAdmin && styles.labelDisabled,
                        ]}
                      >
                        Add stock (Restock)
                      </Text>
                      <Text style={styles.toggleSub}>
                        Record incoming supplier shipments
                      </Text>
                    </View>
                    <Switch
                      value={canAddStock}
                      onValueChange={setCanAddStock}
                      disabled={!isAdmin}
                      trackColor={{
                        false: "#E2E8F0",
                        true: isAdmin ? "#1800ad" : "#94A3B8",
                      }}
                      thumbColor="#FFFFFF"
                    />
                  </View>

                  <View style={styles.toggleRow}>
                    <View style={styles.labelCol}>
                      <Text
                        style={[
                          styles.toggleLabel,
                          !isAdmin && styles.labelDisabled,
                        ]}
                      >
                        Remove stock (Write-off)
                      </Text>
                      <Text style={styles.toggleSub}>
                        Deduct damaged, expired, or lost stock
                      </Text>
                    </View>
                    <Switch
                      value={canRemoveStock}
                      onValueChange={setCanRemoveStock}
                      disabled={!isAdmin}
                      trackColor={{
                        false: "#E2E8F0",
                        true: isAdmin ? "#1800ad" : "#94A3B8",
                      }}
                      thumbColor="#FFFFFF"
                    />
                  </View>

                  <View style={[styles.toggleRow, styles.lastToggleRow]}>
                    <View style={styles.labelCol}>
                      <Text
                        style={[
                          styles.toggleLabel,
                          !isAdmin && styles.labelDisabled,
                        ]}
                      >
                        View stock history
                      </Text>
                      <Text style={styles.toggleSub}>
                        Audit past stock-in and deduction logs
                      </Text>
                    </View>
                    <Switch
                      value={canViewStockHistory}
                      onValueChange={setCanViewStockHistory}
                      disabled={!isAdmin}
                      trackColor={{
                        false: "#E2E8F0",
                        true: isAdmin ? "#1800ad" : "#94A3B8",
                      }}
                      thumbColor="#FFFFFF"
                    />
                  </View>
                </View>
              )}
            </View>

            {/* Save Action - Admin only */}
            {isAdmin ? (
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
                  <Text style={styles.saveBtnText}>Save Permissions</Text>
                )}
              </TouchableOpacity>
            ) : null}

            {/* Back Button */}
            <TouchableOpacity
              style={styles.cancelBtn}
              activeOpacity={0.8}
              onPress={() => router.back()}
            >
              <Text style={styles.cancelBtnText}>
                {isAdmin ? "Cancel" : "Back to Team"}
              </Text>
            </TouchableOpacity>
          </>
        )}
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
  readOnlyBanner: {
    flexDirection: "row",
    backgroundColor: "#FEF3C7",
    borderWidth: 1,
    borderColor: "#FDE68A",
    borderRadius: 8,
    padding: 12,
    gap: 10,
    marginBottom: 16,
  },
  readOnlyTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#92400E",
  },
  readOnlyText: {
    fontSize: 12,
    color: "#B45309",
    lineHeight: 16,
    marginTop: 2,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.2,
    borderColor: "#DBEAFE",
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    backgroundColor: "#F8FAFC",
  },
  avatarWrap: {
    marginRight: 12,
  },
  profileInfoCol: {
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1800ad",
  },
  roleBadge: {
    backgroundColor: "#DBEAFE",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: "flex-start",
    marginTop: 4,
    marginBottom: 4,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1800ad",
  },
  contactMetaText: {
    fontSize: 12,
    color: "#64748B",
  },
  accordionCard: {
    backgroundColor: "#F1F5F9",
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: "#DBEAFE",
    marginBottom: 16,
    overflow: "hidden",
  },
  accordionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  accordionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1800ad",
  },
  accordionBody: {
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F8FAFC",
  },
  lastToggleRow: {
    borderBottomWidth: 0,
  },
  labelCol: {
    flex: 1,
    paddingRight: 14,
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1800ad",
  },
  labelDisabled: {
    color: "#64748B",
  },
  toggleSub: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 2,
  },
  saveBtn: {
    height: 50,
    backgroundColor: "#1800ad",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
    marginBottom: 12,
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  cancelBtn: {
    height: 50,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#1800ad",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  cancelBtnText: {
    color: "#1800ad",
    fontSize: 16,
    fontWeight: "700",
  },
  loadingContainer: {
    paddingVertical: 32,
    alignItems: "center",
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: "#64748B",
  },
});