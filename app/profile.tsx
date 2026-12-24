import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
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

function ProfileScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, updateUser } = useAuth();

  const getInitialFullName = () => {
    if (user?.name) return user.name;
    const first = (user as any)?.firstName || "";
    const last = (user as any)?.lastName || "";
    return `${first} ${last}`.trim();
  };

  const [personalInfoOpen, setPersonalInfoOpen] = useState(true);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  const [fullName, setFullName] = useState(getInitialFullName());
  const [email, setEmail] = useState(user?.email || "");
  const [phoneNumber, setPhoneNumber] = useState((user as any)?.phone || "");
  const [avatarUri, setAvatarUri] = useState<string | null>(
    (user as any)?.profilePicture || (user as any)?.avatar || null,
  );
  const [userRole, setUserRole] = useState((user as any)?.role || "Owner");

  useEffect(() => {
    if (user) {
      const derivedName =
        user.name ||
        `${(user as any).firstName || ""} ${(user as any).lastName || ""}`.trim();
      if (derivedName) setFullName(derivedName);
      if (user.email) setEmail(user.email);
      if ((user as any).phone) setPhoneNumber((user as any).phone);
      if ((user as any).role) setUserRole((user as any).role);
      if ((user as any).profilePicture || (user as any).avatar) {
        setAvatarUri((user as any).profilePicture || (user as any).avatar);
      }
    }
  }, [user]);

  const getDisplayRoleTag = (role?: string) => {
    const normalized = (role || userRole || "").toLowerCase();
    if (normalized === "admin") return "Admin";
    if (normalized === "owner") return "Owner";
    if (normalized === "manager") return "Manager";
    return "Staff";
  };

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);

  // Strict Policy Check Rules
  const hasMinLength = newPassword.length >= 8;
  const hasUppercase = /[A-Z]/.test(newPassword);
  const hasLowercase = /[a-z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(newPassword);

  const isPasswordValid =
    hasMinLength && hasUppercase && hasLowercase && hasNumber && hasSpecialChar;

  const { data: serverProfile, isLoading: isLoadingProfile } = useQuery({
    queryKey: ["user-profile"],
    queryFn: async () => {
      try {
        const res = await api.get("/api/auth/me");
        return res.data?.data || res.data?.user || res.data;
      } catch {
        const res = await api.get("/api/users/profile");
        return res.data?.data || res.data?.user || res.data;
      }
    },
    staleTime: 1000 * 60,
  });

  useEffect(() => {
    if (serverProfile) {
      if (serverProfile.name && !fullName) setFullName(serverProfile.name);
      if (serverProfile.email && !email) setEmail(serverProfile.email);
      if (serverProfile.phone && !phoneNumber)
        setPhoneNumber(serverProfile.phone);
      if (
        (serverProfile.profilePicture ||
          serverProfile.avatar ||
          serverProfile.imageUrl) &&
        !avatarUri
      ) {
        setAvatarUri(
          serverProfile.profilePicture ||
            serverProfile.avatar ||
            serverProfile.imageUrl,
        );
      }
      if (serverProfile.role && !userRole) setUserRole(serverProfile.role);
    }
  }, [serverProfile]);

  const handlePickAvatar = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          "Permission Denied",
          "Please grant gallery access to change your avatar.",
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
        setAvatarUri(result.assets[0].uri);
      }
    } catch {
      Alert.alert("Error", "Could not open image picker.");
    }
  };

  const profileMutation = useMutation({
    mutationFn: async () => {
      const isNewLocalImage = avatarUri && avatarUri.startsWith("file://");
      let payload: any;
      let headers: any = {};

      if (isNewLocalImage) {
        payload = new FormData();
        payload.append("name", fullName.trim());
        payload.append("email", email.trim().toLowerCase());
        payload.append("phone", phoneNumber.trim());

        const filename = avatarUri.split("/").pop() || "profile.jpg";
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : "image/jpeg";

        payload.append("profilePicture", {
          uri: avatarUri,
          name: filename,
          type,
        } as any);

        headers["Content-Type"] = "multipart/form-data";
      } else {
        payload = {
          name: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phoneNumber.trim(),
          profilePicture: avatarUri || undefined,
        };
      }

      const candidateEndpoints = [
        { method: "put", url: "/api/auth/profile" },
        { method: "put", url: "/api/users/profile" },
        { method: "put", url: "/api/team/profile" },
        { method: "put", url: "/api/auth/updatedetails" },
      ];

      let lastError: any = null;

      for (const target of candidateEndpoints) {
        try {
          const res = await (api as any)[target.method](target.url, payload, {
            headers,
          });
          return res.data;
        } catch (err: any) {
          if (err?.response?.status === 404) {
            lastError = err;
            continue;
          }
          throw err;
        }
      }

      throw lastError || new Error("No matching profile endpoint found.");
    },
    onSuccess: async (data) => {
      const savedUser = data?.user || data?.data || {};
      const resolvedPic = savedUser.profilePicture || avatarUri;

      if (updateUser) {
        await updateUser({
          name: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phoneNumber.trim(),
          profilePicture: resolvedPic,
        });
      }

      setAvatarUri(resolvedPic);
      queryClient.invalidateQueries({ queryKey: ["team-members"] });
      queryClient.invalidateQueries({ queryKey: ["user-profile"] });
      Alert.alert("Success", "Profile details updated successfully.");
    },
    onError: (err: any) => {
      Alert.alert(
        "Update Failed",
        err?.response?.data?.message ||
          err?.message ||
          "Could not update profile.",
      );
    },
  });

  const passwordMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        currentPassword,
        newPassword,
      };
      const res = await api.put("/api/auth/change-password", payload);
      return res.data;
    },
    onSuccess: () => {
      Alert.alert("Success", "Password changed successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
    },
    onError: (err: any) => {
      Alert.alert(
        "Password Change Failed",
        err?.response?.data?.message ||
          err?.message ||
          "Failed to update password.",
      );
    },
  });

  const handleSaveProfile = () => {
    if (!fullName.trim()) {
      Alert.alert("Required", "Please enter your full name.");
      return;
    }
    profileMutation.mutate();
  };

  const handleChangePassword = () => {
    if (!currentPassword) {
      Alert.alert("Required", "Please enter your current password.");
      return;
    }
    if (!isPasswordValid) {
      Alert.alert(
        "Weak Password",
        "Please ensure your new password satisfies all the required criteria.",
      );
      return;
    }
    if (newPassword !== confirmNewPassword) {
      Alert.alert("Mismatch", "New passwords do not match.");
      return;
    }
    passwordMutation.mutate();
  };

  const displayTag = getDisplayRoleTag(userRole);
  const isStaff = displayTag === "Staff";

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

        <Text style={styles.topBarTitle}>Profile</Text>

        <View style={{ width: 24 }} />
      </View>

      {isLoadingProfile && !user ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1800ad" />
          <Text style={styles.loadingText}>Loading profile details...</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.subtitle}>
            View and manage your account details, security and preferences.
          </Text>

          {/* User Profile Card */}
          <View style={styles.profileCard}>
            <View style={styles.avatarWrap}>
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
              ) : (
                <View style={styles.avatarInitialsCircle}>
                  <Text style={styles.avatarInitialsText}>
                    {(fullName || "User").slice(0, 2).toUpperCase()}
                  </Text>
                </View>
              )}
              <TouchableOpacity
                style={styles.cameraBadge}
                activeOpacity={0.8}
                onPress={handlePickAvatar}
              >
                <MaterialCommunityIcons
                  name="camera-outline"
                  size={13}
                  color="#FFFFFF"
                />
              </TouchableOpacity>
            </View>

            <View style={styles.profileInfoCol}>
              <Text style={styles.profileName} numberOfLines={1}>
                {fullName || "User"}
              </Text>

              <View
                style={[styles.roleBadge, isStaff && styles.roleBadgeStaff]}
              >
                <Text
                  style={[
                    styles.roleBadgeText,
                    isStaff && styles.roleBadgeTextStaff,
                  ]}
                >
                  {displayTag}
                </Text>
              </View>

              <Text style={styles.contactMetaText} numberOfLines={1}>
                {email} {phoneNumber ? `• ${phoneNumber}` : ""}
              </Text>
            </View>
          </View>

          {/* Section 1: Edit Personal Information */}
          <View style={styles.accordionCard}>
            <TouchableOpacity
              style={styles.accordionHeader}
              onPress={() => setPersonalInfoOpen(!personalInfoOpen)}
              activeOpacity={0.7}
            >
              <Text style={styles.accordionTitle}>
                Edit Personal Information
              </Text>
              <MaterialCommunityIcons
                name={personalInfoOpen ? "chevron-up" : "chevron-down"}
                size={22}
                color="#1800ad"
              />
            </TouchableOpacity>

            {personalInfoOpen && (
              <View style={styles.accordionBody}>
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Full Name</Text>
                  <TextInput
                    style={styles.input}
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder="Enter full name"
                    placeholderTextColor="#94A3B8"
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Email Address</Text>
                  <TextInput
                    style={styles.input}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholder="Enter email address"
                    placeholderTextColor="#94A3B8"
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Phone Number</Text>
                  <TextInput
                    style={styles.input}
                    value={phoneNumber}
                    onChangeText={setPhoneNumber}
                    keyboardType="phone-pad"
                    placeholder="Enter phone number"
                    placeholderTextColor="#94A3B8"
                  />
                </View>

                <TouchableOpacity
                  style={[
                    styles.saveBtn,
                    profileMutation.isPending && styles.saveBtnDisabled,
                  ]}
                  onPress={handleSaveProfile}
                  disabled={profileMutation.isPending}
                  activeOpacity={0.85}
                >
                  {profileMutation.isPending ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.saveBtnText}>Save Changes</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Section 2: Change Password */}
          <View style={styles.accordionCard}>
            <TouchableOpacity
              style={styles.accordionHeader}
              onPress={() => setChangePasswordOpen(!changePasswordOpen)}
              activeOpacity={0.7}
            >
              <Text style={styles.accordionTitle}>Change Password</Text>
              <MaterialCommunityIcons
                name={changePasswordOpen ? "chevron-up" : "chevron-down"}
                size={22}
                color="#1800ad"
              />
            </TouchableOpacity>

            {changePasswordOpen && (
              <View style={styles.accordionBody}>
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Current Password</Text>
                  <View style={styles.passwordInputWrap}>
                    <TextInput
                      style={styles.passwordInput}
                      placeholder="Enter Current Password"
                      placeholderTextColor="#94A3B8"
                      secureTextEntry={!showCurrentPassword}
                      value={currentPassword}
                      onChangeText={setCurrentPassword}
                      autoCapitalize="none"
                    />
                    <TouchableOpacity
                      onPress={() =>
                        setShowCurrentPassword(!showCurrentPassword)
                      }
                      activeOpacity={0.7}
                    >
                      <MaterialCommunityIcons
                        name={
                          showCurrentPassword
                            ? "eye-outline"
                            : "eye-off-outline"
                        }
                        size={20}
                        color="#1800ad"
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>New Password</Text>
                  <View style={styles.passwordInputWrap}>
                    <TextInput
                      style={styles.passwordInput}
                      placeholder="Enter New Password"
                      placeholderTextColor="#94A3B8"
                      secureTextEntry={!showNewPassword}
                      value={newPassword}
                      onChangeText={setNewPassword}
                      autoCapitalize="none"
                    />
                    <TouchableOpacity
                      onPress={() => setShowNewPassword(!showNewPassword)}
                      activeOpacity={0.7}
                    >
                      <MaterialCommunityIcons
                        name={
                          showNewPassword ? "eye-outline" : "eye-off-outline"
                        }
                        size={20}
                        color="#1800ad"
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Password Requirements Checklist Card */}
                <View style={styles.requirementsCard}>
                  <Text style={styles.requirementsTitle}>
                    Password Requirements
                  </Text>

                  <View style={styles.reqRow}>
                    <View
                      style={[
                        styles.reqBullet,
                        hasMinLength && styles.reqBulletActive,
                      ]}
                    />
                    <Text
                      style={[
                        styles.reqText,
                        hasMinLength && styles.reqTextActive,
                      ]}
                    >
                      At least 8 characters
                    </Text>
                  </View>

                  <View style={styles.reqRow}>
                    <View
                      style={[
                        styles.reqBullet,
                        hasUppercase && styles.reqBulletActive,
                      ]}
                    />
                    <Text
                      style={[
                        styles.reqText,
                        hasUppercase && styles.reqTextActive,
                      ]}
                    >
                      One uppercase letter
                    </Text>
                  </View>

                  <View style={styles.reqRow}>
                    <View
                      style={[
                        styles.reqBullet,
                        hasLowercase && styles.reqBulletActive,
                      ]}
                    />
                    <Text
                      style={[
                        styles.reqText,
                        hasLowercase && styles.reqTextActive,
                      ]}
                    >
                      One lowercase letter
                    </Text>
                  </View>

                  <View style={styles.reqRow}>
                    <View
                      style={[
                        styles.reqBullet,
                        hasNumber && styles.reqBulletActive,
                      ]}
                    />
                    <Text
                      style={[
                        styles.reqText,
                        hasNumber && styles.reqTextActive,
                      ]}
                    >
                      One number
                    </Text>
                  </View>

                  <View style={[styles.reqRow, { marginBottom: 0 }]}>
                    <View
                      style={[
                        styles.reqBullet,
                        hasSpecialChar && styles.reqBulletActive,
                      ]}
                    />
                    <Text
                      style={[
                        styles.reqText,
                        hasSpecialChar && styles.reqTextActive,
                      ]}
                    >
                      One special character
                    </Text>
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Confirm New Password</Text>
                  <View style={styles.passwordInputWrap}>
                    <TextInput
                      style={styles.passwordInput}
                      placeholder="Confirm New Password"
                      placeholderTextColor="#94A3B8"
                      secureTextEntry={!showConfirmNewPassword}
                      value={confirmNewPassword}
                      onChangeText={setConfirmNewPassword}
                      autoCapitalize="none"
                    />
                    <TouchableOpacity
                      onPress={() =>
                        setShowConfirmNewPassword(!showConfirmNewPassword)
                      }
                      activeOpacity={0.7}
                    >
                      <MaterialCommunityIcons
                        name={
                          showConfirmNewPassword
                            ? "eye-outline"
                            : "eye-off-outline"
                        }
                        size={20}
                        color="#1800ad"
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity
                  style={[
                    styles.saveBtn,
                    passwordMutation.isPending && styles.saveBtnDisabled,
                  ]}
                  onPress={handleChangePassword}
                  disabled={passwordMutation.isPending}
                  activeOpacity={0.85}
                >
                  {passwordMutation.isPending ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.saveBtnText}>Update Password</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

export default ProfileScreen;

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
    marginBottom: 20,
    lineHeight: 18,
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
    position: "relative",
    marginRight: 14,
  },
  avatarImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1.5,
    borderColor: "#1800ad",
  },
  avatarInitialsCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#1800ad",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarInitialsText: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
  },
  cameraBadge: {
    position: "absolute",
    bottom: -2,
    right: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#1800ad",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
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
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 5,
    alignSelf: "flex-start",
    marginTop: 4,
    marginBottom: 4,
  },
  roleBadgeStaff: {
    backgroundColor: "#DCFCE7",
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1E40AF",
  },
  roleBadgeTextStaff: {
    color: "#15803D",
  },
  contactMetaText: {
    fontSize: 12,
    color: "#64748B",
  },
  accordionCard: {
    backgroundColor: "#FFFFFF",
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
    fontSize: 15,
    fontWeight: "700",
    color: "#1800ad",
  },
  accordionBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    paddingTop: 12,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  label: {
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
  passwordInputWrap: {
    height: 48,
    borderWidth: 1.2,
    borderColor: "#1800ad",
    borderRadius: 8,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  passwordInput: {
    flex: 1,
    height: "100%",
    fontSize: 14,
    color: "#0F172A",
  },
  requirementsCard: {
    borderWidth: 1.2,
    borderColor: "#DBEAFE",
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
    backgroundColor: "#F8FAFC",
  },
  requirementsTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1800ad",
    marginBottom: 8,
  },
  reqRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  reqBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#94A3B8",
    marginRight: 8,
  },
  reqBulletActive: {
    backgroundColor: "#16A34A",
  },
  reqText: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "500",
  },
  reqTextActive: {
    color: "#16A34A",
    fontWeight: "600",
  },
  saveBtn: {
    backgroundColor: "#1800ad",
    height: 48,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 6,
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
});
