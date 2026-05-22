import { StyleSheet } from 'react-native';
import { CONFIG } from '../../../../config';

export const commonStyles = StyleSheet.create({
  // Contenedor base
  inputContainer: {
    marginBottom: 20,
  },
  
  // Etiquetas
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: CONFIG.COLORS.secondaryText,
    marginBottom: 8,
  },
  required: {
    color: '#FF4444',
  },
  
  // Inputs básicos
  textInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
    minHeight: 100,
  },
  
  // Estados de error
  inputError: {
    borderColor: '#FF4444',
  },
  errorText: {
    color: '#FF4444',
    fontSize: 14,
    marginTop: 4,
  },
  
  // Botones
  button: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 16,
    color: CONFIG.COLORS.secondaryText,
  },
  
  // Modales
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    margin: 20,
    minWidth: 300,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
    marginTop: 10,
    color: CONFIG.COLORS.secondaryText,
  },
  
  // Placeholders
  placeholderContainer: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 20,
    backgroundColor: '#F8F8F8',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 16,
    color: '#999',
    fontStyle: 'italic',
  },
  
  // Contenedores flexibles
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  spaceBetween: {
    justifyContent: 'space-between',
  },
  gap: {
    gap: 12,
  },
  
  // Contador
  counter: {
    fontSize: 14,
    color: CONFIG.COLORS.gray,
  },
  
  // Elementos de lista
  listItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  listItemText: {
    fontSize: 16,
    color: CONFIG.COLORS.secondaryText,
  },
}); 