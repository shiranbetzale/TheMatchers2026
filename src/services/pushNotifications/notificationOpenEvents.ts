import {getInitialNotification, onNotificationOpenedApp} from '@react-native-firebase/messaging';
import notifee, {EventType} from '@notifee/react-native';
import {getMessagingInstance, NotificationOpenHandler} from './shared';

const normalizeNotificationData = (data?: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(data || {}).map(([key, value]) => [key, String(value)]),
  );

export const handleNotificationOpenEvents = (
  handler: NotificationOpenHandler,
) => {
  let unsubscribeOpenedApp: (() => void) | undefined;
  let isActive = true;

  const handleData = (data?: Record<string, unknown>) => {
    const normalizedData = normalizeNotificationData(data);

    if (Object.keys(normalizedData).length) {
      handler(normalizedData);
    }
  };

  const unsubscribeNotifee = notifee.onForegroundEvent(event => {
    if (event.type === EventType.PRESS) {
      handleData(event.detail.notification?.data);
    }
  });

  notifee
    .getInitialNotification()
    .then(initialNotification => {
      if (isActive) {
        handleData(initialNotification?.notification?.data);
      }
    })
    .catch(error => {
      if (__DEV__) {
        console.warn('Failed reading initial Notifee notification', error);
      }
    });

  getMessagingInstance()
    .then(messaging => {
      if (!isActive) {
        return;
      }

      unsubscribeOpenedApp = onNotificationOpenedApp(messaging, message => {
        handleData(message.data);
      });

      getInitialNotification(messaging)
        .then(message => {
          if (isActive) {
            handleData(message?.data);
          }
        })
        .catch(error => {
          if (__DEV__) {
            console.warn('Failed reading initial Firebase notification', error);
          }
        });
    })
    .catch(error => {
      if (__DEV__) {
        console.warn('Failed to listen for notification open events', error);
      }
    });

  return () => {
    isActive = false;
    unsubscribeNotifee();
    unsubscribeOpenedApp?.();
  };
};
