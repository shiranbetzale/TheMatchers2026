import qs from 'qs';
import {Linking} from 'react-native';

export const sendEmail = async (to = '', subject = '', body = '') => {
  let url = `mailto:${to}`;

  const query = qs.stringify({
    subject,
    body,
  });

  if (query.length) {
    url += `?${query}`;
  }

  try {
    const canOpen = await Linking.canOpenURL(url);
    if (!canOpen) {
      return false;
    }

    await Linking.openURL(url);
    return true;
  } catch (error) {
    console.warn('Unable to open email client:', error);
    return false;
  }
};
