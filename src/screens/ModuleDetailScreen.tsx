import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, SafeAreaView, StatusBar, Alert, ActivityIndicator } from 'react-native';
import { CONFIG } from '../config';
import { ModuleDetailScreenProps } from '../types';
import { getDynamicPadding } from '../utils/SafeAreaUtils';
import { ApiService } from '../services/ApiService';
import { dbService } from '../services/DatabaseService';
import { ExportService } from '../services/ExportService';

const ModuleDetailScreen: React.FC<ModuleDetailScreenProps> = ({ route, navigation }) => {
  const { moduleId, title } = route.params;
  const [exporting, setExporting] = useState(false);

  const getModuleContent = () => {
    switch (moduleId) {
      case '1':
        return {
          description: 'Sistema de monitoreo agronómico para la Cooperativa Agraria CAC LA PROSPERIDAD DE CHIRINOS',
          features: [
            'Registro de cultivos',
            'Control de plagas y enfermedades',
            'Seguimiento de fertilización',
            'Reportes de producción',
            'Análisis de suelo',
          ],
          icon: '🌱',
          color: '#4CAF50',
        };
      case '2':
        return {
          description: 'Sistema de seguimiento y renovación de créditos para socios de la cooperativa',
          features: [
            'Historial crediticio',
            'Solicitudes de renovación',
            'Estado de pagos',
            'Evaluación de riesgo',
            'Reportes financieros',
          ],
          icon: '💰',
          color: '#2196F3',
        };
      case '3':
        return {
          description: 'Gestión completa del padrón de socios activos de la cooperativa',
          features: [
            'Registro de socios',
            'Datos personales',
            'Historial de participación',
            'Estado de membresía',
            'Documentos digitales',
          ],
          icon: '👥',
          color: '#FF9800',
        };
      case '4':
        return {
          description: 'Programa de capacitación para productores durante el año 2023',
          features: [
            'Talleres programados',
            'Lista de participantes',
            'Material didáctico',
            'Evaluaciones',
            'Certificaciones',
          ],
          icon: '🎓',
          color: '#9C27B0',
        };
      case '5':
        return {
          description: 'Ficha de asistencia técnica versión 2 para productores',
          features: [
            'Registro de visitas',
            'Recomendaciones técnicas',
            'Seguimiento de cultivos',
            'Diagnósticos',
            'Plan de mejora',
          ],
          icon: '📋',
          color: '#F44336',
        };
      default:
        return {
          description: 'Módulo de la cooperativa agraria',
          features: ['Funcionalidad en desarrollo'],
          icon: '📱',
          color: CONFIG.COLORS.primary,
        };
    }
  };

  const moduleContent = getModuleContent();

  // Función para exportar datos del formulario
  const handleExportData = async () => {
    try {
      setExporting(true);
      console.log('=== INICIANDO EXPORTACIÓN DE DATOS ===');
      
      // Obtener datos del formulario desde la BD local
      const formID = parseInt(moduleId);
      console.log(`Exportando datos del formulario ${formID}`);
      
      const responsesResult = await ExportService.exportFormResponse(formID);
      
      if (!responsesResult) {
        throw new Error(responsesResult || 'Error obteniendo datos para exportar');
      }
      
      const formData = responsesResult;
      console.log(`Datos obtenidos: ${formData.details.length} registros`);
      console.log(JSON.stringify(formData.details, null, 2));
      if (formData.details.length === 0) {
        Alert.alert(
          'Sin datos para exportar',
          'No hay registros de este formulario para exportar.',
          [{ text: 'OK' }]
        );
        return;
      }
      
      // Exportar datos al servidor
      console.log('Enviando datos al servidor...');
      const exportResult = await ApiService.exportFormData(formData.details);
      
      if (exportResult.success) {
        console.log('✅ Exportación exitosa');
        console.log('Respuesta completa del servidor:', exportResult.data);
        Alert.alert(
          'Exportación Exitosa',
          `Se exportaron ${formData.length} registros al servidor correctamente.`,
          [{ text: 'OK' }]
        );
      } else {
        console.error('❌ Error en exportación:', exportResult.error);
        console.log('Respuesta completa del servidor:', exportResult.data);
        
        // Mostrar mensaje específico del servidor si está disponible
        let errorMessage = exportResult.error;
        if (exportResult.data?.mensaje) {
          errorMessage = exportResult.data.mensaje;
        }
        
        Alert.alert(
          'Error de Exportación',
          `No se pudieron exportar los datos:\n\n${errorMessage}`,
          [{ text: 'OK' }]
        );
      }
      
    } catch (error: any) {
      console.error('Error en exportación:', error);
      Alert.alert(
        'Error',
        `Error durante la exportación: ${error.message || 'Error desconocido'}`,
        [{ text: 'OK' }]
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header con botón de cerrar */}
        <View style={styles.topHeader}>
        <Text style={styles.headerTitle}>Detalle del Módulo</Text>
        <TouchableOpacity 
          style={styles.closeButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.closeButtonText}>✕</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollContainer}>
        <View style={styles.header}>
          <View style={[styles.iconContainer, { backgroundColor: moduleContent.color }]}>
            <Text style={styles.icon}>{moduleContent.icon}</Text>
          </View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.description}>{moduleContent.description}</Text>
        </View>

      <View style={styles.content}>
        <Text style={styles.sectionTitle}>Características</Text>
        {moduleContent.features.map((feature, index) => (
          <View key={index} style={styles.featureItem}>
            <Text style={styles.featureBullet}>•</Text>
            <Text style={styles.featureText}>{feature}</Text>
          </View>
        ))}

        <View style={styles.buttonsContainer}>
          {/* Primera fila: Registrar y Listar */}
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: moduleContent.color }]}
              onPress={() => {
                // Navegar al formulario dinámico usando el formID del módulo
                navigation.navigate('FormScreen', {
                  formID: parseInt(moduleId),
                  title: title
                });
              }}
            >
              <View style={styles.buttonContent}>
                <Text style={styles.buttonIcon}>📝</Text>
                <Text style={styles.actionButtonText}>Registrar</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: CONFIG.COLORS.success }]}
              onPress={() => {
                // Navegar a la pantalla de respuestas del formulario
                navigation.navigate('FormResponsesScreen', {
                  formID: parseInt(moduleId),
                  title: title
                });
              }}
            >
              <View style={styles.buttonContent}>
                <Text style={styles.buttonIcon}>📋</Text>
                <Text style={styles.actionButtonText}>Listar</Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Segunda fila: Exportar */}
          <TouchableOpacity
            style={[
              styles.exportButton, 
              { backgroundColor: CONFIG.COLORS.warning || '#FF9800' },
              exporting && styles.actionButtonDisabled
            ]}
            onPress={handleExportData}
            disabled={exporting}
          >
            <View style={styles.buttonContent}>
              {exporting ? (
                <ActivityIndicator size="small" color="#FFFFFF" style={styles.buttonSpinner} />
              ) : (
                <Text style={styles.buttonIcon}>📤</Text>
              )}
              <Text style={styles.actionButtonText}>
                {exporting ? 'Exportando...' : 'Exportar'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.statusContainer}>
          <Text style={styles.statusText}>Estado: En desarrollo</Text>
          <Text style={styles.versionText}>Versión: 1.0.0</Text>
        </View>
      </View>
      </ScrollView>
    </View>
  </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: CONFIG.COLORS.primaryBackground,
  },
  container: {
    flex: 1,
    backgroundColor: CONFIG.COLORS.primaryBackground,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: getDynamicPadding().header.top,
    paddingBottom: getDynamicPadding().header.bottom,
    paddingHorizontal: 20,
    backgroundColor: CONFIG.COLORS.primary,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
  },
  closeButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
  },
  closeButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  scrollContainer: {
    flex: 1,
  },
  header: {
    padding: 20,
    alignItems: 'center',
    backgroundColor: CONFIG.COLORS.lightGray,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  icon: {
    fontSize: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: CONFIG.COLORS.secondaryText,
    textAlign: 'center',
    marginBottom: 8,
  },
  description: {
    fontSize: 16,
    color: CONFIG.COLORS.gray,
    textAlign: 'center',
    lineHeight: 22,
  },
  content: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: CONFIG.COLORS.secondaryText,
    marginBottom: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  featureBullet: {
    fontSize: 16,
    color: CONFIG.COLORS.primary,
    marginRight: 8,
    marginTop: 2,
  },
  featureText: {
    fontSize: 16,
    color: CONFIG.COLORS.secondaryText,
    flex: 1,
    lineHeight: 22,
  },
  buttonsContainer: {
    flexDirection: 'column',
    gap: 12,
    marginTop: 30,
    marginBottom: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  exportButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  actionButtonDisabled: {
    opacity: 0.6,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  buttonSpinner: {
    marginRight: 8,
  },
  actionButtonText: {
    color: CONFIG.COLORS.titleText,
    fontSize: 16,
    fontWeight: 'bold',
  },
  statusContainer: {
    backgroundColor: CONFIG.COLORS.lightGray,
    padding: 16,
    borderRadius: 8,
    marginTop: 10,
  },
  statusText: {
    fontSize: 14,
    color: CONFIG.COLORS.gray,
    marginBottom: 4,
  },
  versionText: {
    fontSize: 14,
    color: CONFIG.COLORS.gray,
  },
});

export default ModuleDetailScreen; 