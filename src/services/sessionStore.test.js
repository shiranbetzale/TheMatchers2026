import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Keychain from 'react-native-keychain';

import {saveSession, getSessionRole} from './session';
import {loadAuthToken} from './api.authToken';
import {resetSessionCache} from './sessionStore';
import {resetDraftKeyCache} from './draftCrypto';

// Regression coverage for a keychain write that succeeds but cannot be
// confirmed by reading it back. The next app start must never restore a
// session that was not confirmed.

const SESSION_SERVICE = 'thematchers.qa.session';
const UNCONFIRMED_KEY = 'secureSessionUnconfirmed';
const INSTALL_MARKER = 'secureStoreInstalled';
const NOW = 1_700_000_000_000;
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

const realGet = Keychain.getGenericPassword.getMockImplementation();
const realSet = Keychain.setGenericPassword.getMockImplementation();
const realReset = Keychain.resetGenericPassword.getMockImplementation();

const storedEntry = () => Keychain.__store.get(SESSION_SERVICE)?.password ?? null;
const storedToken = () => {
  const raw = storedEntry();
  return raw ? JSON.parse(raw).token ?? null : null;
};

const asyncStorageText = async () => {
  const keys = await AsyncStorage.getAllKeys();
  const values = await AsyncStorage.getMany(keys);
  return JSON.stringify({keys, values});
};

// Restarting the app: nothing is kept in memory.
const relaunch = () => resetSessionCache();

// Loads the store once, so the scripted reads below apply to the write only.
const primeFromStore = async () => {
  relaunch();
  await getSessionRole();
};

// Scripts the next keychain reads. 'read' uses the real store, 'fail' throws
// the way a locked or busy keychain does.
const scriptReads = (...outcomes) => {
  outcomes.forEach(outcome => {
    if (outcome === 'fail') {
      Keychain.getGenericPassword.mockImplementationOnce(async () => {
        throw new Error('keychain busy');
      });
    } else {
      Keychain.getGenericPassword.mockImplementationOnce(realGet);
    }
  });
};

beforeEach(async () => {
  jest.spyOn(Date, 'now').mockReturnValue(NOW);
  Keychain.__reset();
  resetSessionCache();
  resetDraftKeyCache();
  await AsyncStorage.clear();
});

afterEach(() => {
  // Drop any scripted outcome that a test did not use.
  [
    [Keychain.getGenericPassword, realGet],
    [Keychain.setGenericPassword, realSet],
    [Keychain.resetGenericPassword, realReset],
  ].forEach(([mock, implementation]) => {
    mock.mockReset();
    mock.mockImplementation(implementation);
  });
  jest.restoreAllMocks();
});

describe('a sign-in whose secure write cannot be confirmed', () => {
  test('the save fails, and the next start has no session', async () => {
    await primeFromStore();
    // Previous read, then the write goes through and both read-backs throw.
    scriptReads('read', 'fail', 'fail');

    await expect(
      saveSession({token: 'test-token', user: {role: 'user', id: 'candidate-1', phone: '0501234567'}}),
    ).rejects.toThrow('secure_storage_verify_failed');

    expect(storedEntry()).toBeNull();
    relaunch();
    expect(await getSessionRole()).toBeNull();
  });

  test('a read-back that returns different data is refused and removed', async () => {
    await primeFromStore();
    scriptReads('read');
    Keychain.getGenericPassword.mockImplementationOnce(async () => ({
      password: '{"token":"someone-else","expiresAt":1}',
    }));

    await expect(saveSession({token: 'test-token', user: {role: 'user', id: 'candidate-1'}})).rejects.toThrow(
      'secure_storage_verify_failed',
    );

    expect(storedEntry()).toBeNull();
    relaunch();
    expect(await getSessionRole()).toBeNull();
  });

  test('no unconfirmed marker or plaintext copy is left in AsyncStorage', async () => {
    await primeFromStore();
    scriptReads('read', 'fail', 'fail');

    await expect(saveSession({token: 'test-token', user: {role: 'user', id: 'candidate-1'}})).rejects.toThrow();

    const everything = await asyncStorageText();
    expect(everything).not.toContain(UNCONFIRMED_KEY);
    expect(everything).not.toContain('candidate-1');
  });

  test('a store that refuses the write leaves nothing behind', async () => {
    await primeFromStore();
    Keychain.__state.failNextSet = true;

    await expect(saveSession({token: 'test-token', user: {role: 'user', id: 'candidate-1'}})).rejects.toThrow();

    expect(storedEntry()).toBeNull();
    relaunch();
    expect(await getSessionRole()).toBeNull();
  });
});

describe('a failed save of a valid earlier session', () => {
  beforeEach(async () => {
    await saveSession({token: 'old-token', user: {role: 'user', id: 'candidate-1', phone: '0501234567'}});
    await primeFromStore();
  });

  test('the previous valid session is restored, and the failed token is not kept', async () => {
    // The new value is written, the read-back fails twice, and the restore
    // read (inside the rollback) then confirms the previous value.
    scriptReads('read', 'fail', 'fail', 'read');

    await expect(saveSession({token: 'new-token', user: {role: 'admin', id: 'new-user'}})).rejects.toThrow(
      'secure_storage_verify_failed',
    );

    expect(storedToken()).toBe('old-token');
    expect(await loadAuthToken()).toBe('old-token');
    relaunch();
    expect(await loadAuthToken()).toBe('old-token');
    expect(await getSessionRole()).toBe('user');
  });

  test('a refused write keeps the previous session', async () => {
    Keychain.__state.failNextSet = true;

    await expect(saveSession({token: 'new-token', user: {role: 'admin', id: 'new-user'}})).rejects.toThrow();

    expect(storedToken()).toBe('old-token');
    relaunch();
    expect(await loadAuthToken()).toBe('old-token');
  });

  test('when the previous session cannot be written back, it is removed rather than kept unverified', async () => {
    scriptReads('read', 'fail', 'fail');
    // First set (the new value) succeeds; the rollback set is refused.
    Keychain.setGenericPassword
      .mockImplementationOnce(realSet)
      .mockImplementationOnce(async () => false);

    await expect(saveSession({token: 'new-token', user: {role: 'admin', id: 'new-user'}})).rejects.toThrow();

    expect(storedEntry()).toBeNull();
    relaunch();
    expect(await loadAuthToken()).toBeNull();
  });

  test('when the previous session has expired, it is not restored', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(NOW + THIRTY_DAYS_MS + 1);
    scriptReads('read', 'fail', 'fail');

    await expect(saveSession({token: 'new-token', user: {role: 'admin', id: 'new-user'}})).rejects.toThrow();

    expect(storedEntry()).toBeNull();
  });

  test('an unreadable previous session stops the write: the store is not touched', async () => {
    const before = storedEntry();
    Keychain.getGenericPassword.mockImplementationOnce(async () => {
      throw new Error('locked');
    });

    await expect(
      saveSession({token: 'test-token', user: {role: 'user', id: 'candidate-1', phone: '0501234567'}}),
    ).rejects.toThrow('locked');

    expect(storedEntry()).toBe(before);
  });
});

describe('an interrupted write', () => {
  test('a session still marked unconfirmed at the next start is discarded', async () => {
    await saveSession({token: 'unconfirmed-token', user: {role: 'user', id: 'candidate-1'}});
    // The app stopped before the write was confirmed.
    await AsyncStorage.setItem(UNCONFIRMED_KEY, '1');
    relaunch();

    expect(await getSessionRole()).toBeNull();
    expect(storedEntry()).toBeNull();
    expect(await AsyncStorage.getItem(UNCONFIRMED_KEY)).toBeNull();
  });

  test('a removal that cannot run at the next start is retried, and the session is not returned', async () => {
    await saveSession({token: 'test-token', user: {role: 'user', id: 'candidate-1'}});
    await AsyncStorage.setItem(UNCONFIRMED_KEY, '1');
    relaunch();
    Keychain.resetGenericPassword.mockRejectedValueOnce(new Error('locked'));

    expect(await getSessionRole()).toBeNull();
    expect(storedEntry()).not.toBeNull();

    relaunch();
    expect(await getSessionRole()).toBeNull();
    expect(storedEntry()).toBeNull();
  });

  test('a removal that reports false while the entry is still there is treated as a failure', async () => {
    await saveSession({token: 'test-token', user: {role: 'user', id: 'candidate-1'}});
    await AsyncStorage.setItem(UNCONFIRMED_KEY, '1');
    relaunch();
    Keychain.resetGenericPassword.mockResolvedValueOnce(false);

    expect(await getSessionRole()).toBeNull();
    expect(storedEntry()).not.toBeNull();

    relaunch();
    expect(await getSessionRole()).toBeNull();
    expect(storedEntry()).toBeNull();
  });

  test('a removal that reports false when nothing was stored counts as removed', async () => {
    await AsyncStorage.setItem(UNCONFIRMED_KEY, '1');
    Keychain.resetGenericPassword.mockResolvedValueOnce(false);

    expect(await getSessionRole()).toBeNull();
    expect(await AsyncStorage.getItem(UNCONFIRMED_KEY)).toBeNull();
  });

  test('a failed rollback leaves the marker, so the unconfirmed entry is discarded at the next start', async () => {
    await primeFromStore();
    // Nothing was stored before, so the rollback is a removal, and the removal fails.
    scriptReads('read', 'fail', 'fail');
    Keychain.resetGenericPassword.mockRejectedValueOnce(new Error('locked'));

    await expect(saveSession({token: 'test-token', user: {role: 'user', id: 'candidate-1'}})).rejects.toThrow();
    expect(storedEntry()).not.toBeNull();

    relaunch();
    expect(await getSessionRole()).toBeNull();
    expect(storedEntry()).toBeNull();
  });
});

describe('reads at the start of the app', () => {
  test('a temporary read failure does not remove a valid session', async () => {
    await saveSession({token: 'test-token', user: {role: 'user', id: 'candidate-1'}});
    relaunch();
    Keychain.getGenericPassword.mockImplementationOnce(async () => {
      throw new Error('keychain busy');
    });

    expect(await getSessionRole()).toBeNull();
    expect(storedEntry()).not.toBeNull();

    expect(await getSessionRole()).toBe('user');
  });

  test('an entry that cannot be parsed is confirmed corruption and is removed', async () => {
    await saveSession({token: 'test-token', user: {role: 'user', id: 'candidate-1'}});
    Keychain.__store.set(SESSION_SERVICE, {username: 'session', password: 'not json'});
    relaunch();

    expect(await getSessionRole()).toBeNull();
    expect(storedEntry()).toBeNull();
  });

  test('the install marker is still set after a failed write', async () => {
    await primeFromStore();
    scriptReads('read', 'fail', 'fail');
    await expect(saveSession({token: 'test-token', user: {role: 'user', id: 'candidate-1'}})).rejects.toThrow();

    expect(await AsyncStorage.getItem(INSTALL_MARKER)).toBe('1');
  });
});

test('a second failed login cannot restore a previously unconfirmed entry', async () => {
  await primeFromStore();
  scriptReads('read', 'fail', 'fail');
  Keychain.resetGenericPassword.mockRejectedValueOnce(new Error('locked'));
  await expect(saveSession({token: 'one', user: {role: 'user', id: 'one'}})).rejects.toThrow();
  expect(storedToken()).toBe('one');
  Keychain.__state.failNextSet = true;
  await expect(saveSession({token: 'two', user: {role: 'user', id: 'two'}})).rejects.toThrow();
  expect(await loadAuthToken()).toBeNull();
  relaunch();
  expect(await getSessionRole()).toBeNull();
});
