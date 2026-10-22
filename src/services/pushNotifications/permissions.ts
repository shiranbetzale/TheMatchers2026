import {
  AuthorizationStatus,
  FirebaseMessagingTypes,
  hasPermission,
  requestPermission,
} from '@react-native-firebase/messaging';
import {PermissionsAndroid, Platform} from 'react-native';

const requestAndroidNotificationPermission = async () => {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 33) {
    return true;
  }

  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
  );

  return result === PermissionsAndroid.RESULTS.GRANTED;
};

export const requestFirebasePermission = async (
  messaging: FirebaseMessagingTypes.Module,
) => {
  if (Platform.OS === 'ios') {
    const currentStatus = await hasPermission(messaging);
    if (__DEV__) {
      console.log('Current iOS notification permission status:', currentStatus);
    }

    if (currentStatus === AuthorizationStatus.DENIED) {
      if (__DEV__) {
        console.warn(
          'iOS notification permission was denied. Enable it from Settings > Notifications.',
        );
      }
      return false;
    }

    const authStatus = await requestPermission(messaging);
    if (__DEV__) {
      console.log('Requested iOS notification permission status:', authStatus);
    }

    return (
      authStatus === AuthorizationStatus.AUTHORIZED ||
      authStatus === AuthorizationStatus.PROVISIONAL
    );
  }

  return requestAndroidNotificationPermission();
};
