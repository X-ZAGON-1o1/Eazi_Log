import {
  Feather,
  FontAwesome5,
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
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
import { useAuth } from "../../context/AuthContext";
import { api, BASE_URL } from "../../services/api";

WebBrowser.maybeCompleteAuthSession();

export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useAuth();

  // Name fields
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");

  // Business and credentials
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Role selection: Owner vs Manager
  const [accountType, setAccountType] = useState<"Owner" | "Manager">("Owner");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOAuthLoading, setIsOAuthLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Strict Password Requirement Rules
  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

  const isPasswordValid =
    hasMinLength && hasUppercase && hasLowercase && hasNumber && hasSpecialChar;

  const handleOAuthLogin = async (provider: "google" | "apple") => {
    try {
      setIsOAuthLoading(true);
      setErrorMessage("");

      const redirectUri = Linking.createURL("/oauth-callback");
      const authUrl = `${BASE_URL}/api/auth/${provider}?redirect_uri=${encodeURIComponent(
        redirectUri,
      )}`;

      const result = await WebBrowser.openAuthSessionAsync(
        authUrl,
        redirectUri,
      );

      if (result.type === "success" && result.url) {
        const parsed = Linking.parse(result.url);
        const token = (parsed.queryParams?.token as string) || null;
        const userParam = (parsed.queryParams?.user as string) || null;

        if (token) {
          await AsyncStorage.setItem("auth_token", token);
          if (userParam) {
            await AsyncStorage.setItem(
              "auth_user",
              decodeURIComponent(userParam),
            );
          }
          router.replace("/(tabs)" as any);
        } else {
          router.replace("/(tabs)" as any);
        }
      }
    } catch {
      Alert.alert(
        "OAuth Error",
        `Unable to connect to ${provider === "google" ? "Google" : "Apple"}. Please try standard registration.`,
      );
    } finally {
      setIsOAuthLoading(false);
    }
  };

  const handleSignUp = async () => {
    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !businessName.trim() ||
      !email.trim() ||
      !password ||
      !confirmPassword
    ) {
      setErrorMessage("Please fill in all fields.");
      return;
    }

    if (!isPasswordValid) {
      setErrorMessage(
        "Password must be at least 8 characters and include an uppercase letter, a lowercase letter, a number, and a special character.",
      );
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    const fullName = `${firstName.trim()} ${lastName.trim()}`;
    const cleanBusinessName = businessName.trim();

    try {
      if (register) {
        // Pass businessName directly into AuthContext
        await register({
          name: fullName,
          email: email.trim().toLowerCase(),
          password,
          role: accountType,
          businessName: cleanBusinessName,
        } as any);
      } else {
        const payload = {
          name: fullName,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          businessName: cleanBusinessName,
          companyName: cleanBusinessName,
          storeName: cleanBusinessName,
          email: email.trim().toLowerCase(),
          password,
          role: accountType,
          isAdmin: true,
        };

        const res = await api.post("/api/auth/register", payload);

        const token = res.data?.token || res.data?.data?.token;
        const user = res.data?.user || res.data?.data?.user;

        if (token) {
          await AsyncStorage.setItem("auth_token", token);
        }
        if (user) {
          await AsyncStorage.setItem("auth_user", JSON.stringify(user));
        }
      }

      // Route directly to Dashboard upon successful signup
      router.replace("/(tabs)" as any);
    } catch (err: any) {
      const serverMessage =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Registration failed. Please verify your details and connection.";
      setErrorMessage(serverMessage);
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
            onPress={() => router.push("/onboarding")}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons
              name="arrow-left"
              size={24}
              color="#1800ad"
            />
          </TouchableOpacity>

          {/* Header */}
          <View style={styles.headerContainer}>
            <Text style={styles.title}>Create your account</Text>
            <Text style={styles.subtitle}>
              Register your business as an Administrator
            </Text>
          </View>

          {/* Error Banner */}
          {errorMessage ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          <View style={styles.form}>
            {/* First Name & Last Name */}
            <View style={styles.nameRow}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>First Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="First name"
                  placeholderTextColor="#94A3B8"
                  value={firstName}
                  onChangeText={(text) => {
                    setFirstName(text);
                    if (errorMessage) setErrorMessage("");
                  }}
                  autoCapitalize="words"
                />
              </View>

              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>Last Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Last name"
                  placeholderTextColor="#94A3B8"
                  value={lastName}
                  onChangeText={(text) => {
                    setLastName(text);
                    if (errorMessage) setErrorMessage("");
                  }}
                  autoCapitalize="words"
                />
              </View>
            </View>

            {/* Business Role Selector (Owner vs Manager) */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Account Role (Admin Access)</Text>
              <View style={styles.roleSelectorRow}>
                <TouchableOpacity
                  style={[
                    styles.roleOptionCard,
                    accountType === "Owner" && styles.roleOptionCardActive,
                  ]}
                  activeOpacity={0.8}
                  onPress={() => setAccountType("Owner")}
                >
                  <MaterialCommunityIcons
                    name={
                      accountType === "Owner"
                        ? "radiobox-marked"
                        : "radiobox-blank"
                    }
                    size={20}
                    color={accountType === "Owner" ? "#1800ad" : "#94A3B8"}
                  />
                  <View style={{ marginLeft: 8 }}>
                    <Text
                      style={[
                        styles.roleOptionTitle,
                        accountType === "Owner" && styles.roleOptionTitleActive,
                      ]}
                    >
                      Business Owner
                    </Text>
                    <Text style={styles.roleOptionSub}>
                      Full Admin controls
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.roleOptionCard,
                    accountType === "Manager" && styles.roleOptionCardActive,
                  ]}
                  activeOpacity={0.8}
                  onPress={() => setAccountType("Manager")}
                >
                  <MaterialCommunityIcons
                    name={
                      accountType === "Manager"
                        ? "radiobox-marked"
                        : "radiobox-blank"
                    }
                    size={20}
                    color={accountType === "Manager" ? "#1800ad" : "#94A3B8"}
                  />
                  <View style={{ marginLeft: 8 }}>
                    <Text
                      style={[
                        styles.roleOptionTitle,
                        accountType === "Manager" &&
                          styles.roleOptionTitleActive,
                      ]}
                    >
                      Store Manager
                    </Text>
                    <Text style={styles.roleOptionSub}>
                      Inventory & Sales Admin
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>

            {/* Business Name Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Business Name *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Apex Health Enterprises"
                placeholderTextColor="#94A3B8"
                value={businessName}
                onChangeText={(text) => {
                  setBusinessName(text);
                  if (errorMessage) setErrorMessage("");
                }}
                autoCapitalize="words"
              />
            </View>

            {/* Email Address Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email Address *</Text>
              <TextInput
                style={styles.input}
                placeholder="admin@business.com"
                placeholderTextColor="#94A3B8"
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (errorMessage) setErrorMessage("");
                }}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
              />
            </View>

            {/* Password Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password *</Text>
              <View style={styles.passwordWrapper}>
                <TextInput
                  style={[styles.input, styles.passwordInput]}
                  placeholder="Enter strong password"
                  placeholderTextColor="#94A3B8"
                  value={password}
                  onChangeText={(text) => {
                    const cleanText = text.replace(/\s/g, "");
                    setPassword(cleanText);
                    if (errorMessage) setErrorMessage("");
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
                    size={22}
                    color="#475569"
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Password Requirements Checklist Box */}
            <View style={styles.requirementsCard}>
              <Text style={styles.requirementsTitle}>Password Requirements</Text>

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

            {/* Confirm Password Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Confirm Password *</Text>
              <View style={styles.passwordWrapper}>
                <TextInput
                  style={[styles.input, styles.passwordInput]}
                  placeholder="Re-type your password"
                  placeholderTextColor="#94A3B8"
                  value={confirmPassword}
                  onChangeText={(text) => {
                    const cleanText = text.replace(/\s/g, "");
                    setConfirmPassword(cleanText);
                    if (errorMessage) setErrorMessage("");
                  }}
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  style={styles.eyeIcon}
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  activeOpacity={0.7}
                >
                  <MaterialCommunityIcons
                    name={showConfirmPassword ? "eye" : "eye-off-outline"}
                    size={22}
                    color="#475569"
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Sign Up Button */}
          <TouchableOpacity
            style={[styles.signUpBtn, isSubmitting && styles.btnDisabled]}
            onPress={handleSignUp}
            disabled={isSubmitting || isOAuthLoading}
            activeOpacity={0.85}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.signUpBtnText}>Sign Up</Text>
            )}
          </TouchableOpacity>

          {/* "Join an Account" Staff Routing Button */}
          <TouchableOpacity
            style={styles.joinAccountBtn}
            onPress={() => router.push("/(auth)/join-register" as any)}
            activeOpacity={0.8}
          >
            <Feather
              name="link-2"
              size={17}
              color="#0F264C"
              style={{ marginRight: 8 }}
            />
            <Text style={styles.joinAccountBtnText}>Join an Account</Text>
          </TouchableOpacity>

          {/* Social Divider */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>Or sign up with</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Social Sign Up Buttons */}
          <View style={styles.socialRow}>
            <TouchableOpacity
              style={[styles.socialBtn, isOAuthLoading && styles.btnDisabled]}
              activeOpacity={0.7}
              onPress={() => handleOAuthLogin("google")}
              disabled={isOAuthLoading || isSubmitting}
            >
              <FontAwesome5 name="google" size={20} color="#EA4335" />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.socialBtn, isOAuthLoading && styles.btnDisabled]}
              activeOpacity={0.7}
              onPress={() => handleOAuthLogin("apple")}
              disabled={isOAuthLoading || isSubmitting}
            >
              <FontAwesome5 name="apple" size={24} color="#000000" />
            </TouchableOpacity>
          </View>

          {/* Sign In Link */}
          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity
              onPress={() => router.push("/(auth)/login")}
              activeOpacity={0.7}
            >
              <Text style={styles.signInLink}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 32,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  headerContainer: {
    alignItems: "center",
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#1800ad",
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: "#64748B",
    fontWeight: "500",
  },
  errorBox: {
    backgroundColor: "#FEE2E2",
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  errorText: {
    color: "#DC2626",
    fontSize: 13,
    textAlign: "center",
    fontWeight: "600",
  },
  form: {
    marginBottom: 20,
  },
  nameRow: {
    flexDirection: "row",
    gap: 12,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1800ad",
    marginBottom: 6,
  },
  roleSelectorRow: {
    flexDirection: "row",
    gap: 12,
  },
  roleOptionCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 8,
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    backgroundColor: "#FFFFFF",
  },
  roleOptionCardActive: {
    borderColor: "#1800ad",
    backgroundColor: "#F8FAFC",
  },
  roleOptionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#64748B",
  },
  roleOptionTitleActive: {
    color: "#1800ad",
  },
  roleOptionSub: {
    fontSize: 10,
    color: "#94A3B8",
    marginTop: 2,
  },
  input: {
    height: 50,
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 14,
    color: "#1800ad",
    backgroundColor: "#FFFFFF",
  },
  passwordWrapper: {
    position: "relative",
    justifyContent: "center",
  },
  passwordInput: {
    paddingRight: 50,
  },
  eyeIcon: {
    position: "absolute",
    right: 14,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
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
  signUpBtn: {
    backgroundColor: "#1800ad",
    height: 50,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  btnDisabled: {
    opacity: 0.7,
  },
  signUpBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  joinAccountBtn: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    height: 50,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: "#1800ad",
    backgroundColor: "#FFFFFF",
    marginBottom: 20,
  },
  joinAccountBtnText: {
    color: "#1800ad",
    fontSize: 15,
    fontWeight: "700",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#E2E8F0",
  },
  dividerText: {
    marginHorizontal: 12,
    color: "#64748B",
    fontSize: 13,
    fontWeight: "500",
  },
  socialRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 16,
    marginBottom: 20,
  },
  socialBtn: {
    flex: 1,
    maxWidth: 150,
    height: 46,
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  footerText: {
    fontSize: 14,
    color: "#475569",
  },
  signInLink: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1800ad",
  },
});