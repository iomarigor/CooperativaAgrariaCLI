import React from 'react';
import { View, Text, TextInput } from 'react-native';
import { BaseInputProps, commonStyles } from '../common';

export const NumberInput: React.FC<BaseInputProps> = ({ field, value, onChange, error }) => {
  return (
    <View style={commonStyles.inputContainer}>
      <Text style={commonStyles.label}>
        {field.description}
        {field.requiered && <Text style={commonStyles.required}> *</Text>}
      </Text>
      <TextInput
        style={[commonStyles.textInput, error && commonStyles.inputError]}
        value={value?.toString() || ''}
        onChangeText={(text) => {
          const numValue = text.replace(/[^0-9.-]/g, '');
          onChange(numValue ? parseFloat(numValue) : null);
        }}
        keyboardType="numeric"
        placeholder={`Ingrese ${field.description.toLowerCase()}`}
      />
      {error && <Text style={commonStyles.errorText}>{error}</Text>}
    </View>
  );
}; 