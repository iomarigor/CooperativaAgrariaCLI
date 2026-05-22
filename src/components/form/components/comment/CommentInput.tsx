import React from 'react';
import { View, Text, TextInput } from 'react-native';
import { BaseInputProps, commonStyles } from '../common';

export const CommentInput: React.FC<BaseInputProps> = ({ field, value, onChange, error }) => {
  return (
    <View style={commonStyles.inputContainer}>
      <Text style={commonStyles.label}>
        {field.description}
        {field.requiered && <Text style={commonStyles.required}> *</Text>}
      </Text>
      <TextInput
        style={[commonStyles.textArea, error && commonStyles.inputError]}
        value={value || ''}
        onChangeText={onChange}
        placeholder={`Ingrese ${field.description.toLowerCase()}`}
        multiline
        numberOfLines={4}
        textAlignVertical="top"
      />
      {error && <Text style={commonStyles.errorText}>{error}</Text>}
    </View>
  );
}; 