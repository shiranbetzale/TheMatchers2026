import {createNavigationContainerRef} from '@react-navigation/native';

import {RootStackParamList} from './src/components/MainStackNavigation/MainStackNavigation.type';

export type Route =
  | 'Login'
  | 'MainScreen'
  | 'OnBoarding'
  | 'Wizard'
  | 'ChildrenScreen';

export type PendingNotificationRoute = {
  name: keyof RootStackParamList;
  params?: unknown;
};

export const navigationRef = createNavigationContainerRef<RootStackParamList>();
