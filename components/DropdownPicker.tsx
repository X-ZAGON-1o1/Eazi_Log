import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  FlatList,
  TextInput,
  StyleSheet,
  Alert,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface DropdownPickerProps {
  label: string;
  placeholder?: string;
  selectedValue: string;
  options: string[];
  onSelect: (value: string) => void;
  onAddNew?: (newValue: string) => void;
  addNewLabel?: string; // e.g. "Add new category" or "Add new business type"
}

export default function DropdownPicker({
  label,
  placeholder = 'Select an option',
  selectedValue,
  options,
  onSelect,
  onAddNew,
  addNewLabel = '+ Add new',
}: DropdownPickerProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newItemText, setNewItemText] = useState('');

  const handleSaveNew = () => {
    const trimmed = newItemText.trim();
    if (!trimmed) {
      Alert.alert('Required', 'Please enter a name.');
      return;
    }
    if (onAddNew) {
      onAddNew(trimmed);
    }
    onSelect(trimmed);
    setNewItemText('');
    setIsAddingNew(false);
    setModalVisible(false);
  };

  return (
    <View style={styles.container}>
      {label ? <Text style={styles.label}>{label}</Text> : null}

      {/* Trigger Button */}
      <TouchableOpacity
        style={styles.trigger}
        activeOpacity={0.7}
        onPress={() => setModalVisible(true)}
      >
        <Text style={[styles.triggerText, !selectedValue && styles.placeholderText]}>
          {selectedValue || placeholder}
        </Text>
        <MaterialCommunityIcons name="chevron-down" size={20} color="#0F264C" />
      </TouchableOpacity>

      {/* Picker Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setModalVisible(false);
          setIsAddingNew(false);
        }}
      >
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            {/* Header */}
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{label || 'Select'}</Text>
              <TouchableOpacity
                onPress={() => {
                  setModalVisible(false);
                  setIsAddingNew(false);
                }}
              >
                <MaterialCommunityIcons name="close" size={24} color="#0F264C" />
              </TouchableOpacity>
            </View>

            {/* "Add New" Inline Input Form */}
            {isAddingNew ? (
              <View style={styles.addNewForm}>
                <Text style={styles.addNewHeading}>Enter new name</Text>
                <TextInput
                  style={styles.addNewInput}
                  placeholder="Type name..."
                  placeholderTextColor="#94A3B8"
                  value={newItemText}
                  onChangeText={setNewItemText}
                  autoFocus
                />
                <View style={styles.addNewActions}>
                  <TouchableOpacity
                    style={styles.cancelNewBtn}
                    onPress={() => {
                      setIsAddingNew(false);
                      setNewItemText('');
                    }}
                  >
                    <Text style={styles.cancelNewText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.saveNewBtn} onPress={handleSaveNew}>
                    <Text style={styles.saveNewText}>Add & Select</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <>
                {/* "+ Add new" Row Button */}
                {onAddNew ? (
                  <TouchableOpacity
                    style={styles.addNewRowBtn}
                    activeOpacity={0.7}
                    onPress={() => setIsAddingNew(true)}
                  >
                    <MaterialCommunityIcons name="plus-circle-outline" size={20} color="#0F264C" />
                    <Text style={styles.addNewRowText}>{addNewLabel}</Text>
                  </TouchableOpacity>
                ) : null}

                {/* Option List */}
                <FlatList
                  data={options}
                  keyExtractor={(item) => item}
                  showsVerticalScrollIndicator={false}
                  renderItem={({ item }) => {
                    const isSelected = selectedValue === item;
                    return (
                      <TouchableOpacity
                        style={[styles.optionRow, isSelected && styles.optionRowSelected]}
                        activeOpacity={0.7}
                        onPress={() => {
                          onSelect(item);
                          setModalVisible(false);
                        }}
                      >
                        <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                          {item}
                        </Text>
                        {isSelected && (
                          <MaterialCommunityIcons name="check" size={20} color="#0F264C" />
                        )}
                      </TouchableOpacity>
                    );
                  }}
                />
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F264C',
    marginBottom: 6,
  },
  trigger: {
    height: 48,
    borderWidth: 1.2,
    borderColor: '#0F264C',
    borderRadius: 8,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
  },
  triggerText: {
    fontSize: 14,
    color: '#0F172A',
  },
  placeholderText: {
    color: '#94A3B8',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '65%',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F264C',
  },
  addNewRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    marginVertical: 10,
  },
  addNewRowText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F264C',
  },
  optionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  optionRowSelected: {
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
  },
  optionText: {
    fontSize: 14,
    color: '#334155',
  },
  optionTextSelected: {
    color: '#0F264C',
    fontWeight: '700',
  },
  addNewForm: {
    paddingVertical: 14,
  },
  addNewHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F264C',
    marginBottom: 8,
  },
  addNewInput: {
    height: 48,
    borderWidth: 1.2,
    borderColor: '#0F264C',
    borderRadius: 8,
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#0F172A',
    marginBottom: 14,
  },
  addNewActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  cancelNewBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  cancelNewText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  saveNewBtn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 6,
    backgroundColor: '#0F264C',
  },
  saveNewText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});