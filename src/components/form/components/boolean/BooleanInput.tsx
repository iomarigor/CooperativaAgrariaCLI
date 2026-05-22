import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { BaseInputProps, commonStyles } from '../common';
import { CONFIG } from '../../../../config';

export const BooleanInput: React.FC<BaseInputProps> = ({ field, value, onChange, error }) => {
  return (
    <View style={commonStyles.inputContainer}>
      <Text style={commonStyles.label}>
        {field.description}
        {field.requiered && <Text style={commonStyles.required}> *</Text>}
      </Text>
      <View style={styles.booleanContainer}>
        <TouchableOpacity
          style={[
            styles.booleanButton,
            value === true && styles.booleanButtonSelected
          ]}
          onPress={() => onChange(true)}
        >
          <Text style={[
            styles.booleanButtonText,
            value === true && styles.booleanButtonTextSelected
          ]}>
            Sí
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.booleanButton,
            value === false && styles.booleanButtonSelected
          ]}
          onPress={() => onChange(false)}
        >
          <Text style={[
            styles.booleanButtonText,
            value === false && styles.booleanButtonTextSelected
          ]}>
            No
          </Text>
        </TouchableOpacity>
      </View>
      {error && <Text style={commonStyles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  booleanContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  booleanButton: {
    flex: 1,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  booleanButtonSelected: {
    backgroundColor: CONFIG.COLORS.primary,
    borderColor: CONFIG.COLORS.primary,
  },
  booleanButtonText: {
    fontSize: 16,
    color: CONFIG.COLORS.secondaryText,
  },
  booleanButtonTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
}); 