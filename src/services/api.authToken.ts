import AsyncStorage from '@react-native-async-storage/async-storage';

export const API_TOKEN_KEY = 'authToken';

let cachedAuthToken: string | null | undefined;
let authTokenLoadPromise: Promise<string | null> | null = null;

export const loadAuthToken = async () => {
  if (cachedAuthToken !== undefined) {
    return cachedAuthToken;
  }

  if (!authTokenLoadPromise) {
    authTokenLoadPromise = AsyncStorage.getItem(API_TOKEN_KEY).then(token => {
      cachedAuthToken = token;
      authTokenLoadPromise = null;
      return token;
    });
  }

  return authTokenLoadPromise;
};

export const setApiAuthToken = async (token: string) => {
  cachedAuthToken = token;
  authTokenLoadPromise = null;
  await AsyncStorage.setItem(API_TOKEN_KEY, token);
};

export const clearApiAuthToken = async () => {
  cachedAuthToken = null;
  authTokenLoadPromise = null;
  await AsyncStorage.removeItem(API_TOKEN_KEY);
};
