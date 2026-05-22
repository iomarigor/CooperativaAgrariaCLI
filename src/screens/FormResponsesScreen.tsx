import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  ActivityIndicator,
  FlatList
} from 'react-native';
import { CONFIG } from '../config';
import { dbService } from '../services/DatabaseService';
import { FormResponsesScreenProps } from '../types';

interface FormResponse {
  idFormRes: number;
  FormID: number;
  IDProyecto: number;
  Descripcion: string;
  FechaCreacion: string;
  FormDescription?: string;
}

const FormResponsesScreen: React.FC<FormResponsesScreenProps> = ({ route, navigation }) => {
  const { formID, title } = route.params;
  
  const [responses, setResponses] = useState<FormResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFormResponses();
  }, [formID]);

  const loadFormResponses = async () => {
    try {
      setLoading(true);
      
      // Obtener todas las respuestas del formulario específico
      const query = `
        SELECT 
          fr.idFormRes,
          fr.FormID,
          fr.IDProyecto,
          fr.Descripcion,
          fr.FechaCreacion,
          f.description as FormDescription
        FROM FormRes fr
        LEFT JOIN forms f ON fr.FormID = f.formID
        WHERE fr.FormID = ?
        ORDER BY fr.FechaCreacion DESC
      `;

      const result = await dbService.executeCustomQuery(query, [formID]);
      
      if (result.success && result.data) {
        setResponses(result.data.rows || []);
        console.log(`✅ Cargadas ${result.data.rows?.length || 0} respuestas para formulario ${formID}`);
      } else {
        console.error('❌ Error cargando respuestas:', result.error);
        setResponses([]);
      }

    } catch (error) {
      console.error('Error en loadFormResponses:', error);
      Alert.alert('Error', 'Error al cargar las respuestas del formulario');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (idFormRes: number) => {
    navigation.navigate('EditFormResponseScreen', {
      formID,
      idFormRes,
      title: `Editar Respuesta #${idFormRes}`
    });
  };

  const handleDelete = (idFormRes: number) => {
    Alert.alert(
      'Eliminar Respuesta',
      '¿Está seguro que desea eliminar esta respuesta? Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Eliminar', 
          style: 'destructive',
          onPress: () => deleteFormResponse(idFormRes)
        }
      ]
    );
  };

  const deleteFormResponse = async (idFormRes: number) => {
    try {
      setLoading(true);
      
      // Eliminar detalles primero (por foreign key)
      await dbService.executeCustomQuery(
        'DELETE FROM FormResDetail WHERE idFormRes = ?',
        [idFormRes]
      );
      
      // Eliminar la respuesta principal
      const result = await dbService.executeCustomQuery(
        'DELETE FROM FormRes WHERE idFormRes = ?',
        [idFormRes]
      );
      
      if (result.success) {
        console.log('✅ Respuesta eliminada exitosamente');
        Alert.alert('Éxito', 'Respuesta eliminada correctamente');
        loadFormResponses(); // Recargar la lista
      } else {
        console.error('❌ Error eliminando respuesta:', result.error);
        Alert.alert('Error', 'Error al eliminar la respuesta');
      }

    } catch (error) {
      console.error('Error en deleteFormResponse:', error);
      Alert.alert('Error', 'Error inesperado al eliminar la respuesta');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('es-ES', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return dateString;
    }
  };

  const renderResponseItem = ({ item }: { item: FormResponse }) => (
    <View style={styles.responseItem}>
      <View style={styles.responseHeader}>
        <Text style={styles.responseId}>#{item.idFormRes}</Text>
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.editButton]}
            onPress={() => handleEdit(item.idFormRes)}
          >
            <Text style={styles.actionButtonText}>✏️</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.deleteButton]}
            onPress={() => handleDelete(item.idFormRes)}
          >
            <Text style={styles.actionButtonText}>🗑️</Text>
          </TouchableOpacity>
        </View>
      </View>
      
      <Text style={styles.responseDescription}>
        {item.Descripcion || 'Sin descripción'}
      </Text>
      
      <Text style={styles.responseDate}>
        📅 {formatDate(item.FechaCreacion)}
      </Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={CONFIG.COLORS.primary} />
        <Text style={styles.loadingText}>Cargando respuestas...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{title}</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Content */}
      <View style={styles.content}>
        <View style={styles.statsContainer}>
          <Text style={styles.statsText}>
            📊 {responses.length} respuesta{responses.length !== 1 ? 's' : ''} encontrada{responses.length !== 1 ? 's' : ''}
          </Text>
        </View>

        {responses.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📝</Text>
            <Text style={styles.emptyTitle}>No hay respuestas</Text>
            <Text style={styles.emptyText}>
              Aún no se han registrado respuestas para este formulario.
            </Text>
          </View>
        ) : (
          <FlatList
            data={responses}
            renderItem={renderResponseItem}
            keyExtractor={(item) => item.idFormRes.toString()}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContainer}
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    marginTop: 20,
    fontSize: 16,
    color: CONFIG.COLORS.secondaryText,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 25,
    paddingBottom: 10,
    paddingHorizontal: 20,
    backgroundColor: CONFIG.COLORS.primary,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  statsContainer: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  statsText: {
    fontSize: 16,
    color: CONFIG.COLORS.secondaryText,
    textAlign: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: CONFIG.COLORS.secondaryText,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: CONFIG.COLORS.gray,
    textAlign: 'center',
    lineHeight: 22,
  },
  listContainer: {
    padding: 20,
  },
  responseItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  responseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  responseId: {
    fontSize: 16,
    fontWeight: 'bold',
    color: CONFIG.COLORS.primary,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 18,
  },
  editButton: {
    backgroundColor: CONFIG.COLORS.success,
  },
  deleteButton: {
    backgroundColor: CONFIG.COLORS.error,
  },
  actionButtonText: {
    fontSize: 16,
  },
  responseDescription: {
    fontSize: 16,
    color: CONFIG.COLORS.secondaryText,
    marginBottom: 8,
    lineHeight: 22,
  },
  responseDate: {
    fontSize: 14,
    color: CONFIG.COLORS.gray,
  },
});

export default FormResponsesScreen; 