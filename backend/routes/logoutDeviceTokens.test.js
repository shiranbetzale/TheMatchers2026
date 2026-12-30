const express = require('express');
const jwt = require('jsonwebtoken');
const request = require('supertest');

const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {createAuthedUser} = require('../testUtils/testApp');

jest.mock('../services/pushNotifications', () => ({
  notifyProfileCreated: jest.fn(async () => ({successCount: 1, failureCount: 0})),
  notifyProfileRelationshipStatus: jest.fn(async () => ({successCount: 1, failureCount: 0})),
}));

const User = require('../models/User');
const DeviceToken = require('../models/DeviceToken');
const authRouter = require('./auth');
const profilesRouter = require('./profiles');
const {createToken} = require('./auth/tokens');

const app = express();
app.use(express.json());
app.use('/api/auth', authRouter);
app.use('/api/profiles', profilesRouter);
app.use((err, _req, res, _next) => {
  res.status(err.status || 500).json({error: err.publicCode || err.code || 'request_failed'});
});

const auth = token => ({Authorization: `Bearer ${token}`});
const logout = token => request(app).post('/api/auth/logout').set(auth(token));
const listProfiles = token => request(app).get('/api/profiles').set(auth(token));

let counter = 0;
const account = (role, label) => {
  counter += 1;
  return createAuthedUser(User, {
    role,
    phone: `05088${String(counter).padStart(5, '0')}`,
    email: `${label}-${counter}@example.test`,
  });
};

const registerDevice = (userId, token, installId) =>
  DeviceToken.create({
    token,
    user: String(userId),
    installId,
    platform: 'ios',
    sessionId: jwt.decode(token).jti,
  });

beforeEach(() => {
  resetFakeFirestore();
});

describe('logout removes only the push registrations of that session', () => {
  test('the signed-out session loses its devices; another session of the same user keeps its own', async () => {
    const {user} = await account('user', 'candidate-like');
    const phone = createToken(user);
    const laptop = createToken(user);

    await registerDevice(user.id, phone, 'install-phone-1');
    await registerDevice(user.id, laptop, 'install-laptop-1');

    const response = await logout(phone);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ok: true, revoked: true, deviceTokensRemoved: 1});

    const remaining = await DeviceToken.find({user: String(user.id)});
    expect(remaining.map(record => record.token)).toEqual([laptop]);
  });

  test('the same device registered again during logout survives the stale query', async () => {
    const {user} = await account('user', 'race');
    const old = createToken(user);
    const newer = jwt.verify(createToken(user), process.env.JWT_SECRET).jti;
    const record = await registerDevice(user.id, old, 'install-race');
    const find = jest.spyOn(DeviceToken, 'find').mockImplementationOnce(async () => {
      await DeviceToken.collection.doc(record.id).update({sessionId: newer});
      return [record];
    });
    try {
      const response = await logout(old).expect(200);
      expect(response.body.deviceTokensRemoved).toBe(0);
      expect((await DeviceToken.findById(record.id)).sessionId).toBe(newer);
    } finally {
      find.mockRestore();
    }
  });

  test('legacy logout cannot bulk delete by a shared issue time', async () => {
    const {user, token} = await account('user', 'legacy');
    const sessionId = String(jwt.verify(token, process.env.JWT_SECRET).iat);
    await DeviceToken.create({user: user.id, token: 'legacy-device', installId: 'protected', sessionId});
    const response = await logout(token).expect(200);
    expect(response.body.deviceTokensRemoved).toBe(0);
    expect(await DeviceToken.find({sessionId})).toHaveLength(1);
  });

  test('another account registration is never removed', async () => {
    const first = await account('user', 'first');
    const second = await account('user', 'second');
    const firstToken = createToken(first.user);
    const secondToken = createToken(second.user);

    await registerDevice(first.user.id, firstToken, 'install-first-1');
    await registerDevice(second.user.id, secondToken, 'install-second-1');

    await logout(firstToken);

    const secondRecords = await DeviceToken.find({user: String(second.user.id)});
    expect(secondRecords).toHaveLength(1);
  });
});

describe('candidate tokens never fall back to matchmaker permissions', () => {
  test('a role "user" token with no matchmakerPhone is refused when sub names a matchmaker', async () => {
    const {user: matchmaker} = await account('matchmaker', 'matchmaker');
    const claimless = jwt.sign(
      {sub: String(matchmaker.id), role: 'user', phone: '0505550101'},
      process.env.JWT_SECRET,
      {expiresIn: 3600, jwtid: 'claimless-session-1'},
    );

    const response = await listProfiles(claimless);
    expect(response.status).toBe(401);
  });

  test('a plain user token still works, since its account is a plain user', async () => {
    const {user} = await account('user', 'plain');
    expect((await listProfiles(createToken(user))).status).toBe(200);
  });
});
