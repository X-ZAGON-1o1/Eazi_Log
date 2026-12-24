import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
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
import { api } from "../services/api";

export default function NewPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const email = (params.email as string) || "";
  const code = (params.code as string) || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Password requirement checks
  const hasMinLength = newPassword.length >= 8;
  const hasUppercase = /[A-Z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(newPassword);

  const handleResetPassword = async () => {
    if (!hasMinLength || !hasUppercase || !hasNumber || !hasSpecialChar) {
      Alert.alert(
        "Weak Password",
        "Please make sure your password satisfies all the listed requirements.",
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert("Mismatch", "Confirm password does not match new password.");
      return;
    }

    try {
      setIsSubmitting(true);

      // Call the direct password update endpoint
      await api.post("/api/auth/update-password", {
        email,
        newPassword,
      });

      Alert.alert(
        "Password Reset Successful",
        "Your password has been updated and your session has been recovered. Please log in with your new credentials.",
        [
          {
            text: "Log In",
            onPress: () => router.replace("/(auth)/login" as any),
          },
        ],
      );
    } catch (error: any) {
      const errorMsg =
        error?.response?.data?.message ||
        "Failed to update password. Please try again.";
      Alert.alert("Error", errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header Title */}
          <Text style={styles.title}>Reset Password</Text>
          <Text style={styles.subtitle}>
            Create a new password for your account.
          </Text>

          {/* Form Card */}
          <View style={styles.formCard}>
            {/* New Password */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>New Password</Text>
              <View style={styles.passwordWrapper}>
                <TextInput
                  style={[styles.input, styles.passwordInput]}
                  placeholder="Enter new password"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showNewPassword}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  style={styles.eyeIcon}
                  onPress={() => setShowNewPassword(!showNewPassword)}
                  activeOpacity={0.7}
                >
                  <MaterialCommunityIcons
                    name={showNewPassword ? "eye" : "eye-off-outline"}
                    size={22}
                    color="#475569"
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Confirm Password */}
            <View style={[styles.fieldGroup, { marginBottom: 0 }]}>
              <Text style={styles.fieldLabel}>Confirm Password</Text>
              <View style={styles.passwordWrapper}>
                <TextInput
                  style={[styles.input, styles.passwordInput]}
                  placeholder="Confirm new password"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showConfirmPassword}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  autoCapitalize="none"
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

          {/* Password Requirements Card */}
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
                style={[styles.reqText, hasMinLength && styles.reqTextActive]}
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
                style={[styles.reqText, hasUppercase && styles.reqTextActive]}
              >
                One uppercase letter
              </Text>
            </View>

            <View style={styles.reqRow}>
              <View
                style={[styles.reqBullet, hasNumber && styles.reqBulletActive]}
              />
              <Text style={[styles.reqText, hasNumber && styles.reqTextActive]}>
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
                style={[styles.reqText, hasSpecialChar && styles.reqTextActive]}
              >
                One special character
              </Text>
            </View>
          </View>

          {/* Reset Password Button */}
          <TouchableOpacity
            style={[styles.resetBtn, isSubmitting && styles.resetBtnDisabled]}
            activeOpacity={0.85}
            onPress={handleResetPassword}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.resetBtnText}>Reset Password</Text>
            )}
          </TouchableOpacity>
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
  keyboardContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 36,
    paddingBottom: 40,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: "#1800ad",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    color: "#475569",
    marginTop: 4,
    marginBottom: 24,
  },
  formCard: {
    borderWidth: 1.2,
    borderColor: "#DBEAFE",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1800ad",
    marginBottom: 8,
  },
  input: {
    height: 48,
    borderWidth: 1.2,
    borderColor: "#1800ad",
    borderRadius: 8,
    paddingHorizontal: 14,
    fontSize: 14,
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
  requirementsCard: {
    borderWidth: 1.2,
    borderColor: "#DBEAFE",
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  requirementsTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1800ad",
    marginBottom: 14,
  },
  reqRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  reqBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#1800ad",
    marginRight: 10,
  },
  reqBulletActive: {
    backgroundColor: "#16A34A",
  },
  reqText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1800ad",
  },
  reqTextActive: {
    color: "#16A34A",
  },
  resetBtn: {
    height: 50,
    backgroundColor: "#1800ad",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  resetBtnDisabled: {
    opacity: 0.6,
  },
  resetBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
});
