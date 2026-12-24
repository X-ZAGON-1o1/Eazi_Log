import React from "react";
import { ActivityIndicator, Modal, StyleSheet, Text, View } from "react-native";
import { useLoadingStore } from "../store/useLoadingStore";

export function GlobalLoader() {
  const isLoading = useLoadingStore((state) => state.isLoading);

  if (!isLoading) return null;

  return (
    <Modal transparent animationType="fade" visible={isLoading}>
      <View style={styles.overlay}>
        <View style={styles.box}>
          <ActivityIndicator size="large" color="#0F3764" />
          <Text style={styles.text}>Loading...</Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15, 38, 76, 0.35)",
    justifyContent: "center",
    alignItems: "center",
  },
  box: {
    backgroundColor: "#FFFFFF",
    paddingVertical: 22,
    paddingHorizontal: 30,
    borderRadius: 14,
    alignItems: "center",
    gap: 10,
    elevation: 6,
  },
  text: {
    color: "#0F264C",
    fontSize: 14,
    fontWeight: "600",
  },
});