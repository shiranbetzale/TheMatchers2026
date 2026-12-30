import AsyncStorage from '@react-native-async-storage/async-storage';

// Stored per device and per role. Once accepted, the consent is not asked again.
const keyFor = (isMatchmaker: boolean) =>
  isMatchmaker ? 'notifConsent.matchmaker.v1' : 'notifConsent.candidate.v1';

export const hasNotificationConsent = async (isMatchmaker: boolean) =>
  (await AsyncStorage.getItem(keyFor(isMatchmaker))) === 'true';

export const saveNotificationConsent = (isMatchmaker: boolean) =>
  AsyncStorage.setItem(keyFor(isMatchmaker), 'true');
