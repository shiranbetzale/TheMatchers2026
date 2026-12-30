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
//   usable. If that fails (offline, server error), the session's revocation
//   removes its registrations on the server (see revocationQueue.ts). No
//   session token is kept on the device for this.
// - A token that could not be unregistered stops receiving pushes on the
//   server after 30 days without a sign-in on the device (see backend
//   services/pushNotifications/tokens.js).

const INSTALL_ID_KEY = 'pushInstallId';
const LAST_REGISTERED_KEY = 'pushLastRegistered';
const UNREGISTER_TIMEOUT_MS = 5000;
const PENDING_SERVICE = () => `thematchers.${APP_ENV}.pushUnregister`;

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

// Removes this installation's registration for the session that owns it.
const sendUnregister = (registration: Registration, sessionToken: string) =>
  api.delete('/api/notifications/device-token', {
    data: {token: registration.token, installId: registration.installId},
    headers: {Authorization: `Bearer ${sessionToken}`},
    skipAuthToken: true,
    skipLoader: true,
    timeout: UNREGISTER_TIMEOUT_MS,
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
    } catch {
      await AsyncStorage.removeItem(LAST_REGISTERED_KEY);
      return false;
    }
  } catch {
    return false;
  }
};

// Earlier versions kept an unregistration, with its session token, for a retry
// at the next start. Such an entry is removed here: it gets one attempt, and
// is deleted whatever the outcome, so no session token stays on the device.
export const flushPendingUnregistration = async (): Promise<void> => {
  try {
    const stored = await Keychain.getGenericPassword({service: PENDING_SERVICE()});
    const pending = stored ? readJson<PendingUnregistration>(stored.password) : null;

    if (!pending) {
      return;
    }

    if (pending.sessionToken && pending.token) {
      try {
        await sendUnregister(pending, pending.sessionToken);
      } catch {
        // Best effort. An entry from an older version may have no revocation
        // credential, so nothing else removes it; the server's 30-day rule does.
      }
    }

    await clearPending();
  } catch {
    // The entry is retried at the next start.
  }
};
