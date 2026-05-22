import { FileService } from './FileService';
import { DatabaseService } from './DatabaseService';

interface FormResponseDetail {
  FormID: string;
  FormFieldID: string;
  Value: string;
}

interface FormResponseExport {
  formRes: {
    FormID: string;
    IDProyecto: string;
    Descripcion: string;
  };
  details: FormResponseDetail[];
}

export class ExportService {
  private static processGpsField(value: string, fieldId: string): string {
    if (!value) return '';
    try {
      console.log(`[ExportService] Procesando GPS para campo ${fieldId}. Valor original:`, value);
      const coordinates = JSON.parse(value);
      
      const formattedValue = `${coordinates.latitude}|${coordinates.longitude}|${coordinates.altitude}`;
      console.log(`[ExportService] GPS formateado para campo ${fieldId}:`, formattedValue);
      return formattedValue;
    } catch (error) {
      console.error(`[ExportService] Error procesando GPS para campo ${fieldId}:`, error);
      return value; // Retornar el valor original si hay error
    }
  }

  private static async processImageField(value: string, fieldId: string): Promise<string> {
    if (!value) return '';
    try {
      console.log(`[ExportService] Procesando imagen para campo ${fieldId}:`, value);
      const base64Data = await FileService.readImageAsBase64(value);
      console.log(`[ExportService] Imagen convertida a base64 (primeros 50 caracteres):`, base64Data?.substring(0, 50));
      return base64Data || '';
    } catch (error) {
      console.error(`[ExportService] Error procesando imagen para campo ${fieldId}:`, error);
      return '';
    }
  }

  private static async processTableField(value: string, fieldId: string): Promise<string> {
    if (!value) return '[]';
    try {
      console.log(`[ExportService] Procesando tabla para campo ${fieldId}. Valor original:`, value);
      const tableData = JSON.parse(value);
      
      // Verificar que tenemos la estructura esperada
      if (!tableData.records || !tableData.columns) {
        console.log(`[ExportService] Estructura inválida para campo ${fieldId}`);
        return '[]';
      }

      console.log(`[ExportService] Registros encontrados para campo ${fieldId}:`, tableData.records.length);

      // Transformar los registros al nuevo formato
      const records = await Promise.all(tableData.records.map(async (record: any, index: number) => {
        // Ignorar el id del registro
        const { id, ...fields } = record;
        const recordNumber = index + 1;

        // Procesar los campos y convertir imágenes si es necesario
        const processedFields = await Promise.all(
          Object.entries(fields).map(async ([fieldRef, value]) => {
            let processedValue = value;
            if (typeof value === 'string' && (value.includes('.jpg') || value.includes('.png') || value.includes('.jpeg'))) {
              processedValue = await this.processImageField(value, fieldId);
            }
            return [fieldRef, processedValue];
          })
        );

        // Crear un array de objetos FieldRef/Value para cada campo
        return processedFields.map(([fieldRef, value]) => ({
          FieldRef: fieldRef,
          Value: value,
          Nro: recordNumber
        }));
      }));

      const transformedRecords = records.flat();
      const finalJson = JSON.stringify(transformedRecords);
      console.log(`[ExportService] JSON final para campo ${fieldId}:`, finalJson);
      return finalJson;
    } catch (error) {
      console.error(`[ExportService] Error procesando tabla para campo ${fieldId}:`, error);
      return '[]';
    }
  }

  static async exportFormResponse(formResponseId: number): Promise<FormResponseExport | null> {
    try {const db = DatabaseService.getInstance();
      
      // Obtener el formulario y sus detalles
      const response = await db.getFormResponseComplete(formResponseId);
      if (!response.success || !response.data) {
        return null;
      }
      const formResponse = response.data;
      if (!formResponse) {return null;
      }
      
      // Procesar cada detalle
      const processedDetails = await Promise.all(
        formResponse.details.map(async (detail: FormResponseDetail) => {
          let processedValue = detail.Value;

          // Verificar el tipo de campo
          let fieldType = await db.getFormFieldType(detail.FormFieldID);
          if (!fieldType) {
            fieldType = { dataType: 'Unknown' };
          }
          try {
            // Verificar si el valor parece ser JSON
            if (detail.Value && typeof detail.Value === 'string' && 
                detail.Value.trim().startsWith('{') && detail.Value.trim().endsWith('}')) {
              const parsedValue = JSON.parse(detail.Value);
              
              // Detectar tipo de campo basado en la estructura
              if (parsedValue?.columns && parsedValue?.records) {
                fieldType = { dataType: 'Table' };
                processedValue = detail.Value; // Mantener el valor original para procesarlo en el switch
              } else if (parsedValue?.latitude && parsedValue?.longitude && parsedValue?.altitude) {
                fieldType = { dataType: 'Gps' };
                processedValue = detail.Value; // Mantener el valor original para procesarlo en el switch
              }
            }else if(detail.Value.includes('.jpg') || detail.Value.includes('.png') || detail.Value.includes('.jpeg')){
              fieldType = { dataType: 'Photo' };
              processedValue = detail.Value;
            }
          } catch (error) {
            
          }
          switch (fieldType?.dataType) {
            case 'Photo':
            case 'Sign':
              processedValue = await this.processImageField(detail.Value, detail.FormFieldID);
              break;
            case 'Table':
              processedValue = await this.processTableField(detail.Value, detail.FormFieldID);
              processedValue= JSON.parse(processedValue);
              break;
            case 'Gps':
              processedValue = this.processGpsField(detail.Value, detail.FormFieldID);
              break;
            default:
              console.log(`[ExportService] Campo ${detail.FormFieldID} sin procesamiento especial`);
          }

          /* return {
            ...detail,
            Value: processedValue
          }; */
          return{
            FormID: detail.FormID,
            FormFieldID: detail.FormFieldID,
            Value: processedValue
          }
        })
      );

      const exportedData = {
        formRes: formResponse.formRes,
        details: processedDetails
      };

      console.log('[ExportService] Datos finales de exportación:', JSON.stringify(exportedData, null, 2));
      return exportedData;
    } catch (error) {
      console.error('[ExportService] Error exportando formulario:', error);
      return null;
    }
  }
}