import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, Text, TouchableOpacity, View } from 'react-native';
import { theme } from '../styles/theme';
import { ToastType } from '../types';

interface ToastProps {
  visible: boolean;
  message: string;
  type: ToastType;
  duration?: number;
  onHide: () => void;
}

const { width: screenWidth } = Dimensions.get('window');

export default function Toast({ visible, message, type, duration = 3000, onHide }: ToastProps) {
  const translateY = useRef(new Animated.Value(100)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      // Animar entrada
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();

      // Auto hide después del duration
      const timer = setTimeout(() => {
        hideToast();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [visible]);

  const hideToast = () => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 100,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onHide();
    });
  };

  const getToastConfig = () => {
    switch (type) {
      case 'success':
        return {
          backgroundColor: '#4CAF50',
          icon: '✅',
          textColor: '#fff'
        };
      case 'error':
        return {
          backgroundColor: '#F44336',
          icon: '❌',
          textColor: '#fff'
        };
      case 'warning':
        return {
          backgroundColor: '#FF9800',
          icon: '⚠️',
          textColor: '#fff'
        };
      case 'info':
        return {
          backgroundColor: '#2196F3',
          icon: 'ℹ️',
          textColor: '#fff'
        };
      default:
        return {
          backgroundColor: theme.colors.gray,
          icon: '📝',
          textColor: '#fff'
        };
    }
  };

  const config = getToastConfig();

  if (!visible) return null;

  return (
    <Animated.View
      style={{
        position: 'absolute',
        bottom: 50,
        left: 20,
        right: 20,
        zIndex: 9999,
        transform: [{ translateY }],
        opacity,
      }}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={hideToast}
        style={{
          backgroundColor: config.backgroundColor,
          paddingHorizontal: 20,
          paddingVertical: 16,
          borderRadius: 12,
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 60,
          shadowColor: '#000',
          shadowOffset: {
            width: 0,
            height: 4,
          },
          shadowOpacity: 0.3,
          shadowRadius: 4.65,
          elevation: 8,
        }}
      >
        {/* Icono */}
        <Text style={{
          fontSize: 20,
          marginRight: 12,
        }}>
          {config.icon}
        </Text>

        {/* Mensaje */}
        <Text style={{
          color: config.textColor,
          fontSize: 16,
          fontWeight: '500',
          flex: 1,
          lineHeight: 22,
        }}>
          {message}
        </Text>

        {/* Indicador de toque para cerrar */}
        <View style={{
          width: 4,
          height: 20,
          backgroundColor: 'rgba(255, 255, 255, 0.3)',
          borderRadius: 2,
          marginLeft: 12,
        }} />
      </TouchableOpacity>
    </Animated.View>
  );
}

export type { ToastType };
