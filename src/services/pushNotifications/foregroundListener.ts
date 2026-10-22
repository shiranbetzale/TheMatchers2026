import {onMessage, onTokenRefresh} from '@react-native-firebase/messaging';
import {getMessagingInstance, ForegroundMessageHandler} from './shared';
import {saveDeviceToken} from './deviceToken';

export const handleForegroundPushNotifications = (
  handler?: ForegroundMessageHandler,
) => {
  let unsubscribeMessage: (() => void) | undefined;
  let unsubscribeTokenRefresh: (() => void) | undefined;
  let isActive = true;

  getMessagingInstance()
    .then(messaging => {
      if (!isActive) {
        return;
      }

      unsubscribeMessage = onMessage(messaging, message => {
        handler?.(message);
      });

      unsubscribeTokenRefresh = onTokenRefresh(messaging, token => {
        saveDeviceToken(token).catch(error => {
          if (__DEV__) {
            console.warn('Failed to update push notification token', error);
          }
        });
      });
    })
    .catch(error => {
      if (__DEV__) {
        console.warn('Failed to listen for push notifications', error);
      }
    });

  return () => {
    isActive = false;
    unsubscribeMessage?.();
    unsubscribeTokenRefresh?.();
  };
};
