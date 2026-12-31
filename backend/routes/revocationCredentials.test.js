const crypto = require('crypto');
const express = require('express');
const jwt = require('jsonwebtoken');
const request = require('supertest');

const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {createAuthedUser} = require('../testUtils/testApp');
const {getFirestore} = require('../config/firebase');

jest.mock('../services/pushNotifications', () => ({
  notifyProfileCreated: jest.fn(async () => ({successCount: 1, failureCount: 0})),
  notifyProfileRelationshipStatus: jest.fn(async () => ({successCount: 1, failureCount: 0})),
}));

const User = require('../models/User');
const DeviceToken = require('../models/DeviceToken');
const authRouter = require('./auth');
const profilesRouter = require('./profiles');
const {createToken} = require('./auth/tokens');
const {
  CREDENTIAL_COLLECTION,
  issueRevocationCredential,
  purgeExpiredRevocationRecords,
} = require('../services/revocationCredentials');
const {REVOKED_COLLECTION, sessionKey} = require('../services/sessionRevocation');
const {getUserTokens} = require('../services/pushNotifications/tokens');

const app = express();
app.use(express.json());
app.use('/api/auth', authRouter);
app.use('/api/profiles', profilesRouter);
app.use((err, _req, res, _next) => {
  res.status(err.status || 500).json({error: err.publicCode || err.code || 'request_failed'});
});

const auth = token => ({Authorization: `Bearer ${token}`});
const listProfiles = token => request(app).get('/api/profiles').set(auth(token));
const logout = token => request(app).post('/api/auth/logout').set(auth(token));
const revokeWith = credential =>
  request(app).post('/api/auth/revoke-session').send({revocationCredential: credential});

let counter = 0;
const account = (role = 'user') => {
  counter += 1;
  return createAuthedUser(User, {
    role,
    phone: `05066${String(counter).padStart(5, '0')}`,
    email: `revoke-${counter}@example.test`,
  });
};

// Signs in: issues the session token and its revocation-only credential.
const signIn = async user => {
  const token = createToken(user);
  const credential = await issueRevocationCredential(token, user.id);
  return {token, credential};
};

const register = (userId, token, installId) =>
  DeviceToken.create({
    token: `fcm-${installId}`,
    user: String(userId),
    installId,
    platform: 'ios',
    sessionId: jwt.decode(token).jti,
    sessionExpiresAt: jwt.decode(token).exp * 1000,
    lastSeenAt: new Date(),
  });

const rawCredentialDocs = async () => {
  const snapshot = await getFirestore().collection(CREDENTIAL_COLLECTION).get();
  return snapshot.docs;
};

beforeEach(() => {
  resetFakeFirestore();
  jest.restoreAllMocks();
});

describe('offline logout with a revocation-only credential', () => {
  test('ends only its own session and removes only that session\u2019s push registrations', async () => {
    const {user} = await account();
    const phone = await signIn(user);
    const laptop = await signIn(user);
    await register(user.id, phone.token, 'install-phone-1');
    await register(user.id, laptop.token, 'install-laptop-1');

    const response = await revokeWith(phone.credential);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ok: true, revoked: true, deviceTokensRemoved: 1});

    expect((await listProfiles(phone.token)).status).toBe(401);
    expect((await listProfiles(laptop.token)).status).toBe(200);
    const remaining = await DeviceToken.find({user: String(user.id)});
    expect(remaining.map(record => record.installId)).toEqual(['install-laptop-1']);
  });

  test('a credential cannot end another account\u2019s session or registrations', async () => {
    const first = await account();
    const second = await account();
    const firstSession = await signIn(first.user);
    const secondSession = await signIn(second.user);
    await register(second.user.id, secondSession.token, 'install-second-1');

    await revokeWith(firstSession.credential);

    expect((await listProfiles(secondSession.token)).status).toBe(200);
    expect(await DeviceToken.find({user: String(second.user.id)})).toHaveLength(1);
  });
});

describe('the credential is revocation-only', () => {
  test('it cannot authenticate a protected API request', async () => {
    const {user} = await account();
    const {credential} = await signIn(user);

    expect((await listProfiles(credential)).status).toBe(401);
    expect((await logout(credential)).status).toBe(401);
  });

  test('a session JWT is not accepted as the revocation credential', async () => {
    const {user} = await account();
    const {token} = await signIn(user);

    // Refused as malformed (a JWT is longer than any credential) and never treated as one.
    const refused = await revokeWith(token);
    expect(refused.status).toBeGreaterThanOrEqual(400);
    expect(refused.status).toBeLessThan(500);
    expect((await listProfiles(token)).status).toBe(200);
  });

  test('only a hash of the credential is stored', async () => {
    const {user} = await account();
    const {credential} = await signIn(user);
    const docs = await rawCredentialDocs();

    expect(docs).toHaveLength(1);
    expect(docs[0].id).toBe(crypto.createHash('sha256').update(credential).digest('hex'));
    expect(JSON.stringify(docs[0].data())).not.toContain(credential);
  });

  test('a malformed credential is refused and never echoed', async () => {
    const response = await revokeWith('short-secret');
    expect(response.status).toBe(400);
    expect(JSON.stringify(response.body)).not.toContain('short-secret');
  });
});

describe('idempotent and expiring', () => {
  test('a second redemption finds nothing left to end and changes nothing', async () => {
    const {user} = await account();
    const session = await signIn(user);
    await register(user.id, session.token, 'install-1');

    expect((await revokeWith(session.credential)).status).toBe(200);
    expect((await revokeWith(session.credential)).status).toBe(401);
    expect((await listProfiles(session.token)).status).toBe(401);
    expect(await DeviceToken.find({user: String(user.id)})).toHaveLength(0);
  });

  test('an expired credential is refused and removed', async () => {
    const {user} = await account();
    const {credential} = await signIn(user);
    const docs = await rawCredentialDocs();
    await getFirestore()
      .collection(CREDENTIAL_COLLECTION)
      .doc(docs[0].id)
      .set({...docs[0].data(), expiresAt: Date.now() - 1000});

    expect((await revokeWith(credential)).status).toBe(401);
    expect(await rawCredentialDocs()).toHaveLength(0);
  });

  test('the sweep removes expired credentials and revocation records', async () => {
    const {user} = await account();
    await signIn(user);
    const docs = await rawCredentialDocs();
    await getFirestore()
      .collection(CREDENTIAL_COLLECTION)
      .doc(docs[0].id)
      .set({...docs[0].data(), expiresAt: Date.now() - 1000});
    await getFirestore()
      .collection(REVOKED_COLLECTION)
      .doc(sessionKey('old-session'))
      .set({userId: 'x', revokedAt: new Date(), expiresAt: Date.now() - 1000});

    await purgeExpiredRevocationRecords();

    expect(await rawCredentialDocs()).toHaveLength(0);
    expect((await getFirestore().collection(REVOKED_COLLECTION).get()).docs).toHaveLength(0);
  });
});

describe('a delayed or repeated logout', () => {
  test('a credential from an earlier sign-in does not affect the newer session of the same account', async () => {
    const {user} = await account();
    const earlier = await signIn(user);
    // A later sign-in on the same account, after the first session was issued.
    const later = await new Promise(resolve => setTimeout(resolve, 5)).then(() => signIn(user));

    await revokeWith(earlier.credential);

    expect((await listProfiles(earlier.token)).status).toBe(401);
    expect((await listProfiles(later.token)).status).toBe(200);
  });
});

describe('concurrency and temporary failures', () => {
  test('concurrent redemptions all finish without a server error, and the session ends', async () => {
    const {user} = await account();
    const session = await signIn(user);
    await register(user.id, session.token, 'install-c');

    const results = await Promise.all(
      Array.from({length: 5}, () => revokeWith(session.credential)),
    );

    const statuses = results.map(result => result.status);
    expect(statuses.every(status => status === 200 || status === 401)).toBe(true);
    expect(statuses).toContain(200);
    expect((await listProfiles(session.token)).status).toBe(401);
    expect(await DeviceToken.find({user: String(user.id)})).toHaveLength(0);
  });

  test('a storage failure is answered 503 and keeps the credential for the retry at reconnection', async () => {
    const {user} = await account();
    const session = await signIn(user);
    await register(user.id, session.token, 'install-r');
    jest.spyOn(DeviceToken, 'deleteMany').mockRejectedValueOnce(new Error('store unavailable'));

    const failed = await revokeWith(session.credential);
    expect(failed.status).toBe(503);
    expect(await rawCredentialDocs()).toHaveLength(1);

    const retried = await revokeWith(session.credential);
    expect(retried.status).toBe(200);
    expect(await rawCredentialDocs()).toHaveLength(0);
    expect(await DeviceToken.find({user: String(user.id)})).toHaveLength(0);
  });

  test('the credential is never written to the logs', async () => {
    const {user} = await account();
    const session = await signIn(user);
    const logged = [];
    jest.spyOn(console, 'log').mockImplementation((...args) => logged.push(args.join(' ')));
    jest.spyOn(console, 'warn').mockImplementation((...args) => logged.push(args.join(' ')));
    jest.spyOn(console, 'error').mockImplementation((...args) => logged.push(args.join(' ')));
    jest.spyOn(DeviceToken, 'deleteMany').mockRejectedValueOnce(new Error('store unavailable'));

    await revokeWith(session.credential);

    expect(logged.join('\n')).not.toContain(session.credential);
  });

  test('redemptions are rate limited per client address', async () => {
    let last;
    for (let index = 0; index < 31; index += 1) {
      last = await revokeWith(`invalid-credential-${index}-${'x'.repeat(24)}`);
    }
    expect(last.status).toBe(429);
  });
});

describe('push delivery follows the session', () => {
  test('a live session receives pushes; a revoked or expired one does not', async () => {
    const {user} = await account();
    const live = await signIn(user);
    const revoked = await signIn(user);
    const expired = await signIn(user);
    await register(user.id, live.token, 'live');
    await register(user.id, revoked.token, 'revoked');
    await DeviceToken.create({
      token: 'fcm-expired',
      user: String(user.id),
      installId: 'expired',
      platform: 'ios',
      sessionId: jwt.decode(expired.token).jti,
      sessionExpiresAt: Date.now() - 1000,
      lastSeenAt: new Date(),
    });

    await revokeWith(revoked.credential);

    expect(await getUserTokens([user.id])).toEqual(['fcm-live']);
  });
});
