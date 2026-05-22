import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet, Platform } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { BaseInputProps, commonStyles, formatDateToYYYYMMDD, formatDateForDisplay, formatDateTime, formatDateTimeToYYYYMMDDHHMMSS } from '../common';
import { CONFIG } from '../../../../config';

export const DateInput: React.FC<BaseInputProps> = ({ field, value, onChange, error }) => {
  const [showPicker, setShowPicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [tempDate, setTempDate] = useState(value ? new Date(value) : new Date());
  const [tempTime, setTempTime] = useState(value ? new Date(value) : new Date());

  // Determinar si es fecha y hora basado en dataDef
  const isDateTime = field.dataDef === 'Time';

  const handleDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowPicker(false);
    }
    
    if (selectedDate) {
      setTempDate(selectedDate);
      if (!isDateTime) {
        // Solo fecha
      const formattedDate = formatDateToYYYYMMDD(selectedDate);
      onChange(formattedDate);
      } else if (Platform.OS === 'android') {
        // Para Android, después de seleccionar fecha, mostrar selector de hora
        setTimeout(() => {
          openAndroidTimePicker();
        }, 100);
      }
    }
  };

  const handleTimeChange = (event: any, selectedTime?: Date) => {
    if (Platform.OS === 'android') {
      setShowTimePicker(false);
    }
    
    if (selectedTime) {
      setTempTime(selectedTime);
      
      if (Platform.OS === 'android' && isDateTime) {
        // Para Android, combinar fecha y hora inmediatamente
        const combinedDate = new Date(tempDate);
        combinedDate.setHours(selectedTime.getHours());
        combinedDate.setMinutes(selectedTime.getMinutes());
        combinedDate.setSeconds(0);
        
        const formattedDateTime = formatDateTimeToYYYYMMDDHHMMSS(combinedDate);
        onChange(formattedDateTime);
      }
    }
  };

  const handleConfirm = () => {
    setShowPicker(false);
    if (isDateTime) {
      // Combinar fecha y hora
      const combinedDate = new Date(tempDate);
      combinedDate.setHours(tempTime.getHours());
      combinedDate.setMinutes(tempTime.getMinutes());
      combinedDate.setSeconds(0);
      
      const formattedDateTime = formatDateTimeToYYYYMMDDHHMMSS(combinedDate);
      onChange(formattedDateTime);
    } else {
      // Solo fecha
    const formattedDate = formatDateToYYYYMMDD(tempDate);
    onChange(formattedDate);
    }
  };

  const handleTimeConfirm = () => {
    setShowTimePicker(false);
    // Combinar fecha y hora
    const combinedDate = new Date(tempDate);
    combinedDate.setHours(tempTime.getHours());
    combinedDate.setMinutes(tempTime.getMinutes());
    combinedDate.setSeconds(0);
    
    const formattedDateTime = formatDateTimeToYYYYMMDDHHMMSS(combinedDate);
    onChange(formattedDateTime);
  };

  const handleCancel = () => {
    setShowPicker(false);
    setShowTimePicker(false);
  };

  const openAndroidDatePicker = () => {
    DateTimePickerAndroid.open({
      value: tempDate,
      mode: 'date',
      display: 'default',
      onChange: handleDateChange,
      maximumDate: new Date(),
      minimumDate: new Date(1900, 0, 1),
    });
  };

  const openAndroidTimePicker = () => {
    DateTimePickerAndroid.open({
      value: tempTime,
      mode: 'time',
      display: 'default',
      onChange: handleTimeChange,
    });
  };

  const getDisplayValue = () => {
    if (!value) return isDateTime ? 'Seleccionar fecha y hora' : 'Seleccionar fecha';
    
    try {
      const date = new Date(value);
      if (isDateTime) {
        return formatDateTime(date);
      } else {
      return formatDateForDisplay(date);
      }
    } catch (error) {
      return isDateTime ? 'Seleccionar fecha y hora' : 'Seleccionar fecha';
    }
  };

  const handlePress = () => {
    if (Platform.OS === 'android') {
      if (isDateTime) {
        // Para fecha y hora, primero mostrar selector de fecha
        openAndroidDatePicker();
      } else {
        // Solo fecha
        openAndroidDatePicker();
      }
    } else {
      setShowPicker(true);
    }
  };

  return (
    <View style={commonStyles.inputContainer}>
      <Text style={commonStyles.label}>
        {field.description}
        {field.requiered && <Text style={commonStyles.required}> *</Text>}
      </Text>
      
      <TouchableOpacity
        style={[commonStyles.button, error && commonStyles.inputError]}
        onPress={handlePress}
      >
        <Text style={commonStyles.buttonText}>
          {getDisplayValue()}
        </Text>
      </TouchableOpacity>

      {showPicker && Platform.OS === 'ios' && (
        <Modal visible={showPicker} transparent animationType="slide">
          <View style={commonStyles.modalOverlay}>
            <View style={commonStyles.modalContainer}>
              <Text style={commonStyles.modalTitle}>
                Seleccionar fecha
              </Text>
              
              <DateTimePicker
                value={tempDate}
                mode="date"
                display="spinner"
                onChange={handleDateChange}
                style={styles.datePicker}
                maximumDate={new Date()}
                minimumDate={new Date(1900, 0, 1)}
              />

              <View style={styles.pickerButtons}>
                <TouchableOpacity
                  style={styles.pickerCancelButton}
                  onPress={handleCancel}
                >
                  <Text style={styles.pickerCancelText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.pickerConfirmButton}
                  onPress={handleConfirm}
                >
                  <Text style={styles.pickerConfirmText}>Confirmar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {showTimePicker && Platform.OS === 'ios' && isDateTime && (
        <Modal visible={showTimePicker} transparent animationType="slide">
          <View style={commonStyles.modalOverlay}>
            <View style={commonStyles.modalContainer}>
              <Text style={commonStyles.modalTitle}>
                Seleccionar hora
              </Text>
              
              <DateTimePicker
                value={tempTime}
                mode="time"
                display="spinner"
                onChange={handleTimeChange}
                style={styles.datePicker}
              />

              <View style={styles.pickerButtons}>
                <TouchableOpacity
                  style={styles.pickerCancelButton}
                  onPress={handleCancel}
                >
                  <Text style={styles.pickerCancelText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.pickerConfirmButton}
                  onPress={handleTimeConfirm}
                >
                  <Text style={styles.pickerConfirmText}>Confirmar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {error && <Text style={commonStyles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  datePicker: {
    width: '100%',
    marginVertical: 20,
  },
  pickerButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  pickerCancelButton: {
    flex: 1,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    alignItems: 'center',
  },
  pickerConfirmButton: {
    flex: 1,
    padding: 12,
    backgroundColor: CONFIG.COLORS.primary,
    borderRadius: 8,
    alignItems: 'center',
  },
  pickerCancelText: {
    color: CONFIG.COLORS.secondaryText,
    fontSize: 16,
  },
  pickerConfirmText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
}); 