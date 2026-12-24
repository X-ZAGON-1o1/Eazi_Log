import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Platform, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: "#1800ad",
        tabBarInactiveTintColor: "#94A3B8",
        tabBarStyle: {
          backgroundColor: "#FFFFFF",
          borderTopWidth: 1,
          borderTopColor: "#F1F5F9",
          // Automatically expand height and padding to clear Android navigation buttons/gestures
          height: (Platform.OS === "android" ? 60 : 50) + insets.bottom,
          paddingBottom:
            insets.bottom > 0
              ? insets.bottom
              : Platform.OS === "android"
                ? 8
                : 0,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
        },
      }}
    >
      {/* 1. Home Tab */}
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ focused }) =>
            focused ? (
              <View style={styles.activeTabPill}>
                <Feather
                  name="home"
                  size={20}
                  color="#FFFFFF"
                  style={styles.iconStyle}
                />
                <Text style={styles.activeTabText}>Home</Text>
              </View>
            ) : (
              <View style={styles.inactiveTab}>
                <Feather
                  name="home"
                  size={22}
                  color="#1800ad"
                  style={styles.iconStyle}
                />
                <Text style={styles.inactiveTabText}>Home</Text>
              </View>
            ),
        }}
      />

      {/* 2. Inventory Tab */}
      <Tabs.Screen
        name="inventory"
        options={{
          tabBarIcon: ({ focused }) =>
            focused ? (
              <View style={styles.activeTabPill}>
                <MaterialCommunityIcons
                  name="clipboard-check-outline"
                  size={20}
                  color="#FFFFFF"
                  style={styles.iconStyle}
                />
                <Text style={styles.activeTabText}>Inventory</Text>
              </View>
            ) : (
              <View style={styles.inactiveTab}>
                <MaterialCommunityIcons
                  name="clipboard-check-outline"
                  size={22}
                  color="#1800ad"
                  style={styles.iconStyle}
                />
                <Text style={styles.inactiveTabText}>Inventory</Text>
              </View>
            ),
        }}
      />

      {/* 3. Sales Tab */}
      <Tabs.Screen
        name="sales"
        options={{
          tabBarIcon: ({ focused }) =>
            focused ? (
              <View style={styles.activeTabPill}>
                <MaterialCommunityIcons
                  name="calculator"
                  size={20}
                  color="#FFFFFF"
                  style={styles.iconStyle}
                />
                <Text style={styles.activeTabText}>Sales</Text>
              </View>
            ) : (
              <View style={styles.inactiveTab}>
                <MaterialCommunityIcons
                  name="calculator"
                  size={22}
                  color="#1800ad"
                  style={styles.iconStyle}
                />
                <Text style={styles.inactiveTabText}>Sales</Text>
              </View>
            ),
        }}
      />

      {/* 4. Alerts Tab */}
      <Tabs.Screen
        name="alerts"
        options={{
          tabBarIcon: ({ focused }) =>
            focused ? (
              <View style={styles.activeTabPill}>
                <Feather
                  name="bell"
                  size={20}
                  color="#FFFFFF"
                  style={styles.iconStyle}
                />
                <Text style={styles.activeTabText}>Alerts</Text>
              </View>
            ) : (
              <View style={styles.inactiveTab}>
                <Feather
                  name="bell"
                  size={22}
                  color="#1800ad"
                  style={styles.iconStyle}
                />
                <Text style={styles.inactiveTabText}>Alerts</Text>
              </View>
            ),
        }}
      />

      {/* 5. More Tab (Active State simulation matching image) */}
      <Tabs.Screen
        name="settings"
        options={{
          tabBarIcon: ({ focused }) =>
            focused ? (
              <View style={styles.activeTabPill}>
                <MaterialCommunityIcons
                  name="cog-outline"
                  size={20}
                  color="#FFFFFF"
                  style={styles.iconStyle}
                />
                <Text style={styles.activeTabText}>Settings</Text>
              </View>
            ) : (
              <View style={styles.inactiveTab}>
                <MaterialCommunityIcons
                  name="cog-outline"
                  size={22}
                  color="#1800ad"
                  style={styles.iconStyle}
                />
                <Text style={styles.inactiveTabText}>Settings</Text>
              </View>
            ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    height: 50,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1.5,
    borderTopColor: "#E2E8F0",
    paddingBottom: 10,
    elevation: 0,
    shadowOpacity: 0,
  },
  activeTabPill: {
    backgroundColor: "#1800ad",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 75,
    height: 52,
    marginTop: 10,
  },
  inactiveTab: {
    alignItems: "center",
    justifyContent: "center",
    height: 52,
    minWidth: 75,
    marginTop: 10,
  },
  iconStyle: {
    marginBottom: 1,
  },
  activeTabText: {
    color: "#FFFFFF",
    fontSize: 8,
    fontWeight: "700",
    textAlign: "center",
  },
  inactiveTabText: {
    color: "#1800ad",
    fontSize: 8,
    fontWeight: "600",
    textAlign: "center",
    marginTop: 1,
  },
});
