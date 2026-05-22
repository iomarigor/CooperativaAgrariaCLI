import React from 'react';
import { PolyMapEditor } from '../components/form/components/poly/PolyMapEditor';

interface PolyMapScreenProps {
  navigation: any;
  route: {
    params: {
      initialValue?: string;
      onPolygonSaved: (value: string) => void;
    };
  };
}

const PolyMapScreen: React.FC<PolyMapScreenProps> = ({ navigation, route }) => {
  const { initialValue, onPolygonSaved } = route.params;

  return (
    <PolyMapEditor
      initialValue={initialValue}
      onComplete={(serialized) => {
        onPolygonSaved(serialized);
        navigation.goBack();
      }}
      onDismiss={() => navigation.goBack()}
    />
  );
};

export default PolyMapScreen;
