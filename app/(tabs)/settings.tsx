import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../../context/AuthContext";

interface SettingItem {
  id: string;
  label: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  route: string;
  section: "Account" | "Legal";
}

const SETTINGS_MENU: SettingItem[] = [
  {
    id: "business-info",
    label: "Business Info",
    icon: "domain",
    route: "/business-info",
    section: "Account",
  },
  {
    id: "profile",
    label: "Profile",
    icon: "account-circle-outline",
    route: "/profile",
    section: "Account",
  },
  {
    id: "teams-roles",
    label: "Teams & Roles",
    icon: "account-group-outline",
    route: "/teams-roles",
    section: "Account",
  },
  
  {
    id: "reports",
    label: "Reports",
    icon: "chart-line",
    route: "/reports",
    section: "Account",
  },
  {
    id: "terms",
    label: "Terms & Conditions",
    icon: "file-document-outline",
    route: "/(auth)/terms",
    section: "Legal",
  },
  {
    id: "privacy",
    label: "Privacy Policy",
    icon: "shield-check-outline",
    route: "/(auth)/privacy",
    section: "Legal",
  },
];

export default function SettingsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { logout } = useAuth();

  const [searchQuery, setSearchQuery] = useState("");
  const [isLogoutModalVisible, setIsLogoutModalVisible] = useState(false);

  const handleConfirmLogout = async () => {
    setIsLogoutModalVisible(false);
    queryClient.clear(); // Clear all user/inventory cache
    if (logout) {
      await logout();
    }
    router.replace("/(auth)/login" as any);
  };

  // Real-time search filter
  const filteredAccountItems = useMemo(() => {
    return SETTINGS_MENU.filter(
      (item) =>
        item.section === "Account" &&
        item.label.toLowerCase().includes(searchQuery.trim().toLowerCase()),
    );
  }, [searchQuery]);

  const filteredLegalItems = useMemo(() => {
    return SETTINGS_MENU.filter(
      (item) =>
        item.section === "Legal" &&
        item.label.toLowerCase().includes(searchQuery.trim().toLowerCase()),
    );
  }, [searchQuery]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      {/* Top Header */}
      <View style={styles.topBar}>
        <View style={styles.titleContainer}>
          <Text style={styles.screenTitle}>Settings</Text>
          <Text style={styles.screenSubtitle}>
            Manage your business settings, preferences and system configuration.
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Feather
            name="search"
            size={18}
            color="#64748B"
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search settings..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            clearButtonMode="while-editing"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <MaterialCommunityIcons
                name="close-circle"
                size={18}
                color="#94A3B8"
              />
            </TouchableOpacity>
          )}
        </View>

        {/* Section: Account */}
        {filteredAccountItems.length > 0 && (
          <>
            <Text style={styles.sectionHeading}>Account</Text>
            <View style={styles.groupContainer}>
              {filteredAccountItems.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.menuCard}
                  activeOpacity={0.7}
                  onPress={() => router.push(item.route as any)}
                >
                  <View style={styles.menuLeft}>
                    <MaterialCommunityIcons
                      name={item.icon}
                      size={24}
                      color="#1800ad"
                    />
                    <Text style={styles.menuLabel}>{item.label}</Text>
                  </View>
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={22}
                    color="#1800ad"
                  />
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {/* Section: Legal */}
        {filteredLegalItems.length > 0 && (
          <>
            <Text style={styles.sectionHeading}>Legal</Text>
            <View style={styles.groupContainer}>
              {filteredLegalItems.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.menuCard}
                  activeOpacity={0.7}
                  onPress={() => router.push(item.route as any)}
                >
                  <View style={styles.menuLeft}>
                    <MaterialCommunityIcons
                      name={item.icon}
                      size={24}
                      color="#1800ad"
                    />
                    <Text style={styles.menuLabel}>{item.label}</Text>
                  </View>
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={22}
                    color="#1800ad"
                  />
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {/* Empty Search Result */}
        {filteredAccountItems.length === 0 &&
          filteredLegalItems.length === 0 && (
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons
                name="magnify-remove-outline"
                size={40}
                color="#94A3B8"
              />
              <Text style={styles.emptyText}>No matching settings found</Text>
            </View>
          )}

        {/* Log out Trigger */}
        <TouchableOpacity
          style={styles.logoutTrigger}
          activeOpacity={0.7}
          onPress={() => setIsLogoutModalVisible(true)}
        >
          <MaterialCommunityIcons name="logout" size={22} color="#FFFFFF" />
          <Text style={styles.logoutTriggerText}>Log out</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Logout Confirmation Bottom Modal */}
      <Modal
        visible={isLogoutModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsLogoutModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconBadge}>
              <MaterialCommunityIcons
                name="logout-variant"
                size={28}
                color="#D97706"
              />
            </View>

            <Text style={styles.modalTitle}>Log out?</Text>
            <Text style={styles.modalSubtitle}>
              You’ll need your email and password to return.
            </Text>

            <TouchableOpacity
              style={styles.modalLogoutBtn}
              activeOpacity={0.85}
              onPress={handleConfirmLogout}
            >
              <Text style={styles.modalLogoutBtnText}>Log Out</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalCancelBtn}
              activeOpacity={0.8}
              onPress={() => setIsLogoutModalVisible(false)}
            >
              <Text style={styles.modalCancelBtnText}>Cancel</Text>
            </TouchableOpacity>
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
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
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
    fontSize: 13,
    lineHeight: 18,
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
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F1F5F9",
    borderRadius: 8,
    paddingHorizontal: 14,
    height: 48,
    marginTop: 6,
    marginBottom: 20,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#0F172A",
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1800ad",
    marginBottom: 12,
  },
  groupContainer: {
    gap: 10,
    marginBottom: 24,
  },
  menuCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1.2,
    borderColor: "#DBEAFE",
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 15,
    backgroundColor: "#F1F5F9",
  },
  menuLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  menuLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1800ad",
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: 32,
    gap: 8,
  },
  emptyText: {
    fontSize: 14,
    color: "#64748B",
    fontWeight: "500",
  },
  logoutTrigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    marginTop: 8,
    marginBottom: 20,
    borderRadius: 100,
    width: 200,
    alignSelf: "center",
    backgroundColor: "#EF4444",
  },
  logoutTriggerText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  modalCard: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
  },
  modalIconBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#FFFBEB",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#EF4444",
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: "#475569",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  modalLogoutBtn: {
    
    height: 52,
    backgroundColor: "#EF4444",
    
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
    borderRadius: 100,
    width: 200,
    alignSelf: "center",
  },
  modalLogoutBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    
  },
  modalCancelBtn: {
    height: 52,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#1800ad",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 100,
    width: 200,
    alignSelf: "center",
  },
  modalCancelBtnText: {
    color: "#1800ad",
    fontSize: 16,
    fontWeight: "700",
  },
});
