import React, { useEffect } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { images } from '../assets/images';
import { CONFIG } from '../config';
import { StorageService } from '../storage/StorageService';
import { SplashScreenProps } from '../types';

const SplashScreen: React.FC<SplashScreenProps> = ({ navigation }) => {
  
  useEffect(() => {
    const checkAuthentication = async () => {
      try {
        // Esperar duración del splash
        await new Promise(resolve => setTimeout(resolve, CONFIG.APP.SPLASH_DURATION));
        
        // Verificar si hay sesión válida
        const isSessionValid = await StorageService.isSessionValid();
        
        if (isSessionValid) {
          navigation.replace('Main');
        } else {
          navigation.replace('Login');
        }
      } catch (error) {
        console.error('Error during splash:', error);
        navigation.replace('Login');
      }
    };

    checkAuthentication();
  }, [navigation]);

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Image 
          source={images.splashIcon} 
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.title}>Cooperativa Agraria</Text>
        <Text style={styles.subtitle}>CAC LA PROSPERIDAD DE CHIRINOS</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: CONFIG.COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: CONFIG.COLORS.titleText,
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: CONFIG.COLORS.titleText,
    textAlign: 'center',
    opacity: 0.9,
  },
});

export default SplashScreen; 