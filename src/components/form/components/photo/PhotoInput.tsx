import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  Image, 
  Alert,
  Modal,
  StyleSheet,
  Dimensions,
  Platform,
  PermissionsAndroid
} from 'react-native';
import { launchImageLibrary, launchCamera, ImagePickerResponse, MediaType, PhotoQuality } from 'react-native-image-picker';
import { BaseInputProps, commonStyles } from '../common';
import { CONFIG } from '../../../../config';
import { FileService } from '../../../../services/FileService';

const { width } = Dimensions.get('window');

interface PhotoInputProps extends BaseInputProps {
  maxWidth?: number;
  maxHeight?: number;
  quality?: PhotoQuality;
}

export const PhotoInput: React.FC<PhotoInputProps> = ({ 
  field, 
  value, 
  onChange, 
  error,
  maxWidth = 800,
  maxHeight = 600,
  quality = 0.8 as PhotoQuality
}) => {
  const [showModal, setShowModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [imageUri, setImageUri] = useState<string | null>(null);

  // Inicializar FileService y cargar imagen si existe
  useEffect(() => {
    const initializeService = async () => {
      await FileService.initialize();
      if (value && typeof value === 'string') {
        // Verificar si es una ruta completa (legacy) o solo nombre de archivo
        let fileName = value;
        if (value.includes('/')) {
          // Si contiene '/', extraer solo el nombre del archivo
          fileName = value.split('/').pop() || value;
        }
        
        const imagePath = FileService.getImagePath(fileName);
        const exists = await FileService.imageExists(fileName);
        
        if (exists) {
          setImageUri(`file://${imagePath}`);
        } else {
          console.warn('Imagen no encontrada:', fileName);
          setImageUri(null);
        }
      }
    };

    initializeService();
  }, [value]);

  const requestCameraPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Permisos de Cámara',
            message: 'Esta aplicación necesita acceso a la cámara para tomar fotos.',
            buttonNeutral: 'Preguntar después',
            buttonNegative: 'Cancelar',
            buttonPositive: 'Aceptar',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    return true;
  };

  const handleImagePicker = () => {
    setShowModal(true);
  };

  const processImageSelection = async (imageUri: string) => {
    try {
      setIsLoading(true);
      
      // Eliminar imagen anterior si existe
      if (value && typeof value === 'string') {
        await FileService.deleteImage(value);
      }

      // Guardar nueva imagen
      const result = await FileService.saveImage(imageUri);
      
      if (result.success && result.filePath) {
        // Actualizar estado local para mostrar la imagen
        const fullPath = FileService.getImagePath(result.filePath);
        setImageUri(`file://${fullPath}`);
        
        // Guardar solo el nombre del archivo en el formulario
        onChange(result.filePath);
        
        console.log('Imagen guardada exitosamente:', result.filePath);
      } else {
        Alert.alert('Error', result.error || 'Error al guardar la imagen');
      }
    } catch (error) {
      console.error('Error procesando imagen:', error);
      Alert.alert('Error', 'Error al procesar la imagen');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCamera = async () => {
    setShowModal(false);
    setIsLoading(true);

    const hasPermission = await requestCameraPermission();
    if (!hasPermission) {
      Alert.alert('Error', 'Se requieren permisos de cámara para tomar fotos');
      setIsLoading(false);
      return;
    }

    const options = {
      mediaType: 'photo' as MediaType,
      maxWidth,
      maxHeight,
      quality,
      includeBase64: false,
      storageOptions: {
        skipBackup: true,
        path: 'images',
      },
    };

    launchCamera(options, (response: ImagePickerResponse) => {
      if (response.didCancel) {
        console.log('Usuario canceló la cámara');
        setIsLoading(false);
      } else if (response.errorMessage) {
        Alert.alert('Error', response.errorMessage);
        setIsLoading(false);
      } else if (response.assets && response.assets[0] && response.assets[0].uri) {
        processImageSelection(response.assets[0].uri);
      } else {
        setIsLoading(false);
      }
    });
  };

  const handleGallery = () => {
    setShowModal(false);
    setIsLoading(true);

    const options = {
      mediaType: 'photo' as MediaType,
      maxWidth,
      maxHeight,
      quality,
      includeBase64: false,
      storageOptions: {
        skipBackup: true,
        path: 'images',
      },
    };

    launchImageLibrary(options, (response: ImagePickerResponse) => {
      if (response.didCancel) {
        console.log('Usuario canceló la galería');
        setIsLoading(false);
      } else if (response.errorMessage) {
        Alert.alert('Error', response.errorMessage);
        setIsLoading(false);
      } else if (response.assets && response.assets[0] && response.assets[0].uri) {
        processImageSelection(response.assets[0].uri);
      } else {
        setIsLoading(false);
      }
    });
  };

  const handleRemoveImage = () => {
    Alert.alert(
      'Eliminar imagen',
      '¿Está seguro que desea eliminar esta imagen?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Eliminar', 
          onPress: async () => {
            if (value && typeof value === 'string') {
              await FileService.deleteImage(value);
            }
            setImageUri(null);
            onChange(null);
          }
        }
      ]
    );
  };

  return (
    <View style={commonStyles.inputContainer}>
      <Text style={commonStyles.label}>
        {field.description}
        {field.requiered && <Text style={commonStyles.required}> *</Text>}
      </Text>
      
      {imageUri ? (
        <View style={styles.imageContainer}>
          <Image source={{ uri: imageUri }} style={styles.selectedImage} />
          <View style={styles.imageActions}>
            <TouchableOpacity 
              style={styles.changeImageButton}
              onPress={handleImagePicker}
              disabled={isLoading}
            >
              <Text style={styles.changeImageText}>
                {isLoading ? 'Guardando...' : '📷 Cambiar'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.removeImageButton}
              onPress={handleRemoveImage}
              disabled={isLoading}
            >
              <Text style={styles.removeImageText}>🗑️ Eliminar</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity 
          style={[
            styles.addImageButton,
            error && commonStyles.inputError
          ]}
          onPress={handleImagePicker}
          disabled={isLoading}
        >
          <Text style={styles.addImageIcon}>📷</Text>
          <Text style={styles.addImageText}>
            {isLoading ? 'Guardando...' : 'Agregar foto'}
          </Text>
          <Text style={styles.addImageSubtext}>
            Toca para abrir cámara o galería
          </Text>
        </TouchableOpacity>
      )}

      {error && <Text style={commonStyles.errorText}>{error}</Text>}

      {/* Modal para seleccionar origen */}
      <Modal
        visible={showModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={commonStyles.modalOverlay}>
          <View style={commonStyles.modalContainer}>
            <Text style={commonStyles.modalTitle}>Seleccionar imagen</Text>
            
            <TouchableOpacity 
              style={styles.modalButton}
              onPress={handleCamera}
              disabled={isLoading}
            >
              <Text style={styles.modalButtonIcon}>📷</Text>
              <Text style={styles.modalButtonText}>Tomar foto</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.modalButton}
              onPress={handleGallery}
              disabled={isLoading}
            >
              <Text style={styles.modalButtonIcon}>🖼️</Text>
              <Text style={styles.modalButtonText}>Elegir de galería</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.modalCancelButton}
              onPress={() => setShowModal(false)}
              disabled={isLoading}
            >
              <Text style={styles.modalCancelText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  imageContainer: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  selectedImage: {
    width: '100%',
    height: 200,
    resizeMode: 'cover',
  },
  imageActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  changeImageButton: {
    flex: 1,
    padding: 12,
    alignItems: 'center',
    backgroundColor: '#F8F8F8',
    borderRightWidth: 1,
    borderRightColor: '#E0E0E0',
  },
  changeImageText: {
    fontSize: 14,
    color: CONFIG.COLORS.primary,
    fontWeight: '600',
  },
  removeImageButton: {
    flex: 1,
    padding: 12,
    alignItems: 'center',
    backgroundColor: '#F8F8F8',
  },
  removeImageText: {
    fontSize: 14,
    color: '#FF4444',
    fontWeight: '600',
  },
  addImageButton: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 30,
    alignItems: 'center',
    backgroundColor: '#F8F8F8',
    borderStyle: 'dashed',
  },
  addImageIcon: {
    fontSize: 40,
    marginBottom: 10,
  },
  addImageText: {
    fontSize: 16,
    color: CONFIG.COLORS.secondaryText,
    fontWeight: '600',
    marginBottom: 5,
  },
  addImageSubtext: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
  modalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F8F8F8',
    borderRadius: 8,
    marginBottom: 12,
  },
  modalButtonIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  modalButtonText: {
    fontSize: 16,
    color: CONFIG.COLORS.secondaryText,
    fontWeight: '600',
  },
  modalCancelButton: {
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  modalCancelText: {
    fontSize: 16,
    color: '#999',
  },
}); 