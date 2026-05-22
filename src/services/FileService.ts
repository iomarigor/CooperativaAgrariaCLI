import RNFS from 'react-native-fs';

export class FileService {
  private static readonly BASE_PATH = RNFS.DocumentDirectoryPath;
  private static readonly IMAGES_DIR = 'images';

  static async initialize(): Promise<void> {
    try {
      const imagesPath = `${this.BASE_PATH}/${this.IMAGES_DIR}`;
      const exists = await RNFS.exists(imagesPath);
      if (!exists) {
        await RNFS.mkdir(imagesPath);
        console.log('Directorio de imágenes creado:', imagesPath);
      }
    } catch (error) {
      console.error('Error inicializando FileService:', error);
    }
  }

  static async saveImage(sourceUri: string): Promise<{ success: boolean; filePath?: string; error?: string }> {
    try {
      // Generar nombre único para el archivo
      const timestamp = Date.now();
      const randomString = Math.random().toString(36).substring(7);
      const fileName = `image_${timestamp}_${randomString}.jpg`;
      const destinationPath = `${this.BASE_PATH}/${this.IMAGES_DIR}/${fileName}`;

      // Copiar el archivo
      await RNFS.copyFile(sourceUri, destinationPath);
      console.log('Imagen guardada:', destinationPath);

      return {
        success: true,
        filePath: fileName
      };
    } catch (error) {
      console.error('Error guardando imagen:', error);
      return {
        success: false,
        error: 'Error al guardar la imagen'
      };
    }
  }

  static async saveBase64Image(base64Data: string, fileName: string): Promise<string> {
    try {
      const filePath = `${this.BASE_PATH}/${this.IMAGES_DIR}/${fileName}`;
      await RNFS.writeFile(filePath, base64Data, 'base64');
      console.log('Imagen guardada:', filePath);
      return fileName;
    } catch (error) {
      console.error('Error guardando imagen:', error);
      throw error;
    }
  }

  static getImagePath(fileName: string): string {
    return `${this.BASE_PATH}/${this.IMAGES_DIR}/${fileName}`;
  }

  static async deleteImage(fileName: string): Promise<void> {
    try {
      const filePath = this.getImagePath(fileName);
      const exists = await RNFS.exists(filePath);
      if (exists) {
        await RNFS.unlink(filePath);
        console.log('Imagen eliminada:', filePath);
      }
    } catch (error) {
      console.error('Error eliminando imagen:', error);
      throw error;
    }
  }

  static async imageExists(fileName: string): Promise<boolean> {
    try {
      const filePath = this.getImagePath(fileName);
      return await RNFS.exists(filePath);
    } catch (error) {
      console.error('Error verificando imagen:', error);
      return false;
    }
  }

  static async readImageAsBase64(fileName: string): Promise<string | null> {
    try {
      const filePath = this.getImagePath(fileName);
      const exists = await RNFS.exists(filePath);
      if (!exists) {
        console.warn('Imagen no encontrada:', filePath);
        return null;
      }
      const base64Data = await RNFS.readFile(filePath, 'base64');
      return base64Data;
    } catch (error) {
      console.error('Error leyendo imagen:', error);
      return null;
    }
  }
}