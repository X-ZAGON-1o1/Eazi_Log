import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "../../services/api";

export default function JoinRegisterScreen() {
  const router = useRouter();

  // Invite verification
  const [inviteInput, setInviteInput] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifiedData, setVerifiedData] = useState<{
    token: string;
    role: string;
    businessName: string;
    createdBy: string;
  } | null>(null);

  // Staff credentials
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Strict Password Requirement Rules
  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

  const isPasswordValid =
    hasMinLength && hasUppercase && hasLowercase && hasNumber && hasSpecialChar;

  const extractToken = (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed.includes("token="))
      return trimmed.split("token=")[1].split("&")[0];
    if (trimmed.includes("/join/"))
      return trimmed.split("/join/")[1].split("/")[0];
    if (trimmed.includes("/")) return trimmed.split("/").pop() || trimmed;
    return trimmed;
  };

  const handlePaste = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      if (text) setInviteInput(text.trim());
    } catch {
      Alert.alert("Error", "Unable to paste from clipboard.");
    }
  };

  const handleVerifyInvite = async () => {
    const raw = inviteInput.trim();
    if (!raw) {
      Alert.alert("Required", "Please enter your invite link or code.");
      return;
    }

    const token = extractToken(raw);

    try {
      setIsVerifying(true);
      const res = await api.post("/api/team/verify-invite", {
        inviteLink: raw,
        token,
      });

      const data = res.data;
      setVerifiedData({
        token: data.token || token,
        role: data.role || "Attendant",
        businessName: data.businessName || "Storewise Pharmacy",
        createdBy: data.createdBy || "Store Admin",
      });
    } catch (err: any) {
      Alert.alert(
        "Invalid Link",
        err?.response?.data?.message ||
          "Could not verify link. Please check with your store administrator.",
      );
    } finally {
      setIsVerifying(false);
    }
  };

  const handleRegisterStaff = async () => {
    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !email.trim() ||
      !password ||
      !confirmPassword
    ) {
      Alert.alert("Incomplete Fields", "Please fill in all personal details.");
      return;
    }

    if (!isPasswordValid) {
      Alert.alert(
        "Weak Password",
        "Password must be at least 8 characters and include an uppercase letter, a lowercase letter, a number, and a special character.",
      );
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert("Mismatch", "Passwords do not match.");
      return;
    }

    try {
      setIsSubmitting(true);
      const fullName = `${firstName.trim()} ${lastName.trim()}`;

      const res = await api.post("/api/auth/register-invite", {
        token: verifiedData?.token,
        name: fullName,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim().toLowerCase(),
        password,
      });

      const token = res.data?.token;
      const user = res.data?.user;

      if (token) await AsyncStorage.setItem("auth_token", token);
      if (user) await AsyncStorage.setItem("auth_user", JSON.stringify(user));

      Alert.alert(
        "Account Created",
        res.data?.message || "Your account has been created successfully.",
        [{ text: "Continue", onPress: () => router.replace("/(tabs)" as any) }],
      );
    } catch (err: any) {
      Alert.alert(
        "Error",
        err?.response?.data?.message || "Failed to complete registration.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Back Button */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons
              name="arrow-left"
              size={24}
              color="#1800ad"
            />
          </TouchableOpacity>

          <View style={styles.headerContainer}>
            <Text style={styles.title}>Join as a Staff Member</Text>
            <Text style={styles.subtitle}>
              Connect with your store administrator via your unique invitation
              link.
            </Text>
          </View>

          {/* STEP 1: VERIFY INVITE LINK */}
          {!verifiedData ? (
            <View style={styles.cardBox}>
              <Text style={styles.stepTitle}>
                Step 1: Enter your invite link
              </Text>
              <Text style={styles.stepSubtitle}>
                Paste the invite URL or token sent by your store owner or
                manager.
              </Text>

              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.linkInput}
                  value={inviteInput}
                  onChangeText={setInviteInput}
                  placeholder="e.g. stockwise://register?token=INV_XXXX"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  style={styles.pasteBtn}
                  onPress={handlePaste}
                  activeOpacity={0.7}
                >
                  <Feather
                    name="clipboard"
                    size={14}
                    color="#1800ad"
                    style={{ marginRight: 4 }}
                  />
                  <Text style={styles.pasteBtnText}>Paste</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[styles.primaryBtn, isVerifying && styles.btnDisabled]}
                onPress={handleVerifyInvite}
                disabled={isVerifying}
                activeOpacity={0.85}
              >
                {isVerifying ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Verify Invitation</Text>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            /* STEP 2: COMPLETE STAFF PROFILE */
            <View>
              {/* Verified Badge Header */}
              <View style={styles.verifiedHeaderBox}>
                <View style={styles.verifiedRow}>
                  <MaterialCommunityIcons
                    name="check-decagram"
                    size={22}
                    color="#16A34A"
                  />
                  <Text style={styles.verifiedStoreName}>
                    {verifiedData.businessName}
                  </Text>
                </View>
                <View style={styles.fixedRolePill}>
                  <Text style={styles.fixedRolePillText}>
                    Assigned Role: {verifiedData.role} (Fixed)
                  </Text>
                </View>
              </View>

              {/* Form: Names, Email, Password */}
              <View style={styles.nameRow}>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.label}>First Name</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="First name"
                    placeholderTextColor="#94A3B8"
                    value={firstName}
                    onChangeText={setFirstName}
                    autoCapitalize="words"
                  />
                </View>

                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Last Name</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Last name"
                    placeholderTextColor="#94A3B8"
                    value={lastName}
                    onChangeText={setLastName}
                    autoCapitalize="words"
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email Address</Text>
                <TextInput
                  style={styles.input}
                  placeholder="staff@storewise.com"
                  placeholderTextColor="#94A3B8"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Create Password</Text>
                <View style={styles.passwordWrapper}>
                  <TextInput
                    style={[styles.input, styles.passwordInput]}
                    placeholder="Enter strong password"
                    placeholderTextColor="#94A3B8"
                    value={password}
                    onChangeText={(text) => {
                      const cleanText = text.replace(/\s/g, "");
                      setPassword(cleanText);
                    }}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                  />
                  <TouchableOpacity
                    style={styles.eyeIcon}
                    onPress={() => setShowPassword(!showPassword)}
                    activeOpacity={0.7}
                  >
                    <MaterialCommunityIcons
                      name={showPassword ? "eye" : "eye-off-outline"}
                      size={20}
                      color="#475569"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Password Requirements Checklist Box */}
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
                    style={[styles.reqText, hasNumber && styles.reqTextActive]}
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

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Confirm Password</Text>
                <View style={styles.passwordWrapper}>
                  <TextInput
                    style={[styles.input, styles.passwordInput]}
                    placeholder="Re-type your password"
                    placeholderTextColor="#94A3B8"
                    value={confirmPassword}
                    onChangeText={(text) => {
                      const cleanText = text.replace(/\s/g, "");
                      setConfirmPassword(cleanText);
                    }}
                    secureTextEntry={!showConfirmPassword}
                    autoCapitalize="none"
                  />
                  <TouchableOpacity
                    style={styles.eyeIcon}
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    activeOpacity={0.7}
                  >
                    <MaterialCommunityIcons
                      name={showConfirmPassword ? "eye" : "eye-off-outline"}
                      size={20}
                      color="#475569"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.primaryBtn, isSubmitting && styles.btnDisabled]}
                onPress={handleRegisterStaff}
                disabled={isSubmitting}
                activeOpacity={0.85}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    Complete Registration
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.resetLinkBtn}
                onPress={() => setVerifiedData(null)}
                activeOpacity={0.7}
              >
                <Text style={styles.resetLinkText}>
                  Use a different invite link
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  keyboardView: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 32 },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  headerContainer: { alignItems: "center", marginBottom: 24 },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: "#1800ad",
    textAlign: "center",
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 18,
  },
  cardBox: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1.2,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  stepTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1800ad",
    marginBottom: 4,
  },
  stepSubtitle: {
    fontSize: 12,
    color: "#64748B",
    marginBottom: 14,
    lineHeight: 16,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.2,
    borderColor: "#1800ad",
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 48,
    marginBottom: 16,
  },
  linkInput: { flex: 1, fontSize: 13, color: "#1800ad" },
  pasteBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  pasteBtnText: { fontSize: 12, fontWeight: "700", color: "#1800ad" },
  verifiedHeaderBox: {
    backgroundColor: "#F0FDF4",
    borderWidth: 1.2,
    borderColor: "#BBF7D0",
    borderRadius: 10,
    padding: 14,
    marginBottom: 18,
  },
  verifiedRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  verifiedStoreName: { fontSize: 16, fontWeight: "800", color: "#166534" },
  fixedRolePill: {
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
    alignSelf: "flex-start",
    marginTop: 6,
  },
  fixedRolePillText: { fontSize: 11, fontWeight: "700", color: "#15803D" },
  nameRow: { flexDirection: "row", gap: 12 },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: "700", color: "#0F264C", marginBottom: 6 },
  input: {
    height: 48,
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingHorizontal: 14,
    fontSize: 14,
    color: "#1800ad",
  },
  passwordWrapper: { position: "relative", justifyContent: "center" },
  passwordInput: { paddingRight: 44 },
  eyeIcon: {
    position: "absolute",
    right: 12,
    height: 40,
    justifyContent: "center",
  },
  requirementsCard: {
    borderWidth: 1.2,
    borderColor: "#DBEAFE",
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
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
  primaryBtn: {
    backgroundColor: "#1800ad",
    height: 50,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 6,
  },
  btnDisabled: { opacity: 0.6 },
  primaryBtnText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  resetLinkBtn: { alignItems: "center", paddingVertical: 14 },
  resetLinkText: { fontSize: 13, color: "#64748B", fontWeight: "600" },
});
