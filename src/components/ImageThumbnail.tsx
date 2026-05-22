import React, { useState, useEffect } from 'react';
import { View, Image, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { FileService } from '../services/FileService';
import { CONFIG } from '../config';

interface ImageThumbnailProps {
  fileName: string;
  size?: number;
  onPress?: () => void;
  showFileName?: boolean;
}

export const ImageThumbnail: React.FC<ImageThumbnailProps> = ({ 
  fileName, 
  size = 60, 
  onPress,
  showFileName = false 
}) => {
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageExists, setImageExists] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const loadImage = async () => {
      try {
        setLoading(true);
        
        if (!fileName) {
          setImageExists(false);
          setImageUri(null);
          setLoading(false);
          return;
        }

        // Verificar si es una ruta completa (legacy) o solo nombre de archivo
        let actualFileName = fileName;
        if (fileName.includes('/')) {
          actualFileName = fileName.split('/').pop() || fileName;
        }

        const exists = await FileService.imageExists(actualFileName);
        setImageExists(exists);

        if (exists) {
          const fullPath = await FileService.getImagePath(actualFileName);
          setImageUri(`file://${fullPath}`);
          console.log('Imagen cargada:', {
            fileName: actualFileName,
            fullPath,
            uri: `file://${fullPath}`
          });
        } else {
          setImageUri(null);
        }
      } catch (error) {
        console.error('Error cargando imagen:', error);
        setImageExists(false);
        setImageUri(null);
      } finally {
        setLoading(false);
      }
    };

    loadImage();
  }, [fileName]);

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else if (imageUri) {
      // Mostrar imagen en tamaño completo por defecto
      Alert.alert(
        'Imagen',
        'Funcionalidad de vista completa en desarrollo',
        [{ text: 'OK' }]
      );
    }
  };

  const renderContent = () => {
    if (loading) {
      return (
        <View style={[styles.container, { width: size, height: size }]}>
          <Text style={styles.loadingText}>📷</Text>
        </View>
      );
    }

    if (!imageExists || !imageUri) {
      return (
        <View style={[styles.container, styles.noImageContainer, { width: size, height: size }]}>
          <Text style={styles.noImageText}>📷</Text>
          <Text style={styles.noImageSubtext}>Sin imagen</Text>
        </View>
      );
    }

    return (
      <View style={styles.imageWrapper}>
        <Image
          source={{ uri: imageUri }}
          style={[styles.image, { width: size, height: size }]}
          resizeMode="cover"
        />
        {showFileName && (
          <Text style={styles.fileName} numberOfLines={1}>
            {fileName}
          </Text>
        )}
      </View>
    );
  };

  return (
    <TouchableOpacity onPress={handlePress} disabled={!imageUri}>
      {renderContent()}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  noImageContainer: {
    backgroundColor: '#FAFAFA',
    borderStyle: 'dashed',
  },
  loadingText: {
    fontSize: 16,
    color: '#999',
  },
  noImageText: {
    fontSize: 14,
    color: '#999',
  },
  noImageSubtext: {
    fontSize: 8,
    color: '#999',
    marginTop: 2,
  },
  imageWrapper: {
    alignItems: 'center',
  },
  image: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  fileName: {
    fontSize: 10,
    color: CONFIG.COLORS.gray,
    marginTop: 4,
    textAlign: 'center',
    maxWidth: 80,
  },
}); 