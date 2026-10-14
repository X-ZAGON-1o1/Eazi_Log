import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  FlatList,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';

type RoleFilter = 'All Roles' | 'Owner' | 'Manager' | 'Attendant';

interface TeamMember {
  id: string;
  initials: string;
  name: string;
  email: string;
  role: 'Owner' | 'Manager' | 'Attendant';
  status: 'Active' | 'Inactive';
  lastActive: string;
}

const MEMBERS: TeamMember[] = [
  {
    id: '1',
    initials: 'JD',
    name: 'John Doe',
    email: 'johndoe@example.com',
    role: 'Owner',
    status: 'Active',
    lastActive: 'Today, 9:24AM',
  },
  {
    id: '2',
    initials: 'AM',
    name: 'Alex Morgan',
    email: 'alex.morgan@example.com',
    role: 'Manager',
    status: 'Active',
    lastActive: 'Today, 8:12AM',
  },
  {
    id: '3',
    initials: 'SC',
    name: 'Sarah Connor',
    email: 's.connor@example.com',
    role: 'Attendant',
    status: 'Active',
    lastActive: 'Today, 7:45AM',
  },
  {
    id: '4',
    initials: 'MS',
    name: 'Mary Smith',
    email: 'marysmith@domain.com',
    role: 'Attendant',
    status: 'Active',
    lastActive: 'Yesterday, 6:32PM',
  },
  {
    id: '5',
    initials: 'JD',
    name: 'Jane Doe',
    email: 'jane.doe@storewise.com',
    role: 'Attendant',
    status: 'Active',
    lastActive: 'Oct 1, 11:20AM',
  },
];

const ROLES_LIST: RoleFilter[] = ['All Roles', 'Owner', 'Manager', 'Attendant'];

export default function TeamsRolesScreen() 

{ 
    const router = useRouter();

    const { user } = useAuth();
const handleMemberPress = (member: TeamMember) => {
  const currentUserRole = user?.role?.toLowerCase() || 'owner'; // fallback for dev
  const isOwnerOrManager = currentUserRole === 'owner' || currentUserRole === 'manager';

  if (isOwnerOrManager) {
    router.push({
      pathname: '/custom-permissions' as any,
      params: {
        id: member.id,
        name: member.name,
        role: member.role,
        email: member.email,
      },
    });
  } else {
    Alert.alert(
      'Access Denied',
      'You do not have permission to modify team permissions. Only Owners and Managers can manage roles.',
      [{ text: 'OK' }]
    );
  }
};
    
 
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState<RoleFilter>('All Roles');
  const [isRoleModalVisible, setIsRoleModalVisible] = useState(false);

  const totalCount = MEMBERS.length;
  const ownerCount = MEMBERS.filter((m) => m.role === 'Owner').length;
  const managerCount = MEMBERS.filter((m) => m.role === 'Manager').length;
  const attendantCount = MEMBERS.filter((m) => m.role === 'Attendant').length;

  const filteredMembers = useMemo(() => {
    return MEMBERS.filter((member) => {
      const matchesSearch =
        member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.email.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRole =
        selectedRole === 'All Roles' ? true : member.role === selectedRole;
      return matchesSearch && matchesRole;
    });
  }, [searchQuery, selectedRole]);

  const renderRoleBadge = (role: TeamMember['role']) => {
    switch (role) {
      case 'Owner':
        return (
          <View style={[styles.badge, styles.badgeOwner]}>
            <Text style={styles.badgeTextOwner}>Owner</Text>
          </View>
        );
      case 'Manager':
        return (
          <View style={[styles.badge, styles.badgeManager]}>
            <Text style={styles.badgeTextManager}>Manager</Text>
          </View>
        );
      case 'Attendant':
        return (
          <View style={[styles.badge, styles.badgeAttendant]}>
            <Text style={styles.badgeTextAttendant}>Attendant</Text>
          </View>
        );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top App Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#0F264C" />
        </TouchableOpacity>

        <Text style={styles.topBarTitle}>Settings</Text>

        <View style={styles.topBarRight}>
          <TouchableOpacity
            style={styles.iconBtn}
            activeOpacity={0.7}
            onPress={() => router.push('/notifications' as any)}
          >
            <MaterialCommunityIcons name="bell-outline" size={24} color="#0F264C" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.iconBtn}
            activeOpacity={0.7}
            onPress={() => router.push('/profile' as any)}
          >
            <MaterialCommunityIcons name="account-circle" size={32} color="#0F264C" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.mainTitle}>Teams & Roles</Text>
        <Text style={styles.subtitle}>
          Manage your team members, assign roles and control access to different features.
        </Text>

        {/* 2x2 Metric Cards Grid */}
        <View style={styles.metricsGrid}>
          {/* Total Members */}
          <View style={[styles.metricCard, styles.metricCardDark]}>
            <View style={styles.metricHeaderRow}>
              <MaterialCommunityIcons name="account-group" size={18} color="#FFFFFF" />
              <Text style={styles.metricTitleDark}>Total Members</Text>
            </View>
            <Text style={styles.metricValueDark}>{totalCount}</Text>
            <Text style={styles.metricSubDark}>Active team members</Text>
          </View>

          {/* Owner/Admins */}
          <View style={styles.metricCard}>
            <View style={styles.metricHeaderRow}>
              <MaterialCommunityIcons name="shield-account-outline" size={18} color="#0F264C" />
              <Text style={styles.metricTitle}>Owner/Admins</Text>
            </View>
            <Text style={styles.metricValue}>{ownerCount}</Text>
            <Text style={styles.metricSub}>Full access to all features</Text>
          </View>

          {/* Managers */}
          <View style={styles.metricCard}>
            <View style={styles.metricHeaderRow}>
              <MaterialCommunityIcons name="account-outline" size={18} color="#0F264C" />
              <Text style={styles.metricTitle}>Managers</Text>
            </View>
            <Text style={styles.metricValue}>{managerCount}</Text>
            <Text style={styles.metricSub}>Business and inventory access</Text>
          </View>

          {/* Attendants */}
          <View style={styles.metricCard}>
            <View style={styles.metricHeaderRow}>
              <MaterialCommunityIcons name="account-box-outline" size={18} color="#0F264C" />
              <Text style={styles.metricTitle}>Attendants</Text>
            </View>
            <Text style={styles.metricValue}>{attendantCount}</Text>
            <Text style={styles.metricSub}>Limited access (sales & inventory)</Text>
          </View>
        </View>

        {/* Invite Team Member Button */}
        <TouchableOpacity style={styles.inviteBtn} activeOpacity={0.85}>
          <MaterialCommunityIcons name="account-plus-outline" size={20} color="#FFFFFF" />
          <Text style={styles.inviteBtnText}>Invite Team Member</Text>
        </TouchableOpacity>

        {/* Team Members List Header */}
        <Text style={styles.sectionHeader}>Team Members</Text>

        {/* Search + Filter Controls */}
        <View style={styles.filterRow}>
          <View style={styles.searchWrap}>
            <Feather name="search" size={16} color="#64748B" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search members..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          <TouchableOpacity
            style={styles.roleDropdown}
            onPress={() => setIsRoleModalVisible(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.roleDropdownText} numberOfLines={1}>
              {selectedRole}
            </Text>
            <MaterialCommunityIcons name="chevron-down" size={18} color="#0F264C" />
          </TouchableOpacity>
        </View>

        {/* Members List */}
        <View style={styles.membersList}>
          {filteredMembers.map((member) => (
            <TouchableOpacity
  key={member.id}
  style={styles.memberCard}
  activeOpacity={0.7}
  onPress={() => handleMemberPress(member)}
>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{member.initials}</Text>
              </View>

              <View style={styles.memberInfo}>
                <Text style={styles.memberName}>{member.name}</Text>
                <Text style={styles.memberEmail} numberOfLines={1}>
                  {member.email}
                </Text>
                <View style={styles.metaRow}>
                  {renderRoleBadge(member.role)}
                  <View style={styles.statusDivider} />
                  <Text style={styles.statusText}>{member.status}</Text>
                </View>
              </View>

              <View style={styles.rightCol}>
                <Text style={styles.lastActiveLabel}>Last active</Text>
                <Text style={styles.lastActiveValue}>{member.lastActive}</Text>
              </View>

              <MaterialCommunityIcons
                name="chevron-right"
                size={22}
                color="#0F264C"
                style={styles.chevron}
              />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Role Filter Modal */}
      <Modal
        visible={isRoleModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsRoleModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter by Role</Text>
              <TouchableOpacity onPress={() => setIsRoleModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color="#0F264C" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={ROLES_LIST}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.modalItemRow,
                    selectedRole === item && styles.modalItemActive,
                  ]}
                  onPress={() => {
                    setSelectedRole(item);
                    setIsRoleModalVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      selectedRole === item && styles.modalItemTextActive,
                    ]}
                  >
                    {item}
                  </Text>
                  {selectedRole === item && (
                    <MaterialCommunityIcons name="check" size={20} color="#0F264C" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  iconBtn: {
    padding: 4,
  },
  topBarTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F264C',
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  mainTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F264C',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    color: '#475569',
    marginTop: 4,
    marginBottom: 20,
    lineHeight: 18,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  metricCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: '#DBEAFE',
    padding: 14,
  },
  metricCardDark: {
    backgroundColor: '#0F264C',
    borderColor: '#0F264C',
  },
  metricHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  metricTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F264C',
  },
  metricTitleDark: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  metricValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F264C',
    marginBottom: 4,
  },
  metricValueDark: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  metricSub: {
    fontSize: 11,
    color: '#64748B',
    lineHeight: 14,
  },
  metricSubDark: {
    fontSize: 11,
    color: '#CBD5E1',
    lineHeight: 14,
  },
  inviteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0F264C',
    borderRadius: 8,
    height: 48,
    gap: 8,
    marginBottom: 24,
  },
  inviteBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F264C',
    marginBottom: 12,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  searchWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
  },
  roleDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 44,
    minWidth: 110,
    gap: 4,
  },
  roleDropdownText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F264C',
  },
  membersList: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#0F264C',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F264C',
  },
  memberEmail: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeOwner: {
    backgroundColor: '#0F264C',
  },
  badgeTextOwner: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  badgeManager: {
    backgroundColor: '#DBEAFE',
  },
  badgeTextManager: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1E40AF',
  },
  badgeAttendant: {
    backgroundColor: '#EDE9FE',
  },
  badgeTextAttendant: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6D28D9',
  },
  statusDivider: {
    width: 1,
    height: 10,
    backgroundColor: '#CBD5E1',
    marginHorizontal: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#15803D',
  },
  rightCol: {
    alignItems: 'flex-end',
    marginRight: 6,
  },
  lastActiveLabel: {
    fontSize: 10,
    color: '#94A3B8',
  },
  lastActiveValue: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 2,
  },
  chevron: {
    marginLeft: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '40%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F264C',
  },
  modalItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  modalItemActive: {
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
  },
  modalItemText: {
    fontSize: 14,
    color: '#334155',
  },
  modalItemTextActive: {
    color: '#0F264C',
    fontWeight: '700',
  },
});