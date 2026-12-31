const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {createTestApp, createAuthedUser} = require('../testUtils/testApp');

jest.mock('../services/pushNotifications', () => ({
  sendPushNotification: jest.fn(async () => ({successCount: 1, failureCount: 0})),
}));
jest.mock('../services/meetingReminders', () => ({
  processMeetingReminders: jest.fn(async () => undefined),
}));

const jwt = require('jsonwebtoken');
const request = require('supertest');
const User = require('../models/User');
const DeviceToken = require('../models/DeviceToken');
const {createToken, createCandidateToken} = require('./auth/tokens');
const notificationsRouter = require('./notifications');

const app = createTestApp('/api/notifications', notificationsRouter);

const INSTALL_A = 'installA-0123456789abcdef';
const INSTALL_B = 'installB-0123456789abcdef';

// Simulate a signed token issued before jti was added.
const sessionFor = (user, iat) =>
  jwt.sign({sub: user.id, role: user.role, phone: user.phone, iat}, process.env.JWT_SECRET);

const register = (session, body) =>
  request(app)
    .post('/api/notifications/device-token')
    .set('Authorization', `Bearer ${session}`)
    .send(body);

const unregister = (session, body) =>
  request(app)
    .delete('/api/notifications/device-token')
    .set('Authorization', `Bearer ${session}`)
    .send(body);

const recordsFor = token => DeviceToken.find({token});

beforeEach(() => {
  resetFakeFirestore();
  jest.clearAllMocks();
});

describe('installId is never replaced by an empty value', () => {
  test('an older app re-registering without installId keeps the stored installId', async () => {
    const {user} = await createAuthedUser(User);
    const session = sessionFor(user, 1000);

    await register(session, {token: 'tok-keep', installId: INSTALL_A, platform: 'ios'});
    const response = await register(session, {token: 'tok-keep', platform: 'ios'});

    expect(response.status).toBe(200);
    const [record] = await recordsFor('tok-keep');
    expect(record.installId).toBe(INSTALL_A);
  });
});

describe('input is validated after trimming', () => {
  test('a whitespace-only token is refused and nothing is stored', async () => {
    const {user} = await createAuthedUser(User);

    const response = await register(sessionFor(user, 1000), {token: '   ', installId: INSTALL_A});

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('invalid_token');
    expect(await DeviceToken.find({})).toHaveLength(0);
  });

  test('a non-string token is refused', async () => {
    const {user} = await createAuthedUser(User);

    const response = await register(sessionFor(user, 1000), {token: ['x'], installId: INSTALL_A});

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('invalid_token');
  });

  test('a malformed installId is refused and does not change the stored record', async () => {
    const {user} = await createAuthedUser(User);
    const session = sessionFor(user, 1000);
    await register(session, {token: 'tok-valid', installId: INSTALL_A});

    const response = await register(session, {token: 'tok-valid', installId: 'bad id!'});

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('invalid_install_id');
    const [record] = await recordsFor('tok-valid');
    expect(record.installId).toBe(INSTALL_A);
  });

  test('a token with surrounding spaces is stored trimmed, once', async () => {
    const {user} = await createAuthedUser(User);
    const session = sessionFor(user, 1000);

    await register(session, {token: '  tok-trim  ', installId: INSTALL_A});
    await register(session, {token: 'tok-trim', installId: INSTALL_A});

    const records = await recordsFor('tok-trim');
    expect(records).toHaveLength(1);
    expect(await DeviceToken.find({})).toHaveLength(1);
  });
});

describe('legacy registrations without installId', () => {
  test('a legacy record of another account moves to a new installation, without duplicates', async () => {
    const holder = await createAuthedUser(User, {phone: '0501111111', email: 'h@example.test'});
    const newcomer = await createAuthedUser(User, {phone: '0502222222', email: 'n@example.test'});
    await DeviceToken.create({user: holder.user.id, token: 'tok-legacy'});

    const response = await register(sessionFor(newcomer.user, 2000), {
      token: 'tok-legacy',
      installId: INSTALL_B,
    });

    expect(response.status).toBe(200);
    const records = await recordsFor('tok-legacy');
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({user: newcomer.user.id, installId: INSTALL_B});
  });

  test('an older app registering a legacy record keeps it on the same account', async () => {
    const {user} = await createAuthedUser(User);
    await DeviceToken.create({user: user.id, token: 'tok-old'});

    const response = await register(sessionFor(user, 1000), {token: 'tok-old'});

    expect(response.status).toBe(200);
    const records = await recordsFor('tok-old');
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({user: user.id, installId: ''});
  });

  test('duplicate legacy records for one token are merged into one', async () => {
    const {user} = await createAuthedUser(User);
    // The model refuses duplicates, but an older concurrent write could leave
    // two records behind. Write them directly, the way that race did.
    const {getFirestore} = require('../config/firebase');
    const collection = getFirestore().collection('deviceTokens');
    await collection.doc('legacy-dupe-1').set({user: user.id, token: 'tok-dupe'});
    await collection.doc('legacy-dupe-2').set({user: user.id, token: 'tok-dupe'});

    const response = await register(sessionFor(user, 1000), {token: 'tok-dupe', installId: INSTALL_A});

    expect(response.status).toBe(200);
    expect(await recordsFor('tok-dupe')).toHaveLength(1);
  });
});

describe('registration is one record per token', () => {
  test('concurrent registrations of the same new token leave one record', async () => {
    const {user} = await createAuthedUser(User);
    const session = sessionFor(user, 1000);

    const responses = await Promise.all([
      register(session, {token: 'tok-race', installId: INSTALL_A}),
      register(session, {token: 'tok-race', installId: INSTALL_A}),
      register(session, {token: 'tok-race', installId: INSTALL_A}),
    ]);

    responses.forEach(response => expect(response.status).toBe(200));
    expect(await recordsFor('tok-race')).toHaveLength(1);
  });
});

describe('account switching on the same device', () => {
  test('the same installation can sign in as another account', async () => {
    const first = await createAuthedUser(User, {phone: '0503333333', email: 'a@example.test'});
    const second = await createAuthedUser(User, {phone: '0504444444', email: 'b@example.test'});

    await register(sessionFor(first.user, 1000), {token: 'tok-switch', installId: INSTALL_A});
    const response = await register(sessionFor(second.user, 2000), {
      token: 'tok-switch',
      installId: INSTALL_A,
    });

    expect(response.status).toBe(200);
    const records = await recordsFor('tok-switch');
    expect(records).toHaveLength(1);
    expect(records[0].user).toBe(second.user.id);
  });

  test('a different installation cannot take a token that another account holds', async () => {
    const first = await createAuthedUser(User, {phone: '0505555555', email: 'c@example.test'});
    const second = await createAuthedUser(User, {phone: '0506666666', email: 'd@example.test'});
    await register(sessionFor(first.user, 1000), {token: 'tok-held', installId: INSTALL_A});

    const response = await register(sessionFor(second.user, 2000), {
      token: 'tok-held',
      installId: INSTALL_B,
    });

    expect(response.status).toBe(409);
    expect(response.body.error).toBe('device_token_in_use');
    const [record] = await recordsFor('tok-held');
    expect(record).toMatchObject({user: first.user.id, installId: INSTALL_A});
  });

  test('an older app cannot take a token held by a newer installation of another account', async () => {
    const first = await createAuthedUser(User, {phone: '0507777777', email: 'e@example.test'});
    const second = await createAuthedUser(User, {phone: '0508888888', email: 'f@example.test'});
    await register(sessionFor(first.user, 1000), {token: 'tok-newer', installId: INSTALL_A});

    const response = await register(sessionFor(second.user, 2000), {token: 'tok-newer'});

    expect(response.status).toBe(409);
    const [record] = await recordsFor('tok-newer');
    expect(record.user).toBe(first.user.id);
  });
});

describe('delayed sign-out cannot remove a newer registration', () => {
  test('a sign-out from an older session leaves the newer session\'s registration', async () => {
    const {user} = await createAuthedUser(User);
    const older = sessionFor(user, 1000);
    const newer = sessionFor(user, 2000);

    await register(older, {token: 'tok-delayed', installId: INSTALL_A});
    await register(newer, {token: 'tok-delayed', installId: INSTALL_A});

    const response = await unregister(older, {token: 'tok-delayed', installId: INSTALL_A});

    expect(response.status).toBe(200);
    expect(await recordsFor('tok-delayed')).toHaveLength(1);
  });

  test('a sign-out from the session that registered removes the registration', async () => {
    const {user} = await createAuthedUser(User);
    const session = sessionFor(user, 1000);
    await register(session, {token: 'tok-logout', installId: INSTALL_A});

    await unregister(session, {token: 'tok-logout', installId: INSTALL_A});

    expect(await recordsFor('tok-logout')).toHaveLength(0);
  });

  test('a sign-out from another account removes nothing', async () => {
    const owner = await createAuthedUser(User, {phone: '0509999999', email: 'g@example.test'});
    const other = await createAuthedUser(User, {phone: '0500000001', email: 'h2@example.test'});
    await register(sessionFor(owner.user, 1000), {token: 'tok-owned', installId: INSTALL_A});

    await unregister(sessionFor(other.user, 1000), {token: 'tok-owned', installId: INSTALL_A});

    expect(await recordsFor('tok-owned')).toHaveLength(1);
  });

  test('an older app sign-out without installId does not remove a newer installation', async () => {
    const {user} = await createAuthedUser(User);
    const session = sessionFor(user, 1000);
    await register(session, {token: 'tok-install', installId: INSTALL_A});

    await unregister(session, {token: 'tok-install'});

    expect(await recordsFor('tok-install')).toHaveLength(1);
  });

  test('a malformed sign-out request removes nothing and still succeeds', async () => {
    const {user} = await createAuthedUser(User);
    const session = sessionFor(user, 1000);
    await register(session, {token: 'tok-safe', installId: INSTALL_A});

    const response = await unregister(session, {token: 'tok-safe', installId: 'bad id!'});

    expect(response.status).toBe(200);
    expect(await recordsFor('tok-safe')).toHaveLength(1);
  });
});

describe('device registration session identity', () => {
  test.each([
    ['account', createToken],
    ['candidate', user => createCandidateToken(user, '0501234567')],
  ])('%s logins in the same second have distinct verified sessions', async (_, issue) => {
    const {user} = await createAuthedUser(User);
    const clock = jest.spyOn(Date, 'now').mockReturnValue(Date.now());
    let older, newer;
    try {
      older = issue(user);
      newer = issue(user);
    } finally {
      clock.mockRestore();
    }
    const first = jwt.verify(older, process.env.JWT_SECRET);
    const second = jwt.verify(newer, process.env.JWT_SECRET);
    expect(first.iat).toBe(second.iat);
    expect(second.jti).toEqual(expect.any(String));
    expect(first.jti).not.toBe(second.jti);

    const body = {token: 'tok-same-second', installId: INSTALL_A};
    await register(older, body).expect(200);
    await register(newer, {...body, sessionId: first.jti}).expect(200);
    await unregister(older, {...body, jti: second.jti}).expect(200);
    expect(await recordsFor(body.token)).toMatchObject([{sessionId: second.jti}]);
    await unregister(newer, body).expect(200);
    expect(await recordsFor(body.token)).toHaveLength(0);
  });

  test('distinct pre-jti credentials with equal iat cannot unregister each other', async () => {
    const {user} = await createAuthedUser(User);
    const older = sessionFor(user, 1000);
    const newer = jwt.sign({sub: user.id, iat: 1000}, process.env.JWT_SECRET);
    const body = {token: 'tok-pre-jti'};
    await register(newer, body).expect(200);
    await unregister(older, body).expect(200);
    expect(await recordsFor(body.token)).toHaveLength(1);
    await unregister(newer, body).expect(200);
    expect(await recordsFor(body.token)).toHaveLength(0);
  });

  test('only a pre-jti credential can match an old timestamp registration', async () => {
    const {user} = await createAuthedUser(User);
    const current = createToken(user);
    const {iat} = jwt.verify(current, process.env.JWT_SECRET);
    const body = {token: 'tok-migration', installId: INSTALL_A};
    await DeviceToken.create({...body, user: user.id, sessionId: String(iat)});
    await unregister(current, body).expect(200);
    await unregister(sessionFor(user, iat), {token: body.token}).expect(200);
    expect(await recordsFor(body.token)).toHaveLength(1);
    await unregister(sessionFor(user, iat), body).expect(200);
    expect(await recordsFor(body.token)).toHaveLength(0);
  });

  test('legacy re-registration and logout cannot clear installation ownership', async () => {
    const {user} = await createAuthedUser(User);
    const token = 'tok-protected';
    const legacy = createToken(user);
    await register(createToken(user), {token, installId: INSTALL_A}).expect(200);
    await register(legacy, {token}).expect(200);
    await unregister(legacy, {token}).expect(200, {ok: true});
    expect(await recordsFor(token)).toMatchObject([{installId: INSTALL_A}]);
  });

  test('same-account reinstall replaces the installation in place and retires the old ID', async () => {
    const {user} = await createAuthedUser(User);
    const other = await createAuthedUser(User, {phone: '0501111111', email: 'other@example.test'});
    const token = 'tok-reinstall';
    const original = {token, installId: INSTALL_A};
    const reinstalled = {token, installId: INSTALL_B};
    const session = createToken(user);
    await register(createToken(user), original).expect(200);
    const [before] = await recordsFor(token);
    await register(session, reinstalled).expect(200);
    await unregister(session, original).expect(200);
    await register(other.token, original).expect(409);
    expect(await recordsFor(token)).toMatchObject([
      {id: before.id, user: user.id, installId: INSTALL_B},
    ]);
    await unregister(session, reinstalled).expect(200);
    expect(await recordsFor(token)).toHaveLength(0);
  });
});
