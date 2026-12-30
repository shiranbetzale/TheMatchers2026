import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Keychain from 'react-native-keychain';
import api from '../api';
import {
  flushPendingUnregistration,
  rememberRegistration,
  unregisterOnSignOut,
} from './pushRegistration';

jest.mock('../api', () => ({__esModule: true, default: {delete: jest.fn(), post: jest.fn()}}));
jest.mock('react-native-keychain', () => ({
  ACCESSIBLE: {WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'when-unlocked-this-device-only'},
  setGenericPassword: jest.fn(async () => true),
  getGenericPassword: jest.fn(async () => false),
  resetGenericPassword: jest.fn(async () => true),
}));
jest.mock('react-native-get-random-values', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async (key: string) => store.get(key) ?? null),
      setItem: jest.fn(async (key: string, value: string) => {
        store.set(key, value);
      }),
      removeItem: jest.fn(async (key: string) => {
        store.delete(key);
      }),
      clear: async () => store.clear(),
    },
  };
});

const mockedDelete = api.delete as jest.Mock;
const offline = Object.assign(new Error('Network Error'), {response: undefined});
const rejected = Object.assign(new Error('Unauthorized'), {response: {status: 401}});
const registration = {token: 'fcm-token-1', installId: 'install-a'};

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  (Keychain.getGenericPassword as jest.Mock).mockResolvedValue(false);
});

test('sign-out unregisters this install with the session token still in hand', async () => {
  await rememberRegistration(registration);
  mockedDelete.mockResolvedValueOnce({});

  await expect(unregisterOnSignOut('session-1')).resolves.toBe(true);

  expect(mockedDelete).toHaveBeenCalledWith(
    '/api/notifications/device-token',
    expect.objectContaining({
      data: {token: 'fcm-token-1', installId: 'install-a'},
      headers: {Authorization: 'Bearer session-1'},
    }),
  );
  expect(Keychain.setGenericPassword).not.toHaveBeenCalled();
});

test('an offline sign-out keeps the unregistration for the next start', async () => {
  await rememberRegistration(registration);
  mockedDelete.mockRejectedValueOnce(offline);

  await expect(unregisterOnSignOut('session-1')).resolves.toBe(false);

  expect(Keychain.setGenericPassword).toHaveBeenCalledWith(
    'pending',
    JSON.stringify({...registration, sessionToken: 'session-1'}),
    expect.objectContaining({service: expect.stringContaining('pushUnregister')}),
  );
});

test('a rejected session does not leave a retry behind', async () => {
  await rememberRegistration(registration);
  mockedDelete.mockRejectedValueOnce(rejected);

  await expect(unregisterOnSignOut('expired')).resolves.toBe(false);

  expect(Keychain.setGenericPassword).not.toHaveBeenCalled();
});

test('sign-out without a session token cannot unregister and clears the local record', async () => {
  await rememberRegistration(registration);

  await expect(unregisterOnSignOut(null)).resolves.toBe(false);

  expect(mockedDelete).not.toHaveBeenCalled();
  expect(await AsyncStorage.getItem('pushLastRegistered')).toBeNull();
});

test('startup retries a kept unregistration and clears it once the server accepts', async () => {
  (Keychain.getGenericPassword as jest.Mock).mockResolvedValueOnce({
    password: JSON.stringify({...registration, sessionToken: 'session-1'}),
  });
  mockedDelete.mockResolvedValueOnce({});

  await flushPendingUnregistration();

  expect(mockedDelete).toHaveBeenCalledTimes(1);
  expect(Keychain.resetGenericPassword).toHaveBeenCalled();
});

test('startup keeps the kept unregistration while the network is still down', async () => {
  (Keychain.getGenericPassword as jest.Mock).mockResolvedValueOnce({
    password: JSON.stringify({...registration, sessionToken: 'session-1'}),
  });
  mockedDelete.mockRejectedValueOnce(offline);

  await flushPendingUnregistration();

  expect(Keychain.resetGenericPassword).not.toHaveBeenCalled();
});
