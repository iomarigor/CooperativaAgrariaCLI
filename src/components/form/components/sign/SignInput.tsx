import React, { useState, useRef } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet, Alert } from 'react-native';
import SignatureScreen from 'react-native-signature-canvas';
import { BaseInputProps, commonStyles } from '../common';
import { CONFIG } from '../../../../config';
import { FileService } from '../../../../services/FileService';
import { ImageThumbnail } from '../../../ImageThumbnail';

export const SignInput: React.FC<BaseInputProps> = ({ 
  field, 
  value, 
  onChange, 
  error 
}) => {
  const [showSignature, setShowSignature] = useState(false);
  const signatureRef = useRef<any>(null);

  const handleSignature = async (signature: string) => {
    try {
      if (signature) {
        // Convertir la firma base64 a un archivo
        const fileName = `signature_${field.formFieldID}_${Date.now()}.png`;
        const base64Data = signature.split('data:image/png;base64,')[1];
        
        // Guardar la firma como imagen
        await FileService.saveBase64Image(base64Data, fileName);
        
        // Guardar la referencia al archivo
        onChange(fileName);
        console.log('Firma guardada:', fileName);
      }
    } catch (error) {
      console.error('Error guardando firma:', error);
      Alert.alert('Error', 'No se pudo guardar la firma');
    }
    setShowSignature(false);
  };

  const handleClear = () => {
    onChange('');
  };

  const handleOpenSignature = () => {
    setShowSignature(true);
  };

  return (
    <View style={commonStyles.inputContainer}>
      <Text style={commonStyles.label}>
        {field.description}
        {field.requiered && <Text style={commonStyles.required}> *</Text>}
      </Text>

      {value ? (
        <View style={styles.previewContainer}>
          <ImageThumbnail fileName={value} size={120} />
          <View style={styles.previewActions}>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={handleOpenSignature}
            >
              <Text style={styles.actionButtonText}>Cambiar</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.actionButton, styles.clearButton]}
              onPress={handleClear}
            >
              <Text style={[styles.actionButtonText, styles.clearButtonText]}>Borrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity 
          style={[styles.signatureButton, error && commonStyles.inputError]}
          onPress={handleOpenSignature}
        >
          <Text style={styles.signatureButtonText}>Firmar aquí</Text>
        </TouchableOpacity>
      )}

      {error && <Text style={commonStyles.errorText}>{error}</Text>}

      <Modal visible={showSignature} animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Firma Digital</Text>
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={() => setShowSignature(false)}
            >
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.signatureContainer}>
            <SignatureScreen
              ref={signatureRef}
              onOK={handleSignature}
              onEmpty={() => Alert.alert('Error', 'Por favor realice una firma')}
              descriptionText="Firme aquí"
              clearText="Limpiar"
              confirmText="Guardar"
              webStyle={`
                body {
                  margin: 0;
                  height: 100vh;
                  overflow: hidden;
                }
                .m-signature-pad {
                  margin: 0;
                  height: 100vh;
                  background-color: #fff;
                }
                .m-signature-pad--body {
                  position: absolute;
                  top: 0;
                  left: 0;
                  right: 0;
                  bottom: 0;
                  padding: 0;
                }
                .m-signature-pad--body canvas {
                  position: absolute;
                  left: 0;
                  top: 0;
                  width: 100%;
                  height: 100%;
                  border: none;
                  border-radius: 0;
                }
                .m-signature-pad--footer {
                  display: none;
                }
              `}
              backgroundColor="rgb(255,255,255)"
              penColor="black"
            />
            <View style={styles.signatureActions}>
              <TouchableOpacity 
                style={[styles.signatureButton, styles.cancelButton]}
                onPress={() => setShowSignature(false)}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.signatureButton, styles.saveButton]}
                onPress={() => {
                  // @ts-ignore - el método readSignature existe pero no está en los tipos
                  if (signatureRef.current?.readSignature) {
                    // @ts-ignore
                    signatureRef.current.readSignature();
                  }
                }}
              >
                <Text style={styles.saveButtonText}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  signatureContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    position: 'relative',
  },
  signatureActions: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  signatureButton: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  saveButton: {
    backgroundColor: CONFIG.COLORS.primary,
  },
  cancelButtonText: {
    fontSize: 16,
    color: CONFIG.COLORS.secondaryText,
    fontWeight: '600',
  },
  saveButtonText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  signatureButtonText: {
    fontSize: 16,
    color: CONFIG.COLORS.gray,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: CONFIG.COLORS.primary,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  closeButton: {
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 15,
  },
  closeButtonText: {
    fontSize: 16,
    color: '#FFFFFF',
  },
  previewContainer: {
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  previewActions: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 12,
  },
  actionButton: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    backgroundColor: CONFIG.COLORS.primary,
    borderRadius: 4,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  clearButton: {
    backgroundColor: '#FF4444',
  },
  clearButtonText: {
    color: '#FFFFFF',
  },
});