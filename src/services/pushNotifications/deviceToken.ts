import {Platform} from 'react-native';
import api from '../api';

export const saveDeviceToken = async (token: string) => {
  try {
    await api.post('/api/notifications/device-token', {
      token,
      platform: Platform.OS,
    }, {
      skipLoader: true,
    });
  } catch (error: any) {
    if (__DEV__) {
      const status = error?.response?.status;
      const data = error?.response?.data;
      const message = error?.message;
      console.warn('Failed saving device token to backend', {status, data, message});
    }
    throw error;
  }
};
