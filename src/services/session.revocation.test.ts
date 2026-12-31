import * as Keychain from 'react-native-keychain';

import api from './api';
import {clearSession, saveSession} from './session';
import {resetSessionCache} from './sessionStore';

// The shared Keychain mock (jest.setup.js) exposes its store and controls.
const mockKeychain = Keychain as unknown as {
  __store: Map<string, {password: string; username?: string}>;
  __state: {failNextSet: boolean};
  __reset: () => void;
};


// Sign-out must leave no reusable session token behind, whether or not the
// server can be reached. The server ends the session with a revocation-only
// credential, which is kept until the server accepts it.

jest.mock('./api', () => ({__esModule: true, default: {post: jest.fn()}}));

const mockedPost = api.post as jest.Mock;
const SESSION_SERVICE = 'thematchers.qa.session';
const QUEUE_SERVICE = 'thematchers.qa.pendingRevocations';
const LIVE = Date.now() + 60 * 60 * 1000;
const offline = Object.assign(new Error('Network Error'), {response: undefined});

// Server work after a sign-out runs in the background; let it finish.
const settle = () => new Promise(resolve => setTimeout(resolve, 0));

const store = () => mockKeychain.__store;
const rawEverywhere = () => JSON.stringify([...store().values()]);
const queue = (): Array<{credential: string}> => {
  const entry = store().get(QUEUE_SERVICE);
  return entry ? JSON.parse(entry.password) : [];
};

const signIn = async (token: string, credential: string | null) => {
  resetSessionCache();
  await saveSession({
    token,
    expiresAt: LIVE,
    user: {id: 'candidate-0501234567', role: 'user', phone: '0501234567'},
    revocationCredential: credential,
  });
};

beforeEach(() => {
  jest.clearAllMocks();
  mockKeychain.__reset();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

test('signing out removes the session token before any network call', async () => {
  await signIn('session-jwt-A', 'cred-A-aaaaaaaaaaaaaaaaaaaaaaaaaaaa');
  let tokenAtRequest: boolean | null = null;
  mockedPost.mockImplementation(async () => {
    tokenAtRequest = store().has(SESSION_SERVICE);
    return {};
  });

  await clearSession();
  await settle();

  expect(tokenAtRequest).toBe(false);
  expect(store().has(SESSION_SERVICE)).toBe(false);
});

test('an online sign-out ends the session with its credential and keeps nothing', async () => {
  await signIn('session-jwt-A', 'cred-A-aaaaaaaaaaaaaaaaaaaaaaaaaaaa');
  mockedPost.mockResolvedValue({});

  await clearSession();
  await settle();

  expect(mockedPost).toHaveBeenCalledWith(
    '/api/auth/revoke-session',
    {revocationCredential: 'cred-A-aaaaaaaaaaaaaaaaaaaaaaaaaaaa'},
    expect.anything(),
  );
  expect(mockedPost).not.toHaveBeenCalledWith('/api/auth/logout', expect.anything(), expect.anything());
  expect(queue()).toEqual([]);
});

test('an offline sign-out keeps only the credential, never the session token', async () => {
  await signIn('session-jwt-A', 'cred-A-aaaaaaaaaaaaaaaaaaaaaaaaaaaa');
  mockedPost.mockRejectedValue(offline);

  await clearSession();
  await settle();

  expect(store().has(SESSION_SERVICE)).toBe(false);
  expect(queue().map(item => item.credential)).toEqual(['cred-A-aaaaaaaaaaaaaaaaaaaaaaaaaaaa']);
  expect(rawEverywhere()).not.toContain('session-jwt-A');
});

test('a credential that cannot be stored is tried once at once, and no token is kept', async () => {
  await signIn('session-jwt-A', 'cred-A-aaaaaaaaaaaaaaaaaaaaaaaaaaaa');
  mockKeychain.__state.failNextSet = true;
  mockedPost.mockRejectedValue(offline);

  await clearSession();
  await settle();

  expect(mockedPost).toHaveBeenCalledWith(
    '/api/auth/revoke-session',
    {revocationCredential: 'cred-A-aaaaaaaaaaaaaaaaaaaaaaaaaaaa'},
    expect.anything(),
  );
  expect(rawEverywhere()).not.toContain('session-jwt-A');
});

test('a session from an earlier version has no credential: it ends online with its token, and offline keeps nothing', async () => {
  await signIn('legacy-jwt', null);
  mockedPost.mockRejectedValue(offline);

  await clearSession();
  await settle();

  expect(mockedPost).toHaveBeenCalledWith('/api/auth/logout', {}, expect.anything());
  expect(queue()).toEqual([]);
  expect(rawEverywhere()).not.toContain('legacy-jwt');
});

test('account switching: the next account is signed in while the previous credential is still pending', async () => {
  await signIn('session-jwt-A', 'cred-A-aaaaaaaaaaaaaaaaaaaaaaaaaaaa');
  mockedPost.mockRejectedValueOnce(offline);
  await clearSession();
  await settle();

  await signIn('session-jwt-B', 'cred-B-bbbbbbbbbbbbbbbbbbbbbbbbbbbb');
  mockedPost.mockResolvedValue({});

  await clearSession();
  await settle();

  const sentCredentials = mockedPost.mock.calls
    .filter(call => call[0] === '/api/auth/revoke-session')
    .map(call => call[1].revocationCredential);
  expect(sentCredentials).toEqual(expect.arrayContaining(['cred-A-aaaaaaaaaaaaaaaaaaaaaaaaaaaa', 'cred-B-bbbbbbbbbbbbbbbbbbbbbbbbbbbb']));
  expect(queue()).toEqual([]);
});

test('sign-out does not wait for a server that never answers, and keeps the credential', async () => {
  await signIn('session-jwt-hang', 'cred-hang-aaaaaaaaaaaaaaaaaaaaaaaa');
  mockedPost.mockImplementation(() => new Promise(() => undefined));

  await expect(clearSession()).resolves.toMatchObject({credentialsRemoved: true});

  expect(store().has(SESSION_SERVICE)).toBe(false);
  expect(queue().map(item => item.credential)).toContain('cred-hang-aaaaaaaaaaaaaaaaaaaaaaaa');
});
