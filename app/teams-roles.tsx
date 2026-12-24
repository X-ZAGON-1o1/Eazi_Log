import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  RefreshControl,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

type StaffRole = "Owner" | "Manager" | "Staff";
type MemberStatus = "Active" | "Pending Approval";
type TabFilter = "All" | "Active" | "Pending";
type InviteMode = "email" | "link";

interface TeamMember {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: StaffRole;
  status: MemberStatus;
  invitedBy?: string;
  lastActive?: string;
}

const ADMIN_ASSIGNABLE_ROLES: StaffRole[] = ["Staff", "Manager", "Owner"];

export default function TeamManagementScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, token: authToken } = useAuth();

  const userRole = (user?.role || "").toLowerCase();
  const isAdmin =
    userRole === "owner" || userRole === "admin" || userRole === "manager";

  const [activeTab, setActiveTab] = useState<TabFilter>("All");

  // Modal States
  const [isInviteModalVisible, setIsInviteModalVisible] = useState(false);
  const [inviteMode, setInviteMode] = useState<InviteMode>("email");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedRole, setSelectedRole] = useState<StaffRole>("Staff");

  // Generated Link state
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Fetch Team Roster
  const {
    data: members = [],
    isLoading,
    isRefetching,
    refetch,
  } = useQuery<TeamMember[]>({
    queryKey: ["team-members", user?.id],
    queryFn: async () => {
      const res = await api.get("/api/team/members", {
        headers: {
          Authorization: authToken ? `Bearer ${authToken}` : undefined,
          "x-user-id": user?.id,
        },
      });
      const raw = res.data?.data || res.data?.members || res.data;
      return Array.isArray(raw) ? raw : [];
    },
    enabled: Boolean(user?.id),
    staleTime: 1000 * 15,
  });

  const pendingMembers = useMemo(
    () => members.filter((m) => m.status === "Pending Approval"),
    [members],
  );
  const activeMembers = useMemo(
    () => members.filter((m) => m.status !== "Pending Approval"),
    [members],
  );

  const filteredList = useMemo(() => {
    if (activeTab === "Pending") return pendingMembers;
    if (activeTab === "Active") return activeMembers;
    return members;
  }, [activeTab, members, pendingMembers, activeMembers]);

  // Mutation 1: Direct Email Invite
  const emailInviteMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        role: isAdmin ? selectedRole : "Staff",
      };
      const res = await api.post("/api/team/invite", payload, {
        headers: {
          Authorization: authToken ? `Bearer ${authToken}` : undefined,
          "x-user-id": user?.id,
        },
      });
      return res.data;
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["team-members"] });
      setIsInviteModalVisible(false);
      resetModalState();
      Alert.alert(
        isAdmin ? "Staff Member Added" : "Invite Sent for Approval",
        data?.message ||
          (isAdmin ? "User is now active." : "Sent to Admin for review."),
      );
    },
    onError: (err: any) => {
      Alert.alert(
        "Invite Failed",
        err?.response?.data?.message ||
          err?.message ||
          "Could not submit invite.",
      );
    },
  });

  // Mutation 2: Generate Shareable Link
  const createLinkMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post(
        "/api/team/invite-link",
        {
          role: isAdmin ? selectedRole : "Staff",
        },
        {
          headers: {
            Authorization: authToken ? `Bearer ${authToken}` : undefined,
            "x-user-id": user?.id,
          },
        },
      );
      return res.data;
    },
    onSuccess: (resData: any) => {
      const token =
        resData?.token || resData?.data?.token || resData?.inviteToken;
      const url =
        resData?.inviteUrl ||
        resData?.data?.inviteUrl ||
        (token ? `stockwise://register?token=${token}` : null);

      if (url) {
        setGeneratedLink(url);
      } else {
        Alert.alert("Notice", "Link created but URL was empty. Please retry.");
      }
    },
    onError: (err: any) => {
      Alert.alert(
        "Error",
        err?.response?.data?.message ||
          err?.message ||
          "Could not generate link.",
      );
    },
  });

  // Mutation 3: Admin Status Approvals
  const reviewMutation = useMutation({
    mutationFn: async ({
      id,
      action,
    }: {
      id: string;
      action: "approve" | "reject";
    }) => {
      const res = await api.patch(
        `/api/team/members/${id}/status`,
        { action },
        {
          headers: {
            Authorization: authToken ? `Bearer ${authToken}` : undefined,
            "x-user-id": user?.id,
          },
        },
      );
      return res.data;
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["team-members"] });
      queryClient.invalidateQueries({ queryKey: ["user-profile"] });
      Alert.alert("Decision Recorded", data?.message || "Status updated.");
    },
    onError: (err: any) => {
      Alert.alert(
        "Action Failed",
        err?.response?.data?.message || "Failed to update status.",
      );
    },
  });

  // Mutation 4: Admin Delete
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.delete(`/api/team/members/${id}`, {
        headers: {
          Authorization: authToken ? `Bearer ${authToken}` : undefined,
          "x-user-id": user?.id,
        },
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team-members"] });
      Alert.alert("Removed", "Team member removed.");
    },
  });

  const resetModalState = () => {
    setName("");
    setEmail("");
    setPhone("");
    setSelectedRole("Staff");
    setGeneratedLink(null);
    setCopied(false);
    setInviteMode("email");
  };

  const handleCopyLink = async () => {
    if (!generatedLink) return;
    await Clipboard.setStringAsync(generatedLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleShareLink = async () => {
    if (!generatedLink) return;
    try {
      await Share.share({
        message: `Join our Storewise team as a ${isAdmin ? selectedRole : "Staff/Sales Attendant"}. Register here: ${generatedLink}`,
      });
    } catch (e) {
      console.error(e);
    }
  };

  const getRoleBadgeStyle = (role: StaffRole) => {
    switch (role) {
      case "Owner":
        return { bg: "#EFF6FF", text: "#1E40AF" };
      case "Manager":
        return { bg: "#FEF3C7", text: "#B45309" };
      case "Staff":
      default:
        return { bg: "#DCFCE7", text: "#15803D" };
    }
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
        <Text style={styles.topBarTitle}>Team & Roles</Text>
        <View style={{ width: 32 }} />
      </View>

      {/* Role Context Banner */}
      <View
        style={[
          styles.contextBanner,
          isAdmin ? styles.bannerAdmin : styles.bannerAttendant,
        ]}
      >
        <Feather
          name={isAdmin ? "shield" : "info"}
          size={16}
          color={isAdmin ? "#1E40AF" : "#64748B"}
          style={{ marginTop: 2 }}
        />
        <View style={{ flex: 1 }}>
          <Text
            style={[styles.contextBannerTitle, isAdmin && { color: "#1E40AF" }]}
          >
            {isAdmin ? "Admin Governance Mode" : "Staff Access Mode"}
          </Text>
          <Text style={styles.contextBannerText}>
            {isAdmin
              ? "Tap any member to configure their permissions. You can approve or reject pending staff invites below."
              : "Tap any member to view assigned permissions. Pending members require Admin approval."}
          </Text>
        </View>
      </View>

      {/* Action Header */}
      <View style={styles.actionHeader}>
        <View>
          <Text style={styles.sectionHeading}>Team Directory</Text>
          <Text style={styles.sectionSubtitle}>
            {activeMembers.length} active • {pendingMembers.length} pending
          </Text>
        </View>

        <TouchableOpacity
          style={styles.inviteBtn}
          activeOpacity={0.85}
          onPress={() => {
            resetModalState();
            setIsInviteModalVisible(true);
          }}
        >
          <Ionicons
            name="person-add-outline"
            size={16}
            color="#FFFFFF"
            style={{ marginRight: 6 }}
          />
          <Text style={styles.inviteBtnText}>Invite Staff</Text>
        </TouchableOpacity>
      </View>

      {/* Filter Tabs */}
      <View style={styles.tabsRow}>
        {(["All", "Active", "Pending"] as TabFilter[]).map((tab) => {
          const isSelected = activeTab === tab;
          const count =
            tab === "All"
              ? members.length
              : tab === "Active"
                ? activeMembers.length
                : pendingMembers.length;

          return (
            <TouchableOpacity
              key={tab}
              style={[styles.tabChip, isSelected && styles.tabChipActive]}
              onPress={() => setActiveTab(tab)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.tabChipText,
                  isSelected && styles.tabChipTextActive,
                ]}
              >
                {tab} ({count})
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Directory List */}
      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#1800ad" />
        </View>
      ) : (
        <FlatList
          data={filteredList}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor="#1800ad"
            />
          }
          renderItem={({ item }) => {
            const isPending = item.status === "Pending Approval";
            const badge = getRoleBadgeStyle(item.role);

            // Strictly check ID match so another user's Owner card never overrides with current user's name
            const isSelf = String(item.id) === String(user?.id);

            const displayName = isSelf && user?.name ? user.name : item.name;
            const displayEmail =
              isSelf && user?.email ? user.email : item.email;
            const displayPhone =
              isSelf && (user as any)?.phone ? (user as any).phone : item.phone;

            return (
              <TouchableOpacity
                style={[
                  styles.memberCard,
                  isPending && styles.pendingCardBorder,
                ]}
                activeOpacity={0.7}
                onPress={() => {
                  router.push({
                    pathname: "/custom-permissions" as any,
                    params: {
                      id: item.id,
                      name: displayName,
                      role: item.role,
                      email: displayEmail,
                      phone: displayPhone || "",
                    },
                  });
                }}
              >
                <View style={styles.cardMainRow}>
                  <View
                    style={[
                      styles.avatarWrap,
                      isPending && { backgroundColor: "#F59E0B" },
                    ]}
                  >
                    <Text style={styles.avatarText}>
                      {(displayName || "User").slice(0, 2).toUpperCase()}
                    </Text>
                  </View>

                  <View style={styles.memberInfo}>
                    <View style={styles.nameRow}>
                      <Text style={styles.memberName} numberOfLines={1}>
                        {displayName} {isSelf && "(You)"}
                      </Text>
                      <View
                        style={[
                          styles.roleBadge,
                          { backgroundColor: badge.bg },
                        ]}
                      >
                        <Text
                          style={[styles.roleBadgeText, { color: badge.text }]}
                        >
                          {item.role}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.memberEmail}>{displayEmail}</Text>
                    {displayPhone ? (
                      <Text style={styles.memberPhone}>{displayPhone}</Text>
                    ) : null}

                    <View style={styles.statusRow}>
                      <View
                        style={[
                          styles.statusDot,
                          {
                            backgroundColor: isPending ? "#D97706" : "#16A34A",
                          },
                        ]}
                      />
                      <Text
                        style={[
                          styles.statusText,
                          isPending && { color: "#B45309", fontWeight: "700" },
                        ]}
                      >
                        {item.status}
                      </Text>
                      {item.invitedBy ? (
                        <Text style={styles.invitedByText}>
                          • by {item.invitedBy}
                        </Text>
                      ) : null}
                    </View>
                  </View>

                  {/* Admin Trash button */}
                  {isAdmin && !isSelf && !isPending && item.role !== "Owner" ? (
                    <TouchableOpacity
                      style={styles.trashBtn}
                      onPress={(e) => {
                        e.stopPropagation();
                        Alert.alert(
                          "Remove Member",
                          `Remove ${displayName} from store?`,
                          [
                            { text: "Cancel", style: "cancel" },
                            {
                              text: "Remove",
                              style: "destructive",
                              onPress: () => deleteMutation.mutate(item.id),
                            },
                          ],
                        );
                      }}
                      activeOpacity={0.7}
                    >
                      <Feather name="trash-2" size={17} color="#DC2626" />
                    </TouchableOpacity>
                  ) : (
                    <MaterialCommunityIcons
                      name="chevron-right"
                      size={22}
                      color="#94A3B8"
                    />
                  )}
                </View>

                {/* Approve / Reject actions for Pending entries */}
                {isPending && (
                  <View style={styles.pendingActionTray}>
                    {isAdmin ? (
                      <>
                        <TouchableOpacity
                          style={styles.approveBtn}
                          activeOpacity={0.8}
                          onPress={(e) => {
                            e.stopPropagation();
                            reviewMutation.mutate({
                              id: item.id,
                              action: "approve",
                            });
                          }}
                          disabled={reviewMutation.isPending}
                        >
                          <Feather
                            name="check"
                            size={14}
                            color="#FFFFFF"
                            style={{ marginRight: 4 }}
                          />
                          <Text style={styles.approveBtnText}>
                            Approve & Activate
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.rejectBtn}
                          activeOpacity={0.8}
                          onPress={(e) => {
                            e.stopPropagation();
                            reviewMutation.mutate({
                              id: item.id,
                              action: "reject",
                            });
                          }}
                          disabled={reviewMutation.isPending}
                        >
                          <Feather
                            name="x"
                            size={14}
                            color="#DC2626"
                            style={{ marginRight: 4 }}
                          />
                          <Text style={styles.rejectBtnText}>Reject</Text>
                        </TouchableOpacity>
                      </>
                    ) : (
                      <View style={styles.attendantPendingNotice}>
                        <Feather name="clock" size={13} color="#B45309" />
                        <Text style={styles.attendantPendingNoticeText}>
                          Awaiting Admin review. Only Admins can approve this.
                        </Text>
                      </View>
                    )}
                  </View>
                )}
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* Invite Modal */}
      <Modal
        visible={isInviteModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsInviteModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Invite Team Member</Text>
              <TouchableOpacity onPress={() => setIsInviteModalVisible(false)}>
                <MaterialCommunityIcons
                  name="close"
                  size={24}
                  color="#1800ad"
                />
              </TouchableOpacity>
            </View>

            <View style={styles.modeToggleRow}>
              <TouchableOpacity
                style={[
                  styles.modeToggleBtn,
                  inviteMode === "email" && styles.modeToggleBtnActive,
                ]}
                onPress={() => setInviteMode("email")}
                activeOpacity={0.8}
              >
                <Feather
                  name="mail"
                  size={14}
                  color={inviteMode === "email" ? "#FFFFFF" : "#1800ad"}
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={[
                    styles.modeToggleText,
                    inviteMode === "email" && styles.modeToggleTextActive,
                  ]}
                >
                  Send Email
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modeToggleBtn,
                  inviteMode === "link" && styles.modeToggleBtnActive,
                ]}
                onPress={() => {
                  setInviteMode("link");
                  if (!generatedLink) createLinkMutation.mutate();
                }}
                activeOpacity={0.8}
              >
                <Feather
                  name="link"
                  size={14}
                  color={inviteMode === "link" ? "#FFFFFF" : "#1800ad"}
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={[
                    styles.modeToggleText,
                    inviteMode === "link" && styles.modeToggleTextActive,
                  ]}
                >
                  Invite Link
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>
              Role to Assign upon Registration
            </Text>
            {isAdmin ? (
              <View style={styles.rolePickerRow}>
                {ADMIN_ASSIGNABLE_ROLES.map((r) => {
                  const isSelected = selectedRole === r;
                  return (
                    <TouchableOpacity
                      key={r}
                      style={[
                        styles.roleSelectChip,
                        isSelected && styles.roleSelectChipActive,
                      ]}
                      onPress={() => {
                        setSelectedRole(r);
                        if (inviteMode === "link") setGeneratedLink(null);
                      }}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.roleSelectChipText,
                          isSelected && styles.roleSelectChipTextActive,
                        ]}
                      >
                        {r}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              <View style={styles.fixedRoleBox}>
                <Text style={styles.fixedRoleText}>
                  Sales Attendant (Default for staff proposals)
                </Text>
              </View>
            )}

            {inviteMode === "email" ? (
              <>
                <Text style={styles.fieldLabel}>Full Name *</Text>
                <TextInput
                  style={styles.inputField}
                  placeholder="e.g. Samuel Ade"
                  placeholderTextColor="#94A3B8"
                  value={name}
                  onChangeText={setName}
                />

                <Text style={styles.fieldLabel}>Email Address *</Text>
                <TextInput
                  style={styles.inputField}
                  placeholder="colleague@storewise.com"
                  placeholderTextColor="#94A3B8"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                />

                <Text style={styles.fieldLabel}>Phone Number (Optional)</Text>
                <TextInput
                  style={styles.inputField}
                  placeholder="+234 800 000 0000"
                  placeholderTextColor="#94A3B8"
                  keyboardType="phone-pad"
                  value={phone}
                  onChangeText={setPhone}
                />

                <TouchableOpacity
                  style={[
                    styles.submitBtn,
                    emailInviteMutation.isPending && styles.btnDisabled,
                  ]}
                  onPress={() => {
                    if (!name.trim() || !email.trim()) {
                      Alert.alert(
                        "Required Fields",
                        "Please enter a name and email.",
                      );
                      return;
                    }
                    emailInviteMutation.mutate();
                  }}
                  disabled={emailInviteMutation.isPending}
                  activeOpacity={0.85}
                >
                  {emailInviteMutation.isPending ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.submitBtnText}>
                      {isAdmin
                        ? "Add Member Directly"
                        : "Send for Admin Approval"}
                    </Text>
                  )}
                </TouchableOpacity>
              </>
            ) : (
              <View style={styles.linkModeContainer}>
                <View style={styles.linkInfoBanner}>
                  <Feather name="info" size={14} color="#1800ad" />
                  <Text style={styles.linkInfoBannerText}>
                    Anyone with this link will automatically register as{" "}
                    <Text style={{ fontWeight: "800" }}>
                      {isAdmin ? selectedRole : "Staff/Sales Attendant"}
                    </Text>
                    .{!isAdmin && " Account will require Admin approval."}
                  </Text>
                </View>

                {createLinkMutation.isPending ? (
                  <View style={{ paddingVertical: 24, alignItems: "center" }}>
                    <ActivityIndicator color="#1800ad" />
                    <Text
                      style={{ fontSize: 12, color: "#64748B", marginTop: 8 }}
                    >
                      Generating secure invite link...
                    </Text>
                  </View>
                ) : generatedLink ? (
                  <>
                    <View style={styles.linkBox}>
                      <Text style={styles.linkText} numberOfLines={1}>
                        {generatedLink}
                      </Text>
                    </View>

                    <View style={styles.linkActionRow}>
                      <TouchableOpacity
                        style={[styles.linkBtn, styles.copyBtn]}
                        onPress={handleCopyLink}
                        activeOpacity={0.8}
                      >
                        <Feather
                          name={copied ? "check" : "copy"}
                          size={15}
                          color={copied ? "#16A34A" : "#1800ad"}
                        />
                        <Text
                          style={[
                            styles.linkBtnText,
                            copied && { color: "#16A34A" },
                          ]}
                        >
                          {copied ? "Copied!" : "Copy Link"}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.linkBtn, styles.shareBtn]}
                        onPress={handleShareLink}
                        activeOpacity={0.8}
                      >
                        <Feather name="share-2" size={15} color="#FFFFFF" />
                        <Text
                          style={[styles.linkBtnText, { color: "#FFFFFF" }]}
                        >
                          Share Link
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </>
                ) : (
                  <TouchableOpacity
                    style={styles.generateLinkBtn}
                    onPress={() => createLinkMutation.mutate()}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.generateLinkBtnText}>
                      Generate Link for {selectedRole}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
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
  contextBanner: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
    borderBottomWidth: 1,
  },
  bannerAdmin: { backgroundColor: "#EFF6FF", borderBottomColor: "#DBEAFE" },
  bannerAttendant: { backgroundColor: "#F8FAFC", borderBottomColor: "#E2E8F0" },
  contextBannerTitle: { fontSize: 13, fontWeight: "700", color: "#1800ad" },
  contextBannerText: {
    fontSize: 12,
    color: "#475569",
    lineHeight: 16,
    marginTop: 2,
  },
  actionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  sectionHeading: { fontSize: 20, fontWeight: "800", color: "#1800ad" },
  sectionSubtitle: { fontSize: 12, color: "#64748B", marginTop: 2 },
  inviteBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1800ad",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  inviteBtnText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  tabsRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 12,
  },
  tabChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#F1F5F9",
  },
  tabChipActive: { backgroundColor: "#1800ad" },
  tabChipText: { fontSize: 12, fontWeight: "600", color: "#64748B" },
  tabChipTextActive: { color: "#FFFFFF", fontWeight: "700" },
  listContent: { paddingHorizontal: 20, paddingBottom: 40, gap: 12 },
  memberCard: {
    backgroundColor: "#F1F5F9",
    borderWidth: 1.2,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    padding: 14,
  },
  pendingCardBorder: { borderColor: "#FDE68A", backgroundColor: "#FFFDF5" },
  cardMainRow: { flexDirection: "row", alignItems: "center" },
  avatarWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#1800ad",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  avatarText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  memberInfo: { flex: 1 },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 2,
  },
  memberName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1800ad",
    maxWidth: 140,
  },
  roleBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  roleBadgeText: { fontSize: 10, fontWeight: "800" },
  memberEmail: { fontSize: 12, color: "#64748B" },
  memberPhone: { fontSize: 11, color: "#94A3B8", marginTop: 1 },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 6,
    flexWrap: "wrap",
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, color: "#64748B" },
  invitedByText: { fontSize: 10, color: "#94A3B8" },
  trashBtn: { padding: 8 },
  pendingActionTray: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#FDE68A",
  },
  approveBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#16A34A",
    paddingVertical: 7,
    borderRadius: 6,
  },
  approveBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  rejectBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#FCA5A5",
    backgroundColor: "#FEF2F2",
    flexDirection: "row",
    alignItems: "center",
  },
  rejectBtnText: { color: "#DC2626", fontSize: 12, fontWeight: "700" },
  attendantPendingNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 2,
  },
  attendantPendingNoticeText: {
    fontSize: 11,
    color: "#B45309",
    fontWeight: "500",
  },
  centerContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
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
    maxHeight: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    paddingBottom: 10,
    marginBottom: 12,
  },
  modalTitle: { fontSize: 18, fontWeight: "800", color: "#1800ad" },
  modeToggleRow: {
    flexDirection: "row",
    backgroundColor: "#F1F5F9",
    borderRadius: 8,
    padding: 3,
    marginBottom: 12,
  },
  modeToggleBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 6,
  },
  modeToggleBtnActive: { backgroundColor: "#1800ad" },
  modeToggleText: { fontSize: 12, fontWeight: "700", color: "#1800ad" },
  modeToggleTextActive: { color: "#FFFFFF" },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1800ad",
    marginBottom: 4,
    marginTop: 8,
  },
  inputField: {
    height: 46,
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    color: "#0F172A",
  },
  rolePickerRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
    marginBottom: 12,
  },
  roleSelectChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  roleSelectChipActive: { backgroundColor: "#1800ad", borderColor: "#1800ad" },
  roleSelectChipText: { fontSize: 12, fontWeight: "700", color: "#64748B" },
  roleSelectChipTextActive: { color: "#FFFFFF" },
  fixedRoleBox: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  fixedRoleText: { fontSize: 13, color: "#475569", fontWeight: "500" },
  submitBtn: {
    backgroundColor: "#1800ad",
    height: 48,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 14,
    marginBottom: 16,
  },
  btnDisabled: { opacity: 0.6 },
  submitBtnText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  linkModeContainer: { paddingVertical: 10 },
  linkInfoBanner: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: "#EFF6FF",
    padding: 10,
    borderRadius: 8,
    marginBottom: 14,
  },
  linkInfoBannerText: {
    fontSize: 12,
    color: "#1E40AF",
    flex: 1,
    lineHeight: 16,
  },
  linkBox: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  linkText: { fontSize: 13, color: "#1800ad", fontWeight: "600" },
  linkActionRow: { flexDirection: "row", gap: 10 },
  linkBtn: {
    flex: 1,
    height: 44,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  copyBtn: {
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    backgroundColor: "#FFFFFF",
  },
  shareBtn: { backgroundColor: "#1800ad" },
  linkBtnText: { fontSize: 13, fontWeight: "700", color: "#1800ad" },
  generateLinkBtn: {
    backgroundColor: "#1800ad",
    height: 46,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
  },
  generateLinkBtnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
});
