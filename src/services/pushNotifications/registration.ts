import {getToken, registerDeviceForRemoteMessages} from '@react-native-firebase/messaging';
import {getMessagingInstance, PushRegistrationResult} from './shared';
import {requestFirebasePermission} from './permissions';
import {saveDeviceToken} from './deviceToken';

export const registerForPushNotifications =
  async (): Promise<PushRegistrationResult> => {
  try {
    if (__DEV__) {
      console.log('Push registration started');
    }
    const messaging = await getMessagingInstance();
    const hasPermission = await requestFirebasePermission(messaging);

    if (!hasPermission) {
      if (__DEV__) {
        console.warn('Push permission not granted');
      }
      return {ok: false, reason: 'permission_denied'};
    }

    await registerDeviceForRemoteMessages(messaging);
    if (__DEV__) {
      console.log('Registered device for remote messages');
    }

    const token = await getToken(messaging);
    if (__DEV__) {
      console.log('FCM token received:', Boolean(token));
    }
    if (!token) {
      if (__DEV__) {
        console.warn('FCM token is empty');
      }
      return {ok: false, reason: 'token_missing'};
    }
    await saveDeviceToken(token);
    if (__DEV__) {
      console.log('FCM token saved on backend');
    }

    return {ok: true, token};
  } catch (error: any) {
    const details = [error?.code, error?.message].filter(Boolean).join(' | ');
    if (__DEV__) {
      console.warn('Failed to register for push notifications', {
        message: error?.message,
        code: error?.code,
        nativeErrorCode: error?.nativeErrorCode,
      });
    }
    return {ok: false, reason: 'unknown_error', details};
  }
};
