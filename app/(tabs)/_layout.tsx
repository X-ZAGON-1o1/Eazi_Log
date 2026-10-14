import React from 'react';
import { Tabs } from 'expo-router';
import { StyleSheet, View, Text } from 'react-native';
import { MaterialCommunityIcons, Feather } from '@expo/vector-icons';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: false,
      }}
    >
      {/* 1. Home Tab */}
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ focused }) =>
            focused ? (
              <View style={styles.activeTabPill}>
                <Feather name="home" size={20} color="#FFFFFF" style={styles.iconStyle} />
                <Text style={styles.activeTabText}>Home</Text>
              </View>
            ) : (
              <View style={styles.inactiveTab}>
                <Feather name="home" size={22} color="#0F264C" style={styles.iconStyle} />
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
                <MaterialCommunityIcons name="clipboard-check-outline" size={20} color="#FFFFFF" style={styles.iconStyle} />
                <Text style={styles.activeTabText}>Inventory</Text>
              </View>
            ) : (
              <View style={styles.inactiveTab}>
                <MaterialCommunityIcons name="clipboard-check-outline" size={22} color="#0F264C" style={styles.iconStyle} />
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
                <MaterialCommunityIcons name="calculator" size={20} color="#FFFFFF" style={styles.iconStyle} />
                <Text style={styles.activeTabText}>Sales</Text>
              </View>
            ) : (
              <View style={styles.inactiveTab}>
                <MaterialCommunityIcons name="calculator" size={22} color="#0F264C" style={styles.iconStyle} />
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
                <Feather name="bell" size={20} color="#FFFFFF" style={styles.iconStyle} />
                <Text style={styles.activeTabText}>Alerts</Text>
              </View>
            ) : (
              <View style={styles.inactiveTab}>
                <Feather name="bell" size={22} color="#0F264C" style={styles.iconStyle} />
                <Text style={styles.inactiveTabText}>Alerts</Text>
              </View>
            ),
        }}
      />

      {/* 5. More Tab (Active State simulation matching image) */}
      <Tabs.Screen
  name="more"
  options={{
    tabBarIcon: ({ focused }) =>
      focused ? (
        <View style={styles.activeTabPill}>
          <MaterialCommunityIcons name="grid" size={20} color="#FFFFFF" style={styles.iconStyle} />
          <Text style={styles.activeTabText}>More</Text>
        </View>
      ) : (
        <View style={styles.inactiveTab}>
          <MaterialCommunityIcons name="grid" size={22} color="#0F264C" style={styles.iconStyle} />
          <Text style={styles.inactiveTabText}>More</Text>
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
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1.5,
    borderTopColor: '#E2E8F0',
    paddingBottom: 10,
    elevation: 0,
    shadowOpacity: 0,
  },
  activeTabPill: {
    backgroundColor: '#0F264C',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 75,
    height: 52,
    marginTop: 10,
  },
  inactiveTab: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    minWidth: 75,
    marginTop: 10,
  },
  iconStyle: {
    marginBottom: 1,
  },
  activeTabText: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: '700',
    textAlign: 'center',
  },
  inactiveTabText: {
    color: '#0F264C',
    fontSize: 8,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 1,
  },
});