import React, { useState } from 'react';
import { StyleSheet, ScrollView } from 'react-native';
import OptionInput from './OptionInput';

// Ejemplo de uso del componente OptionInput
const OptionInputExample: React.FC = () => {
  const [selectedValue1, setSelectedValue1] = useState<string | null>(null);
  const [selectedValue2, setSelectedValue2] = useState<string | null>(null);

  // Ejemplo del campo que proporcionaste
  const exampleField1 = {
    formFieldID: "EsMinagri",
    description: "¿Está registrado en MINAGRI?",
    dataType: "Option",
    dataDef: "Si|No|No Sabe",
    requiered: true,
    when: "",
    valid: "",
    default: "",
    orden: 24
  };

  // Ejemplo adicional con más opciones
  const exampleField2 = {
    formFieldID: "TipoInstitucion",
    description: "Tipo de Institución",
    dataType: "Option",
    dataDef: "Pública|Privada|Mixta|ONG|Cooperativa",
    requiered: false,
    when: "",
    valid: "",
    default: "",
    orden: 25
  };

  const handleChange1 = (value: string) => {
    console.log('Valor seleccionado 1:', value);
    setSelectedValue1(value);
  };

  const handleChange2 = (value: string) => {
    console.log('Valor seleccionado 2:', value);
    setSelectedValue2(value);
  };

  return (
    <ScrollView style={styles.container}>
      <OptionInput
        field={exampleField1}
        value={selectedValue1}
        onChange={handleChange1}
      />
      
      <OptionInput
        field={exampleField2}
        value={selectedValue2}
        onChange={handleChange2}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#F5F5F5',
  },
});

export default OptionInputExample;
