import {getApp} from '@react-native-firebase/app';
import {getMessaging, setBackgroundMessageHandler} from '@react-native-firebase/messaging';
import {displayForegroundNotification} from './foregroundDisplay';

export const setupBackgroundPushNotifications = () => {
  const messaging = getMessaging(getApp());

  setBackgroundMessageHandler(messaging, async message => {
    if (__DEV__) {
      console.log('Background push received:', message);
    }

    try {
      // Messages are sent data-only (no `notification` block, see
      // backend send.js) so nothing is displayed automatically here either
      // — build and show the notification ourselves via notifee.
      await displayForegroundNotification(message);
    } catch (error) {
      if (__DEV__) {
        console.warn('Failed to display background notification', error);
      }
    }
  });
};
