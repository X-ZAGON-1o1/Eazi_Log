import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "../services/api";

function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleRequestReset = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      Alert.alert("Required", "Please enter your email address.");
      return;
    }

    try {
      setIsLoading(true);

      // Request OTP from backend
      await api.post("/api/auth/send-recovery-otp", { email: cleanEmail });

      // Navigate to verification screen with the email parameter
      router.push({
        pathname: "/verify-reset-code" as any,
        params: { email: cleanEmail },
      });
    } catch (error: any) {
      const errorMsg =
        error?.response?.data?.message ||
        "Failed to send recovery code. Please check your connection.";
      Alert.alert("Error", errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.backCircleBtn}
            activeOpacity={0.7}
            onPress={() => router.back()}
          >
            <MaterialCommunityIcons
              name="arrow-left"
              size={22}
              color="#1800ad"
            />
          </TouchableOpacity>
        </View>

        <View style={styles.contentWrap}>
          <Text style={styles.title}>Password Reset</Text>
          <Text style={styles.subtitle}>
            Enter the email address associated{"\n"}with your Stockwise account
          </Text>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Email Address</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your email"
              placeholderTextColor="#94A3B8"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={setEmail}
            />
          </View>

          <TouchableOpacity
            style={[styles.requestBtn, isLoading && styles.requestBtnDisabled]}
            activeOpacity={0.85}
            onPress={handleRequestReset}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.requestBtnText}>Request</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.backToLoginRow}
            activeOpacity={0.7}
            onPress={() => router.back()}
          >
            <MaterialCommunityIcons
              name="arrow-left"
              size={16}
              color="#1800ad"
            />
            <Text style={styles.backToLoginText}>Back to login</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default ForgotPasswordScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  keyboardContainer: {
    flex: 1,
  },
  headerRow: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
  },
  backCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
  },
  contentWrap: {
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#1800ad",
    textAlign: "center",
    letterSpacing: -0.5,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 22,
    color: "#475569",
    textAlign: "center",
    marginBottom: 32,
  },
  fieldGroup: {
    marginBottom: 18,
  },
  fieldLabel: {
    fontSize: 14,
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
  },
  requestBtn: {
    height: 50,
    backgroundColor: "#1800ad",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  requestBtnDisabled: {
    opacity: 0.6,
  },
  requestBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  backToLoginRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 10,
  },
  backToLoginText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1800ad",
  },
});
