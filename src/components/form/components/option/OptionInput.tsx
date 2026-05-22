import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { CONFIG } from '../../../../config';

interface OptionInputProps {
  field: {
    formFieldID: string;
    description: string;
    dataDef: string;
    requiered: boolean;
    when?: string;
    valid?: string;
    default?: string;
    orden: number;
  };
  value: string | number | null;
  onChange: (value: string | number | null) => void;
  disabled?: boolean;
}

const OptionInput: React.FC<OptionInputProps> = ({
  field,
  value,
  onChange,
  disabled = false,
}) => {
  const [selectedOption, setSelectedOption] = useState<number | null>((
    value !== null ? Number(value) : null
  ));

  // Parsear las opciones del dataDef
  const options = field.dataDef ? field.dataDef.split('|') : [];

  // Efecto para sincronizar el valor externo con el estado interno
  useEffect(() => {

    setSelectedOption(value !== null ? Number(value) : null);
  }, [value]);

  const handleOptionSelect = (index: number) => {
    if (disabled) return;

    const newValue = index + 1; // el primero será 1, el segundo 2, etc.
    setSelectedOption(newValue);
    onChange(newValue);
  };


  const handleClearSelection = () => {
    if (disabled) return;

    Alert.alert(
      'Limpiar selección',
      '¿Estás seguro de que quieres limpiar la selección?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpiar',
          style: 'destructive',
          onPress: () => {
            setSelectedOption(null);
            onChange(null);
          },
        },
      ]
    );
  };

  if (options.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>
          Error: No se encontraron opciones para este campo
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Título del campo */}
      <View style={styles.titleContainer}>
        <Text style={styles.title}>
          {field.description}
          {field.requiered && <Text style={styles.required}> *</Text>}
        </Text>

        {/* Botón para limpiar selección */}
        {selectedOption !== null && selectedOption > 0 && !disabled && (
          <TouchableOpacity
            style={styles.clearButton}
            onPress={handleClearSelection}
          >
            <Text style={styles.clearButtonText}>Limpiar</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Opciones */}
      <View style={styles.optionsContainer}>
        {options.map((option, index) => {
          const isSelected = selectedOption === index + 1;
          const isDisabled = disabled;

          return (
            <TouchableOpacity
              key={index}
              style={[
                styles.optionButton,
                isSelected && styles.optionButtonSelected,
                isDisabled && styles.optionButtonDisabled,
              ]}
              onPress={() => handleOptionSelect(index)}
              disabled={isDisabled}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.optionText,
                  isSelected && styles.optionTextSelected,
                  isDisabled && styles.optionTextDisabled,
                ]}
              >
                {option.trim()}
              </Text>

              {/* Indicador de selección */}
              {isSelected && (
                <View style={styles.selectionIndicator}>
                  <Text style={styles.selectionIndicatorText}>✓</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Valor seleccionado */}
      {/* selectedOption && (
        <View style={styles.selectedValueContainer}>
          <Text style={styles.selectedValueLabel}>Opción seleccionada:</Text>
          <Text style={styles.selectedValueText}>{selectedOption}</Text>
        </View>
      ) */}

      {/* Mensaje de validación */}
      {field.valid && (
        <Text style={styles.validationText}>{field.valid}</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  titleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: CONFIG.COLORS.secondaryText,
    flex: 1,
  },
  required: {
    color: '#FF6B6B',
    fontWeight: 'bold',
  },
  clearButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#FF6B6B',
    borderRadius: 6,
  },
  clearButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionButton: {
    flex: 1,
    minWidth: '30%',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  optionButtonSelected: {
    backgroundColor: CONFIG.COLORS.primary,
    borderColor: CONFIG.COLORS.primary,
  },
  optionButtonDisabled: {
    backgroundColor: '#F0F0F0',
    borderColor: '#D0D0D0',
    opacity: 0.6,
  },
  optionText: {
    fontSize: 14,
    fontWeight: '500',
    color: CONFIG.COLORS.secondaryText,
    textAlign: 'center',
  },
  optionTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  optionTextDisabled: {
    color: '#999999',
  },
  selectionIndicator: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: CONFIG.COLORS.primary,
  },
  selectionIndicatorText: {
    color: CONFIG.COLORS.primary,
    fontSize: 12,
    fontWeight: 'bold',
  },
  selectedValueContainer: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#F8F9FA',
    borderRadius: 6,
    borderLeftWidth: 4,
    borderLeftColor: CONFIG.COLORS.primary,
  },
  selectedValueLabel: {
    fontSize: 12,
    color: CONFIG.COLORS.gray,
    marginBottom: 4,
  },
  selectedValueText: {
    fontSize: 14,
    fontWeight: '600',
    color: CONFIG.COLORS.secondaryText,
  },
  validationText: {
    marginTop: 8,
    fontSize: 12,
    color: '#FF6B6B',
    fontStyle: 'italic',
  },
  errorText: {
    color: '#FF6B6B',
    fontSize: 14,
    textAlign: 'center',
    padding: 16,
  },
});

export default OptionInput;
