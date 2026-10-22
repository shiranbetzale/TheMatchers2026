import {getApp} from '@react-native-firebase/app';
import {FirebaseMessagingTypes, getMessaging} from '@react-native-firebase/messaging';

export type ForegroundMessageHandler = (
  message: FirebaseMessagingTypes.RemoteMessage,
) => void;
export type NotificationOpenHandler = (data: Record<string, string>) => void;
export type PushRegistrationResult =
  | {ok: true; token: string}
  | {
      ok: false;
      reason: 'permission_denied' | 'token_missing' | 'unknown_error';
      details?: string;
    };

export const getMessagingInstance = async () => getMessaging(getApp());
export const FOREGROUND_CHANNEL_ID = 'thematchers_foreground';
