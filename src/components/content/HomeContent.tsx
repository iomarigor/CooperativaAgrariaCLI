import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { CONFIG } from '../../config';
import { FormModule } from '../../types';

interface HomeContentProps {
  userName: string;
  modules: FormModule[];
  isOnlineMode: boolean;
  onModulePress: (module: FormModule) => void;
}

const HomeContent: React.FC<HomeContentProps> = ({
  userName,
  modules,
  isOnlineMode,
  onModulePress,
}) => {
  const [searchText, setSearchText] = useState('');

  // Función para generar color e icono basado en el tipo de formulario
  const getModuleStyle = (module: FormModule) => {
    const description = module.description.toLowerCase();
    
    if (description.includes('taller') || description.includes('productores')) {
      return { color: '#FF9800', icon: '📊' };
    } else if (description.includes('asistencia') || description.includes('tecnica')) {
      return { color: '#2196F3', icon: '🔧' };
    } else if (description.includes('inspeccion') || description.includes('interna')) {
      return { color: '#4CAF50', icon: '🔍' };
    } else if (description.includes('credito') || description.includes('renovacion')) {
      return { color: '#F44336', icon: '💰' };
    } else if (description.includes('padron') || description.includes('socio')) {
      return { color: '#9C27B0', icon: '👥' };
    } else {
      return { color: '#607D8B', icon: '📋' };
    }
  };

  // Filtrar módulos basado en el texto de búsqueda
  const filteredModules = modules.filter(module =>
    module.description.toLowerCase().includes(searchText.toLowerCase()) ||
    module.project.toLowerCase().includes(searchText.toLowerCase()) ||
    module.comments.toLowerCase().includes(searchText.toLowerCase())
  );

  return (
    <View style={styles.container}>
      {/* Barra de Búsqueda */}
      <View style={styles.searchContainer}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar módulos..."
          value={searchText}
          onChangeText={setSearchText}
          placeholderTextColor="#999"
        />
      </View>

      {/* Mensaje de Bienvenida */}
      <Text style={styles.welcomeText}>Bienvenido, {userName}</Text>
      <Text style={styles.welcomeSubtext}>Selecciona un módulo para continuar</Text>

      {/* Lista de Módulos */}
      <ScrollView style={styles.modulesList} showsVerticalScrollIndicator={false}>
        {filteredModules.length > 0 ? (
          filteredModules.map((module) => {
            const moduleStyle = getModuleStyle(module);
            return (
              <TouchableOpacity
                key={module.formID}
                style={styles.moduleCard}
                onPress={() => onModulePress(module)}
              >
                <View style={[styles.moduleIconContainer, { backgroundColor: moduleStyle.color }]}>
                  <Text style={styles.moduleIconText}>{moduleStyle.icon}</Text>
                </View>
                <View style={styles.moduleInfo}>
                  <Text style={styles.moduleTitle}>{module.description}</Text>
                  <Text style={styles.moduleProject}>{module.project}</Text>
                  <Text style={styles.moduleDescription}>
                    {module.period} • ID: {module.formID}
                    {module.comments ? ` • ${module.comments}` : ''}
                  </Text>
                </View>
                <View style={styles.moduleArrowContainer}>
                  <Text style={styles.moduleArrow}>→</Text>
                </View>
              </TouchableOpacity>
            );
          })
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📭</Text>
            <Text style={styles.emptyTitle}>No hay módulos disponibles</Text>
            <Text style={styles.emptyDescription}>
              {isOnlineMode 
                ? 'Presiona el botón de actualizar para sincronizar' 
                : 'Conecta a internet para sincronizar los módulos'
              }
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  // Barra de búsqueda
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 25,
    paddingHorizontal: 15,
    paddingVertical: 12,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 10,
    color: '#999',
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  // Mensaje de bienvenida
  welcomeText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  welcomeSubtext: {
    fontSize: 14,
    color: '#666',
    marginBottom: 25,
  },
  // Lista de módulos
  modulesList: {
    flex: 1,
  },
  moduleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  moduleIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  moduleIconText: {
    fontSize: 20,
    color: '#FFFFFF',
  },
  moduleInfo: {
    flex: 1,
  },
  moduleTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 3,
  },
  moduleProject: {
    fontSize: 12,
    fontWeight: '600',
    color: CONFIG.COLORS.primary,
    marginBottom: 3,
  },
  moduleDescription: {
    fontSize: 11,
    color: '#666',
    lineHeight: 14,
  },
  moduleArrowContainer: {
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: CONFIG.COLORS.primary,
    borderRadius: 15,
  },
  moduleArrow: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  // Estado vacío
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 60,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 40,
  },
});

export default HomeContent; 