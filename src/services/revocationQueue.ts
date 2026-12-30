import * as Keychain from 'react-native-keychain';

import {APP_ENV} from '../config/environment';
import api from './api';
import {onRequestSucceeded} from './connectivity';

// Sign-outs that could not reach the server yet. Each entry is a
// revocation-only credential (see backend/services/revocationCredentials.js).
// It can end one session and nothing else, and it is removed after the server
// has answered for it, or once it expires. The session JWT itself is never
// written here.
//
// Every change goes through one lock, so two sign-outs never overwrite each
// other. The network call is made outside the lock, so a sign-out is not held
// up by a slow retry.

const SERVICE = () => `thematchers.${APP_ENV}.pendingRevocations`;
const ACCOUNT = 'queue';
const REQUEST_TIMEOUT_MS = 5000;

type Pending = {credential: string; expiresAt: number};
type Outcome = 'done' | 'retry';

let lock: Promise<void> = Promise.resolve();
const exclusive = <T>(task: () => Promise<T>): Promise<T> => {
  const run = lock.then(task);
  lock = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
};

// True while the queue may hold entries. Starts true: a previous run may have
// left some behind.
let mayHavePending = true;
let flushing: Promise<void> | null = null;

const isPending = (value: unknown): value is Pending => {
  const item = value as Partial<Pending> | null;
  return Boolean(
    item &&
      typeof item.credential === 'string' &&
      item.credential.length > 0 &&
      Number.isFinite(item.expiresAt),
  );
};

// Throws when the secure store cannot be read. A corrupt entry is treated as
// empty, and the next write replaces it.
const readQueue = async (): Promise<Pending[]> => {
  const entry = await Keychain.getGenericPassword({service: SERVICE()});

  if (!entry) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(entry.password);
    return Array.isArray(parsed) ? parsed.filter(isPending) : [];
  } catch {
    return [];
  }
};

const writeQueue = async (items: Pending[]) => {
  if (items.length === 0) {
    await Keychain.resetGenericPassword({service: SERVICE()});
    return;
  }

  const stored = await Keychain.setGenericPassword(ACCOUNT, JSON.stringify(items), {
    service: SERVICE(),
    accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });

  if (!stored) {
    throw new Error('pending_revocation_not_stored');
  }
};

// Keeps a sign-out's credential until it is used. Returns false when it could
// not be stored, so the caller can try once right away instead.
export const enqueueRevocation = (credential: string, expiresAt: number): Promise<boolean> =>
  exclusive(async () => {
    const now = Date.now();

    if (!credential || !(expiresAt > now)) {
      // Nothing to keep: an expired credential cannot be used.
      return true;
    }

    try {
      const items = (await readQueue()).filter(
        item => item.expiresAt > now && item.credential !== credential,
      );
      await writeQueue([...items, {credential, expiresAt}]);
      mayHavePending = true;
      return true;
    } catch {
      return false;
    }
  });

// Sends one credential. 'done' means nothing is left to end (ended now, already
// used, expired, or refused as malformed). 'retry' means the server could not
// be reached or could not finish; the credential must be kept.
export const redeemRevocation = async (credential: string): Promise<Outcome> => {
  try {
    await api.post(
      '/api/auth/revoke-session',
      {revocationCredential: credential},
      {
        skipAuthToken: true,
        skipLoader: true,
        silentNetworkError: true,
        timeout: REQUEST_TIMEOUT_MS,
      },
    );
    return 'done';
  } catch (error) {
    const status = (error as {response?: {status?: number}})?.response?.status;
    return status === 400 || status === 401 ? 'done' : 'retry';
  }
};

const runFlush = async () => {
  const snapshot = await exclusive(async () => {
    try {
      return await readQueue();
    } catch {
      return null;
    }
  });

  if (snapshot === null) {
    mayHavePending = true;
    return;
  }

  if (snapshot.length === 0) {
    mayHavePending = false;
    return;
  }

  const finished = new Set<string>();

  for (const item of snapshot) {
    if (!(item.expiresAt > Date.now())) {
      finished.add(item.credential);
      continue;
    }

    if ((await redeemRevocation(item.credential)) === 'done') {
      finished.add(item.credential);
    }
  }

  await exclusive(async () => {
    try {
      const rest = (await readQueue()).filter(item => !finished.has(item.credential));
      await writeQueue(rest);
      mayHavePending = rest.length > 0;
    } catch {
      mayHavePending = true;
    }
  });
};

// Retries every kept sign-out. Runs at app start, when the app comes to the
// foreground, and after any successful server response. Concurrent calls share
// one run. Never throws.
export const flushPendingRevocations = (): Promise<void> => {
  if (!flushing) {
    flushing = runFlush()
      .catch(() => undefined)
      .finally(() => {
        flushing = null;
      });
  }

  return flushing;
};

onRequestSucceeded(() => {
  if (mayHavePending) {
    void flushPendingRevocations();
  }
});
