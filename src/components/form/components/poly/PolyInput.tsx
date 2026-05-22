import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, Modal } from 'react-native';
import { BaseInputProps, commonStyles } from '../common';
import { CONFIG } from '../../../../config';
import { parsePoly, isValidPolyValue } from './polyFormat';
import { PolyMapEditor } from './PolyMapEditor';

let globalPolyNavigation: any = null;

export const setPolyNavigation = (navigation: any) => {
  globalPolyNavigation = navigation;
};

export interface PolyInputProps extends BaseInputProps {
  /**
   * `modal`: mapa en overlay (necesario dentro de Table: el navigator solo monta una pantalla).
   * `navigate`: comportamiento anterior (PolyMap en el stack).
   */
  polyMapPresentation?: 'navigate' | 'modal';
}

export const PolyInput: React.FC<PolyInputProps> = ({
  field,
  value,
  onChange,
  error,
  polyMapPresentation = 'navigate',
}) => {
  const [polyModalVisible, setPolyModalVisible] = useState(false);
  const parsed = value ? parsePoly(String(value)) : [];
  const hasPolygon = isValidPolyValue(value);

  const openMap = () => {
    if (polyMapPresentation === 'modal') {
      setPolyModalVisible(true);
      return;
    }
    if (!globalPolyNavigation?.navigate) {
      Alert.alert('Error', 'No se pudo abrir el mapa. Intente de nuevo.');
      return;
    }
    globalPolyNavigation.navigate('PolyMap', {
      initialValue: value ? String(value) : undefined,
      onPolygonSaved: (saved: string) => onChange(saved),
    });
  };

  const handleClear = () => {
    Alert.alert(
      'Eliminar polígono',
      '¿Quitar el polígono guardado?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => onChange(null) },
      ]
    );
  };

  const mapEditor = polyModalVisible ? (
    <PolyMapEditor
      initialValue={value ? String(value) : undefined}
      onComplete={(saved) => {
        onChange(saved);
        setPolyModalVisible(false);
      }}
      onDismiss={() => setPolyModalVisible(false)}
    />
  ) : null;

  return (
    <View style={commonStyles.inputContainer}>
      <Text style={commonStyles.label}>
        {field.description}
        {field.requiered && <Text style={commonStyles.required}> *</Text>}
      </Text>

      {hasPolygon ? (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Polígono registrado</Text>
            <Text style={styles.cardBadge}>{parsed.length} vértices</Text>
          </View>
          <Text style={styles.cardSub} numberOfLines={2}>
            {String(value)}
          </Text>
          <View style={styles.row}>
            <TouchableOpacity style={styles.primaryBtn} onPress={openMap}>
              <Text style={styles.primaryBtnText}>Editar en mapa</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryBtn} onPress={handleClear}>
              <Text style={styles.secondaryBtnText}>Eliminar</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity style={styles.placeholder} onPress={openMap} activeOpacity={0.85}>
          <Text style={styles.placeholderIcon}>🗺️</Text>
          <Text style={styles.placeholderTitle}>Dibujar polígono en el mapa</Text>
          <Text style={styles.placeholderSub}>
            Toque para abrir el mapa, active el seguimiento y recorra el terreno.
          </Text>
        </TouchableOpacity>
      )}

      {error ? <Text style={commonStyles.errorText}>{error}</Text> : null}

      <Modal
        visible={polyModalVisible}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setPolyModalVisible(false)}
      >
        {mapEditor}
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 14,
    backgroundColor: '#FFFFFF',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: CONFIG.COLORS.secondaryText,
  },
  cardBadge: {
    fontSize: 13,
    color: '#2E7D32',
    fontWeight: '600',
  },
  cardSub: {
    fontSize: 11,
    color: '#888',
    fontFamily: 'monospace',
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: CONFIG.COLORS.primary,
    paddingVertical: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: '#F8F8F8',
    paddingVertical: 12,
    borderRadius: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  secondaryBtnText: {
    color: '#D32F2F',
    fontSize: 14,
    fontWeight: '600',
  },
  placeholder: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 22,
    alignItems: 'center',
    backgroundColor: '#F8F8F8',
    borderStyle: 'dashed',
  },
  placeholderIcon: {
    fontSize: 36,
    marginBottom: 8,
  },
  placeholderTitle: {
    fontSize: 16,
    color: CONFIG.COLORS.secondaryText,
    fontWeight: '600',
    marginBottom: 4,
    textAlign: 'center',
  },
  placeholderSub: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
});
