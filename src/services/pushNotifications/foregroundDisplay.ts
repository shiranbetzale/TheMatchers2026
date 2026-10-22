import {FirebaseMessagingTypes} from '@react-native-firebase/messaging';
import notifee, {AndroidImportance} from '@notifee/react-native';
import {Platform} from 'react-native';
import {FOREGROUND_CHANNEL_ID} from './shared';

const getNotificationText = (message: FirebaseMessagingTypes.RemoteMessage) => {
  const title =
    message.notification?.title ||
    String(message.data?.title || '') ||
    'TheMatchers';
  const body =
    message.notification?.body || String(message.data?.body || '');

  return {title, body};
};

export const displayForegroundNotification = async (
  message: FirebaseMessagingTypes.RemoteMessage,
) => {
  const {title, body} = getNotificationText(message);

  if (!title && !body) {
    return;
  }

  const channelId =
    Platform.OS === 'android'
      ? await notifee.createChannel({
          id: FOREGROUND_CHANNEL_ID,
          name: 'TheMatchers',
          importance: AndroidImportance.HIGH,
          sound: 'default',
        })
      : undefined;

  await notifee.displayNotification({
    title,
    body,
    data: Object.fromEntries(
      Object.entries(message.data || {}).map(([key, value]) => [
        key,
        String(value),
      ]),
    ),
    android: channelId
      ? {
          channelId,
          pressAction: {
            id: 'default',
          },
          sound: 'default',
        }
      : undefined,
    ios: {
      sound: 'default',
    },
  });
};
