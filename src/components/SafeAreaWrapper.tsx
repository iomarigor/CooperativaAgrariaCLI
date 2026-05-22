import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Platform, StatusBar, Dimensions } from 'react-native';
import { CONFIG } from '../config';
import { getSystemNavigationBarHeight, getHeaderPadding } from '../utils/SafeAreaUtils';

interface SafeAreaWrapperProps {
  children: React.ReactNode;
  style?: any;
  bottomPadding?: boolean;
  topPadding?: boolean;
  headerPadding?: boolean;
}

const SafeAreaWrapper: React.FC<SafeAreaWrapperProps> = ({ 
  children, 
  style, 
  bottomPadding = true,
  topPadding = true,
  headerPadding = false
}) => {
  const [safeAreaInsets, setSafeAreaInsets] = useState({
    top: 0,
    bottom: 0,
    left: 0,
    right: 0
  });

  useEffect(() => {
    const updateSafeAreaInsets = () => {
      const statusBarHeight = StatusBar.currentHeight || 0;
      const navigationBarHeight = getSystemNavigationBarHeight();
      
      setSafeAreaInsets({
        top: statusBarHeight,
        bottom: navigationBarHeight,
        left: 0,
        right: 0
      });
    };

    updateSafeAreaInsets();
    
    // Escuchar cambios en las dimensiones de la pantalla
    const subscription = Dimensions.addEventListener('change', updateSafeAreaInsets);
    
    return () => {
      subscription?.remove();
    };
  }, []);

  const containerStyle = [
    styles.container,
    style,
    topPadding && { paddingTop: safeAreaInsets.top },
    bottomPadding && { paddingBottom: safeAreaInsets.bottom },
    headerPadding && { 
      paddingTop: getHeaderPadding().top,
      paddingBottom: getHeaderPadding().bottom 
    }
  ];

  return (
    <View style={containerStyle}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: CONFIG.COLORS.primaryBackground,
  },
});

export default SafeAreaWrapper; 