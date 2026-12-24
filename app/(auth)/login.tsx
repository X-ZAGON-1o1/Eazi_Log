import { FontAwesome5, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios"; // Ensure axios is available for standalone recovery requests if needed
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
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
import { BASE_URL } from "../../services/api";

WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOAuthLoading, setIsOAuthLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Prefill previously entered email if saved
  useEffect(() => {
    const loadLastEmail = async () => {
      try {
        const savedEmail = await AsyncStorage.getItem("last_login_email");
        if (savedEmail) {
          setEmail(savedEmail);
        }
      } catch {
        // Silently continue
      }
    };
    loadLastEmail();
  }, []);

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
        }
      }
    } catch {
      Alert.alert(
        "OAuth Error",
        `Unable to log in with ${provider === "google" ? "Google" : "Apple"}. Please use your email and password.`,
      );
    } finally {
      setIsOAuthLoading(false);
    }
  };

  const handleLogin = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setErrorMessage("Please enter both your email address and password.");
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage("");

      // Send JSON { email, password } to POST /api/auth/login via context
      await login(cleanEmail, password);

      // Save email for subsequent visits
      await AsyncStorage.setItem("last_login_email", cleanEmail);

      // Route to dashboard
      router.replace("/(tabs)" as any);
    } catch (error: any) {
      console.log("Error details:", {
        message: error?.message,
        code: error?.code,
        responseStatus: error?.response?.status,
        responseData: error?.response?.data,
      });

      const statusCode = error?.response?.status;
      const errorCode = error?.response?.data?.code;
      const serverMessage =
        error?.response?.data?.message || error?.response?.data?.error || "";

      // Handle Single-Device Session Lock with Email OTP Recovery Option
      if (statusCode === 403 && errorCode === "ALREADY_LOGGED_IN") {
        Alert.alert(
          "Active Session Detected",
          "This account is logged in on another device. Would you like to send a security OTP to your email to recover the session here?",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Send Email OTP",
              onPress: async () => {
                try {
                  setIsSubmitting(true);
                  // Request recovery OTP from backend
                  await axios.post(`${BASE_URL}/api/auth/send-recovery-otp`, {
                    email: cleanEmail,
                  });

                  // Navigate to verification/reset code screen with parameters
                  router.push({
                    pathname: "/verify-reset-code" as any,
                    params: { email: cleanEmail, mode: "session_recovery" },
                  });
                } catch (otpErr: any) {
                  Alert.alert(
                    "Error",
                    otpErr?.response?.data?.message ||
                      "Failed to send recovery code.",
                  );
                } finally {
                  setIsSubmitting(false);
                }
              },
            },
          ],
        );
        return;
      }

      if (
        statusCode === 401 ||
        statusCode === 400 ||
        statusCode === 404 ||
        /invalid|incorrect|not found|wrong|credentials/i.test(serverMessage)
      ) {
        setErrorMessage("Wrong Email or Password, Please Try Again");
      } else if (
        error?.code === "ECONNABORTED" ||
        error?.message?.includes("timeout")
      ) {
        setErrorMessage(
          "Server is waking up (Render cold start). Please try again in a few seconds.",
        );
      } else {
        setErrorMessage(
          serverMessage ||
            "Unable to log in. Please check your network connection.",
        );
      }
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
          {/* Circular Back Button */}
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

          {/* Heading */}
          <View style={styles.headerContainer}>
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.subtitle}>
              Log in to continue to your business.
            </Text>
          </View>

          {/* Error Message */}
          {errorMessage ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {/* Form Fields */}
          <View style={styles.form}>
            {/* Email Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email Address</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your email"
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
              <Text style={styles.label}>Password</Text>
              <View style={styles.passwordWrapper}>
                <TextInput
                  style={[styles.input, styles.passwordInput]}
                  placeholder="Enter your password"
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

            {/* Forgot Password Link */}
            <TouchableOpacity
              style={styles.forgotPasswordBtn}
              activeOpacity={0.7}
              onPress={() => router.push("/forgot-password" as any)}
            >
              <Text style={styles.forgotPasswordText}>Forgot password?</Text>
            </TouchableOpacity>
          </View>

          {/* Action Buttons & Dividers */}
          <View style={styles.bottomSection}>
            {/* Log In Button */}
            <TouchableOpacity
              style={[
                styles.loginBtn,
                (isSubmitting || isOAuthLoading) && styles.btnDisabled,
              ]}
              onPress={handleLogin}
              disabled={isSubmitting || isOAuthLoading}
              activeOpacity={0.85}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.loginBtnText}>Log In</Text>
              )}
            </TouchableOpacity>

            {/* Social Divider */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>Or log in with</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Social Log In Buttons */}
            <View style={styles.socialRow}>
              {/* Google */}
              <TouchableOpacity
                style={[styles.socialBtn, isOAuthLoading && styles.btnDisabled]}
                activeOpacity={0.7}
                onPress={() => handleOAuthLogin("google")}
                disabled={isOAuthLoading || isSubmitting}
              >
                <FontAwesome5 name="google" size={20} color="#EA4335" />
              </TouchableOpacity>

              {/* Apple */}
              <TouchableOpacity
                style={[styles.socialBtn, isOAuthLoading && styles.btnDisabled]}
                activeOpacity={0.7}
                onPress={() => handleOAuthLogin("apple")}
                disabled={isOAuthLoading || isSubmitting}
              >
                <FontAwesome5 name="apple" size={24} color="#000000" />
              </TouchableOpacity>
            </View>

            {/* Sign Up Redirect */}
            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Don’t have an account? </Text>
              <TouchableOpacity
                onPress={() => router.push("/(auth)/register" as any)}
                activeOpacity={0.7}
              >
                <Text style={styles.signUpLink}>Sign Up</Text>
              </TouchableOpacity>
            </View>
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
    paddingBottom: 28,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 28,
  },
  headerContainer: {
    alignItems: "center",
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#1800ad",
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: "#475569",
    fontWeight: "400",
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
    fontWeight: "500",
  },
  form: {
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1800ad",
    marginBottom: 8,
  },
  input: {
    height: 52,
    borderWidth: 1.2,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 15,
    color: "#0F172A",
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
  forgotPasswordBtn: {
    alignSelf: "flex-end",
    marginTop: -4,
  },
  forgotPasswordText: {
    color: "#1800ad",
    fontSize: 14,
    fontWeight: "700",
  },
  bottomSection: {},
  loginBtn: {
    backgroundColor: "#1800ad",
    height: 52,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  btnDisabled: {
    opacity: 0.7,
  },
  loginBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#CBD5E1",
  },
  dividerText: {
    marginHorizontal: 16,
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
    height: 48,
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
  signUpLink: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1800ad",
  },
});
