import {FirebaseMessagingTypes} from '@react-native-firebase/messaging';
import notifee, {AndroidImportance} from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {getDeviceLanguage} from '../../utils/i18n';
import {Platform} from 'react-native';
import {FOREGROUND_CHANNEL_ID} from './shared';

const getNotificationText = async (
  message: FirebaseMessagingTypes.RemoteMessage,
) => {
  const data = message.data;
  if (data?.titleEn && data.bodyEn) {
    const saved = await AsyncStorage.getItem('appLanguage').catch(() => null);
    const language =
      saved === 'en' || saved === 'he' ? saved : getDeviceLanguage();
    if (language === 'en') {
      return {title: String(data.titleEn), body: String(data.bodyEn)};
    }
  }

  const title =
    message.notification?.title ||
    String(message.data?.title || '') ||
    'TheMatchers';
  const body = message.notification?.body || String(message.data?.body || '');

  return {title, body};
};

export const displayForegroundNotification = async (
  message: FirebaseMessagingTypes.RemoteMessage,
) => {
  const {title, body} = await getNotificationText(message);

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
      Object.entries(message.data || {})
        .filter(
          ([key]) => !['title', 'body', 'titleEn', 'bodyEn'].includes(key),
        )
        .map(([key, value]) => [key, String(value)]),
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
