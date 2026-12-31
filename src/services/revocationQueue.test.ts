import * as Keychain from 'react-native-keychain';

import api from './api';
import {notifyRequestSucceeded} from './connectivity';
import {
  enqueueRevocation,
  flushPendingRevocations,
  redeemRevocation,
} from './revocationQueue';

// The shared Keychain mock (jest.setup.js) exposes its store and controls.
const mockKeychain = Keychain as unknown as {
  __store: Map<string, {password: string; username?: string}>;
  __state: {failNextSet: boolean};
  __reset: () => void;
};


jest.mock('./api', () => ({__esModule: true, default: {post: jest.fn()}}));

const mockedPost = api.post as jest.Mock;
const QUEUE_SERVICE = 'thematchers.qa.pendingRevocations';
const LIVE = Date.now() + 60 * 60 * 1000;
const offline = Object.assign(new Error('Network Error'), {response: undefined});
const withStatus = (status: number) =>
  Object.assign(new Error(`HTTP ${status}`), {response: {status}});

const storedQueue = (): Array<{credential: string; expiresAt: number}> => {
  const entry = mockKeychain.__store.get(QUEUE_SERVICE);
  return entry ? JSON.parse(entry.password) : [];
};

beforeEach(() => {
  jest.clearAllMocks();
  mockKeychain.__reset();
});

describe('a kept sign-out holds only a revocation credential', () => {
  test('the stored entry contains the credential and nothing that authenticates', async () => {
    await expect(enqueueRevocation('cred-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', LIVE)).resolves.toBe(true);

    const raw = mockKeychain.__store.get(QUEUE_SERVICE)?.password;
    expect(raw).toContain('cred-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
    expect(raw).not.toMatch(/eyJ|Bearer|token/i);
  });

  test('several pending sign-outs are kept, not overwritten', async () => {
    await Promise.all([
      enqueueRevocation('cred-1aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', LIVE),
      enqueueRevocation('cred-2aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', LIVE),
      enqueueRevocation('cred-3aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', LIVE),
    ]);

    expect(storedQueue().map(item => item.credential).sort()).toEqual([
      'cred-1aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      'cred-2aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      'cred-3aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    ]);
  });

  test('a credential that cannot be stored reports false, so the caller can try at once', async () => {
    mockKeychain.__state.failNextSet = true;

    await expect(enqueueRevocation('cred-keychain-fail-aaaaaaaaaaaaa', LIVE)).resolves.toBe(false);
    expect(storedQueue()).toEqual([]);
  });

  test('an expired credential is not kept', async () => {
    await expect(enqueueRevocation('cred-expired-aaaaaaaaaaaaaaaaaaaa', Date.now() - 1)).resolves.toBe(true);
    expect(storedQueue()).toEqual([]);
  });
});

describe('retrying pending sign-outs', () => {
  test('an accepted credential is sent once and then removed', async () => {
    await enqueueRevocation('cred-accepted-aaaaaaaaaaaaaaaaaaaaaa', LIVE);
    mockedPost.mockResolvedValueOnce({});

    await flushPendingRevocations();

    expect(mockedPost).toHaveBeenCalledWith(
      '/api/auth/revoke-session',
      {revocationCredential: 'cred-accepted-aaaaaaaaaaaaaaaaaaaaaa'},
      expect.objectContaining({skipAuthToken: true, silentNetworkError: true}),
    );
    expect(storedQueue()).toEqual([]);
  });

  test('a credential the server no longer accepts is treated as finished', async () => {
    await enqueueRevocation('cred-used-aaaaaaaaaaaaaaaaaaaaaaaaaaa', LIVE);
    mockedPost.mockRejectedValueOnce(withStatus(401));

    await flushPendingRevocations();

    expect(storedQueue()).toEqual([]);
  });

  test('a server or network failure keeps the credential for the next attempt', async () => {
    await enqueueRevocation('cred-offline-aaaaaaaaaaaaaaaaaaaaaaaa', LIVE);
    mockedPost.mockRejectedValueOnce(offline);

    await flushPendingRevocations();

    expect(storedQueue().map(item => item.credential)).toEqual(['cred-offline-aaaaaaaaaaaaaaaaaaaaaaaa']);
  });

  test.each([429, 500, 503])('HTTP %i keeps the credential', async status => {
    mockedPost.mockRejectedValueOnce(withStatus(status));
    await expect(redeemRevocation('cred-status-aaaaaaaaaaaaaaaaaaaaaa')).resolves.toBe('retry');
  });

  test('an expired entry is dropped without a request', async () => {
    mockKeychain.__store.set(QUEUE_SERVICE, {
      username: 'queue',
      password: JSON.stringify([{credential: 'cred-old-aaaaaaaaaaaaaaaaaaaaaaaaaa', expiresAt: Date.now() - 5}]),
    });

    await flushPendingRevocations();

    expect(mockedPost).not.toHaveBeenCalled();
    expect(storedQueue()).toEqual([]);
  });

  test('a secure-store read failure keeps everything and does not throw', async () => {
    jest.spyOn(Keychain, 'getGenericPassword').mockRejectedValueOnce(new Error('locked'));

    await expect(flushPendingRevocations()).resolves.toBeUndefined();
    expect(mockedPost).not.toHaveBeenCalled();
  });

  test('concurrent retries share one run and send each credential once', async () => {
    await enqueueRevocation('cred-shared-aaaaaaaaaaaaaaaaaaaaaaaaa', LIVE);
    mockedPost.mockResolvedValue({});

    await Promise.all([flushPendingRevocations(), flushPendingRevocations(), flushPendingRevocations()]);

    expect(mockedPost).toHaveBeenCalledTimes(1);
    expect(storedQueue()).toEqual([]);
  });

  test('a successful response from the server retries the queue (reconnection)', async () => {
    await enqueueRevocation('cred-reconnect-aaaaaaaaaaaaaaaaaaaaaa', LIVE);
    mockedPost.mockResolvedValue({});

    notifyRequestSucceeded();
    await new Promise(resolve => setTimeout(resolve, 0));
    await flushPendingRevocations();

    expect(mockedPost).toHaveBeenCalledWith(
      '/api/auth/revoke-session',
      {revocationCredential: 'cred-reconnect-aaaaaaaaaaaaaaaaaaaaaa'},
      expect.anything(),
    );
    expect(storedQueue()).toEqual([]);
  });
});
