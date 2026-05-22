import RNFS from 'react-native-fs';
import { Platform } from 'react-native';

export class FileService {
  // Directorio base para archivos de la app
  private static readonly APP_DIRECTORY = Platform.select({
    ios: RNFS.DocumentDirectoryPath,
    android: RNFS.ExternalDirectoryPath || RNFS.DocumentDirectoryPath,
  });

  // Subdirectorio para imágenes
  private static readonly IMAGES_DIRECTORY = `${FileService.APP_DIRECTORY}/images`;

  // Inicializar el servicio creando directorios necesarios
  static async initialize(): Promise<void> {
    try {
      // Crear directorio de imágenes si no existe
      const imagesDirExists = await RNFS.exists(FileService.IMAGES_DIRECTORY);
      if (!imagesDirExists) {
        await RNFS.mkdir(FileService.IMAGES_DIRECTORY);
        console.log('Directorio de imágenes creado:', FileService.IMAGES_DIRECTORY);
      }
    } catch (error) {
      console.error('Error inicializando FileService:', error);
    }
  }

  // Generar nombre único para archivo
  private static generateUniqueFileName(extension: string = 'jpg'): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    return `IMG_${timestamp}_${random}.${extension}`;
  }

  // Guardar imagen desde URI temporal a carpeta permanente
  static async saveImage(sourceUri: string): Promise<{ success: boolean; filePath?: string; error?: string }> {
    try {
      // Verificar que el archivo source existe
      const sourceExists = await RNFS.exists(sourceUri);
      if (!sourceExists) {
        return { success: false, error: 'Archivo fuente no encontrado' };
      }

      // Generar nombre único para el archivo
      const fileName = FileService.generateUniqueFileName();
      const destinationPath = `${FileService.IMAGES_DIRECTORY}/${fileName}`;

      // Copiar archivo a directorio permanente
      await RNFS.copyFile(sourceUri, destinationPath);

      // Verificar que se copió correctamente
      const destExists = await RNFS.exists(destinationPath);
      if (!destExists) {
        return { success: false, error: 'Error al copiar el archivo' };
      }

      console.log('Imagen guardada exitosamente:', destinationPath);
      return { success: true, filePath: fileName }; // Retornar solo el nombre del archivo
    } catch (error) {
      console.error('Error guardando imagen:', error);
      return { success: false, error: 'Error al guardar la imagen' };
    }
  }

  // Obtener ruta completa desde nombre de archivo
  static getImagePath(fileName: string): string {
    return `${FileService.IMAGES_DIRECTORY}/${fileName}`;
  }

  // Verificar si una imagen existe
  static async imageExists(fileName: string): Promise<boolean> {
    try {
      const fullPath = FileService.getImagePath(fileName);
      return await RNFS.exists(fullPath);
    } catch (error) {
      console.error('Error verificando existencia de imagen:', error);
      return false;
    }
  }

  // Eliminar imagen
  static async deleteImage(fileName: string): Promise<boolean> {
    try {
      const fullPath = FileService.getImagePath(fileName);
      const exists = await RNFS.exists(fullPath);
      
      if (exists) {
        await RNFS.unlink(fullPath);
        console.log('Imagen eliminada:', fullPath);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error eliminando imagen:', error);
      return false;
    }
  }

  // Obtener información de una imagen
  static async getImageInfo(fileName: string): Promise<{ size: number; exists: boolean } | null> {
    try {
      const fullPath = FileService.getImagePath(fileName);
      const exists = await RNFS.exists(fullPath);
      
      if (!exists) {
        return { size: 0, exists: false };
      }

      const stats = await RNFS.stat(fullPath);
      return {
        size: stats.size,
        exists: true
      };
    } catch (error) {
      console.error('Error obteniendo información de imagen:', error);
      return null;
    }
  }

  // Limpiar imágenes huérfanas (opcional)
  static async cleanupOrphanedImages(usedFileNames: string[]): Promise<number> {
    try {
      const files = await RNFS.readdir(FileService.IMAGES_DIRECTORY);
      let deletedCount = 0;

      for (const fileName of files) {
        if (!usedFileNames.includes(fileName)) {
          const deleted = await FileService.deleteImage(fileName);
          if (deleted) {
            deletedCount++;
          }
        }
      }

      console.log(`Limpieza completada: ${deletedCount} imágenes eliminadas`);
      return deletedCount;
    } catch (error) {
      console.error('Error en limpieza de imágenes:', error);
      return 0;
    }
  }

  // Obtener tamaño total usado por imágenes
  static async getTotalImageSize(): Promise<number> {
    try {
      const files = await RNFS.readdir(FileService.IMAGES_DIRECTORY);
      let totalSize = 0;

      for (const fileName of files) {
        const info = await FileService.getImageInfo(fileName);
        if (info) {
          totalSize += info.size;
        }
      }

      return totalSize;
    } catch (error) {
      console.error('Error calculando tamaño total:', error);
      return 0;
    }
  }

  // Obtener lista de todas las imágenes
  static async getAllImages(): Promise<string[]> {
    try {
      return await RNFS.readdir(FileService.IMAGES_DIRECTORY);
    } catch (error) {
      console.error('Error obteniendo lista de imágenes:', error);
      return [];
    }
  }
} 