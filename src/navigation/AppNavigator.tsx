import React, { useState } from 'react';
import { View } from 'react-native';

import { RootStackParamList, SimpleNavigation } from '../types';

// Screens
import LoginScreen from '../screens/LoginScreen';
import MainScreen from '../screens/MainScreen';
import ModuleDetailScreen from '../screens/ModuleDetailScreen';
import FormScreen from '../screens/FormScreen';
import FormResponsesScreen from '../screens/FormResponsesScreen';
import EditFormResponseScreen from '../screens/EditFormResponseScreen';
import SplashScreen from '../screens/SplashScreen';
import TableManagementScreen from '../screens/TableManagementScreen';
import GpsMapScreen from '../screens/GpsMapScreen';
import PolyMapScreen from '../screens/PolyMapScreen';

// Tipo para las rutas
type RouteKey = keyof RootStackParamList;

const AppNavigator: React.FC = () => {
  const [currentRoute, setCurrentRoute] = useState<RouteKey>('Splash');
  const [params, setParams] = useState<any>(null);
  const [history, setHistory] = useState<Array<{ route: RouteKey; params?: any }>>([]);

  const navigate = (route: RouteKey, routeParams?: any) => {
    setHistory(prev => [...prev, { route: currentRoute, params }]);
    setCurrentRoute(route);
    setParams(routeParams);
  };

  const replace = (route: RouteKey, routeParams?: any) => {
    setCurrentRoute(route);
    setParams(routeParams);
  };

  const goBack = () => {
    if (history.length > 0) {
      const previous = history[history.length - 1];
      setHistory(prev => prev.slice(0, -1));
      setCurrentRoute(previous.route);
      setParams(previous.params);
    }
  };

  const navigationContext: SimpleNavigation = {
    currentRoute,
    params,
    navigate,
    replace,
    goBack,
  };

  const renderScreen = () => {
    const screenProps = { navigation: navigationContext, route: { params } };
    
    switch (currentRoute) {
      case 'Splash':
        return <SplashScreen {...screenProps} />;
      case 'Login':
        return <LoginScreen {...screenProps} />;
      case 'Main':
        return <MainScreen {...screenProps} />;
      case 'ModuleDetail':
        return <ModuleDetailScreen {...screenProps} />;
      case 'FormScreen':
        return <FormScreen {...screenProps} />;
      case 'FormResponsesScreen':
        return <FormResponsesScreen {...screenProps} />;
      case 'EditFormResponseScreen':
        return <EditFormResponseScreen {...screenProps} />;
      case 'TableManagement':
        return <TableManagementScreen {...screenProps} />;
      case 'GpsMap':
        return <GpsMapScreen {...screenProps} />;
      case 'PolyMap':
        return <PolyMapScreen {...screenProps} />;
      default:
        return <SplashScreen {...screenProps} />;
    }
  };

  return (
    <View style={{ flex: 1 }}>
      {renderScreen()}
    </View>
  );
};

export default AppNavigator; 