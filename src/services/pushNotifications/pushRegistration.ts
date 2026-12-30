import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Keychain from 'react-native-keychain';
import 'react-native-get-random-values';

import {APP_ENV} from '../../config/environment';
import api from '../api';

// Keeps this device's push registration in step with the signed-in account.
//
// - A random installId identifies this app installation. The server moves a
//   push token to another account only when the installation matches.
// - On sign-out the token is unregistered while the session token is still
//   usable. If that fails (offline, server error), the unregistration is kept
//   in the secure store and retried at the next app start.
// - A token that could not be unregistered stops receiving pushes on the
//   server after 30 days without a sign-in on the device (see backend
//   services/pushNotifications/tokens.js).

const INSTALL_ID_KEY = 'pushInstallId';
const LAST_REGISTERED_KEY = 'pushLastRegistered';
const UNREGISTER_TIMEOUT_MS = 5000;
const PENDING_SERVICE = () => `thematchers.${APP_ENV}.pushUnregister`;
const PENDING_ACCOUNT = 'pending';

type Registration = {token: string; installId: string};
type PendingUnregistration = Registration & {sessionToken: string};

const readJson = <T>(raw: string | null): T | null => {
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
};

export const getInstallId = async (): Promise<string> => {
  const existing = await AsyncStorage.getItem(INSTALL_ID_KEY);
  if (existing) {
    return existing;
  }

  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const installId = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  await AsyncStorage.setItem(INSTALL_ID_KEY, installId);
  return installId;
};

export const rememberRegistration = (registration: Registration) =>
  AsyncStorage.setItem(LAST_REGISTERED_KEY, JSON.stringify(registration));

const readRegistration = async (): Promise<Registration | null> =>
  readJson<Registration>(await AsyncStorage.getItem(LAST_REGISTERED_KEY));

// 401 means the session token is no longer accepted; the server then answers
// nothing else either. Such a registration cannot be removed by this device
// and is left to the server's 30-day rule.
const isRejected = (error: unknown) => {
  const status = (error as {response?: {status?: number}})?.response?.status;
  return status === 401 || status === 403;
};

const sendUnregister = (registration: Registration, sessionToken: string) =>
  api.delete('/api/notifications/device-token', {
    data: {token: registration.token, installId: registration.installId},
    headers: {Authorization: `Bearer ${sessionToken}`},
    skipAuthToken: true,
    skipLoader: true,
    timeout: UNREGISTER_TIMEOUT_MS,
  });

const storePending = (pending: PendingUnregistration) =>
  Keychain.setGenericPassword(PENDING_ACCOUNT, JSON.stringify(pending), {
    service: PENDING_SERVICE(),
    accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });

const clearPending = () => Keychain.resetGenericPassword({service: PENDING_SERVICE()});

// Called on sign-out, while the session token is still available. Returns true
// when the registration is gone (or there was none). Never throws.
export const unregisterOnSignOut = async (sessionToken: string | null): Promise<boolean> => {
  try {
    const registration = await readRegistration();

    if (!registration) {
      return true;
    }

    if (!sessionToken) {
      await AsyncStorage.removeItem(LAST_REGISTERED_KEY);
      return false;
    }

    try {
      await sendUnregister(registration, sessionToken);
      await AsyncStorage.removeItem(LAST_REGISTERED_KEY);
      return true;
    } catch (error) {
      await AsyncStorage.removeItem(LAST_REGISTERED_KEY);

      if (!isRejected(error)) {
        // Offline or a server error: retry at the next start while the session
        // token is still valid.
        await storePending({...registration, sessionToken});
      }
      return false;
    }
  } catch {
    return false;
  }
};

// Retries an unregistration that was kept from an earlier sign-out. Run at app
// start. A rejected or completed attempt clears it; a network failure keeps it.
export const flushPendingUnregistration = async (): Promise<void> => {
  try {
    const stored = await Keychain.getGenericPassword({service: PENDING_SERVICE()});
    const pending = stored ? readJson<PendingUnregistration>(stored.password) : null;

    if (!pending) {
      return;
    }

    try {
      await sendUnregister(pending, pending.sessionToken);
      await clearPending();
    } catch (error) {
      if (isRejected(error)) {
        await clearPending();
      }
    }
  } catch {
    // The entry stays; the next start retries.
  }
};
