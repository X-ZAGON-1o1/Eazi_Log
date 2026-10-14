import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

type FilterCategory = 'All' | 'Alerts' | 'Updates' | 'System';

interface NotificationItem {
  id: string;
  category: 'Alerts' | 'Updates' | 'System';
  title: string;
  description: string;
  timeAgo: string;
  isUnread: boolean;
  iconName: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  iconColor: string;
  iconBgColor: string;
}

const NOTIFICATIONS: NotificationItem[] = [
  {
    id: '1',
    category: 'Alerts',
    title: 'Low stock alert',
    description: 'Paracetamol 500mg is running low (2 left).',
    timeAgo: '2h ago',
    isUnread: true,
    iconName: 'alert',
    iconColor: '#DC2626',
    iconBgColor: '#FEE2E2',
  },
  {
    id: '2',
    category: 'Alerts',
    title: 'Product expiring soon',
    description: 'Multivitamin syrup will expire in 5 days.',
    timeAgo: '4h ago',
    isUnread: true,
    iconName: 'clock-outline',
    iconColor: '#D97706',
    iconBgColor: '#FEF3C7',
  },
  {
    id: '3',
    category: 'System',
    title: 'Sync issue',
    description: 'Failed to sync with server. Retrying...',
    timeAgo: '6h ago',
    isUnread: true,
    iconName: 'sync',
    iconColor: '#6366F1',
    iconBgColor: '#EEF2FF',
  },
  {
    id: '4',
    category: 'Updates',
    title: 'New sale recorded',
    description: '₦1,800 - 2 items sold',
    timeAgo: '8h ago',
    isUnread: true,
    iconName: 'cart-outline',
    iconColor: '#16A34A',
    iconBgColor: '#DCFCE7',
  },
  {
    id: '5',
    category: 'Updates',
    title: 'Team member invited',
    description: 'Sarah Connor has been invited to join your team.',
    timeAgo: '1d ago',
    isUnread: false,
    iconName: 'account-group-outline',
    iconColor: '#2563EB',
    iconBgColor: '#DBEAFE',
  },
];

function NotificationsScreen() {
  const router = useRouter();
  const [selectedFilter, setSelectedFilter] = useState<FilterCategory>('All');
  const [items, setItems] = useState<NotificationItem[]>(NOTIFICATIONS);

  const filterTabs = [
    { label: `All (${items.length})`, value: 'All' as FilterCategory },
    {
      label: `Alerts (${items.filter((i) => i.category === 'Alerts').length})`,
      value: 'Alerts' as FilterCategory,
    },
    {
      label: `Updates (${items.filter((i) => i.category === 'Updates').length})`,
      value: 'Updates' as FilterCategory,
    },
    {
      label: `System (${items.filter((i) => i.category === 'System').length})`,
      value: 'System' as FilterCategory,
    },
  ];

  const filteredItems = useMemo(() => {
    if (selectedFilter === 'All') return items;
    return items.filter((item) => item.category === selectedFilter);
  }, [items, selectedFilter]);

  const handleToggleRead = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, isUnread: !item.isUnread } : item
      )
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top Header */}
      <View style={styles.topBar}>
        <View style={styles.titleContainer}>
          <Text style={styles.screenTitle}>Notifications</Text>
          <Text style={styles.screenSubtitle}>
            Stay updated with important alerts and activities from your store.
          </Text>
        </View>

        <View style={styles.topBarRight}>
          <TouchableOpacity
            style={styles.iconBtn}
            activeOpacity={0.7}
            onPress={() => router.back()}
          >
            <MaterialCommunityIcons name="close" size={24} color="#0F264C" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter Tabs Chips */}
      <View style={styles.filtersWrapper}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={filterTabs}
          keyExtractor={(item) => item.value}
          contentContainerStyle={styles.filtersContainer}
          renderItem={({ item }) => {
            const isActive = selectedFilter === item.value;
            return (
              <TouchableOpacity
                style={[styles.chip, isActive && styles.chipActive]}
                onPress={() => setSelectedFilter(item.value)}
                activeOpacity={0.7}
              >
                <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Notifications List */}
      <ScrollView
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {filteredItems.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.notificationRow}
            activeOpacity={0.7}
            onPress={() => handleToggleRead(item.id)}
          >
            {/* Left Category Icon */}
            <View style={[styles.iconWrap, { backgroundColor: item.iconBgColor }]}>
              <MaterialCommunityIcons
                name={item.iconName}
                size={20}
                color={item.iconColor}
              />
            </View>

            {/* Notification Text Body */}
            <View style={styles.bodyWrap}>
              <Text style={styles.notifTitle}>{item.title}</Text>
              <Text style={styles.notifDesc} numberOfLines={2}>
                {item.description}
              </Text>
            </View>

            {/* Status and Timestamp */}
            <View style={styles.statusWrap}>
              <View style={styles.readIndicatorRow}>
                <View
                  style={[
                    styles.statusDot,
                    item.isUnread ? styles.dotUnread : styles.dotRead,
                  ]}
                />
                <Text
                  style={[
                    styles.statusText,
                    item.isUnread ? styles.textUnread : styles.textRead,
                  ]}
                >
                  {item.isUnread ? 'Unread' : 'Read'}
                </Text>
              </View>
              <Text style={styles.timeAgoText}>{item.timeAgo}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

export default NotificationsScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
  },
  titleContainer: {
    flex: 1,
    paddingRight: 12,
  },
  screenTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F264C',
    letterSpacing: -0.5,
  },
  screenSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    color: '#475569',
    marginTop: 4,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  iconBtn: {
    padding: 4,
  },
  filtersWrapper: {
    marginBottom: 12,
  },
  filtersContainer: {
    paddingHorizontal: 20,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
  },
  chipActive: {
    backgroundColor: '#0F264C',
  },
  chipText: {
    fontSize: 13,
    color: '#0F264C',
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  notificationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  bodyWrap: {
    flex: 1,
    paddingRight: 8,
  },
  notifTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F264C',
    marginBottom: 2,
  },
  notifDesc: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 16,
  },
  statusWrap: {
    alignItems: 'flex-end',
    minWidth: 60,
  },
  readIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotUnread: {
    backgroundColor: '#EF4444',
  },
  dotRead: {
    backgroundColor: '#1E3A8A',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  textUnread: {
    color: '#0F264C',
  },
  textRead: {
    color: '#0F264C',
  },
  timeAgoText: {
    fontSize: 11,
    color: '#64748B',
  },
});