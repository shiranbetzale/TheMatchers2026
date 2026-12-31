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
const authRouter = require('./auth');
const usersRouter = require('./users');
const profilesRouter = require('./profiles');
const sessionRevocation = require('../services/sessionRevocation');
const {createToken, createCandidateToken} = require('./auth/tokens');

const app = express();
app.use(express.json());
app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/profiles', profilesRouter);
app.use((err, _req, res, _next) => {
  res.status(err.status || 500).json({error: err.publicCode || err.code || 'request_failed'});
});

const auth = token => ({Authorization: `Bearer ${token}`});
const listProfiles = token => request(app).get('/api/profiles').set(auth(token));
const logout = token => request(app).post('/api/auth/logout').set(auth(token));

let counter = 0;
const staff = (role = 'matchmaker') => {
  counter += 1;
  return createAuthedUser(User, {
    role,
    phone: `05077${String(counter).padStart(5, '0')}`,
    email: `${role}-session-${counter}@example.test`,
  });
};

beforeEach(() => {
  resetFakeFirestore();
  jest.restoreAllMocks();
});

describe('explicit sign-out ends only that session', () => {
  test('one device signs out, the other device keeps working', async () => {
    const {user} = await staff();
    const phone = await createToken(user);
    const laptop = createToken(user);

    expect((await listProfiles(phone)).status).toBe(200);
    const response = await logout(phone);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ok: true, revoked: true});

    expect((await listProfiles(phone)).status).toBe(401);
    expect((await listProfiles(laptop)).status).toBe(200);
  });

  test('a session token without a jti still works, and cannot be revoked alone', async () => {
    const {user, token} = await staff();

    const response = await logout(token);

    expect(response.status).toBe(200);
    expect(response.body.revoked).toBe(false);
    expect((await listProfiles(token)).status).toBe(200);
  });

  test('a candidate session is ended by sign-out too', async () => {
    const {user} = await staff();
    const candidate = createCandidateToken(user, '0509988776');

    expect((await listProfiles(candidate)).status).toBe(200);
    await logout(candidate);

    expect((await listProfiles(candidate)).status).toBe(401);
  });

  test('the stored record holds a hash of the jti, not the token', async () => {
    const {user} = await staff();
    const token = createToken(user);
    const payload = jwt.decode(token);

    await logout(token);

    const {getFirestore} = require('../config/firebase');
    const key = sessionRevocation.sessionKey(payload.jti);
    const stored = await getFirestore().collection(sessionRevocation.REVOKED_COLLECTION).doc(key).get();
    expect(stored.exists).toBe(true);
    expect(JSON.stringify(stored.data())).not.toContain(token);
  });
});

describe('inactive accounts', () => {
  test('a deactivated account is refused even with a valid, unrevoked session', async () => {
    const {user, token} = await staff();
    const session = createToken(user);
    user.isActive = false;
    await user.save();

    expect((await listProfiles(session)).status).toBe(401);
    expect((await listProfiles(token)).status).toBe(401);
  });
});

describe('password change', () => {
  test('sessions issued before the change are refused on every device', async () => {
    const admin = await staff('admin');
    const {user} = await staff();
    const old = jwt.sign(
      {sub: user.id, role: user.role, phone: user.phone, iat: Math.floor(Date.now() / 1000) - 60},
      process.env.JWT_SECRET,
      {expiresIn: 3600, jwtid: 'old-device'},
    );
    expect((await listProfiles(old)).status).toBe(200);

    const change = await request(app)
      .put(`/api/users/update/${user.id}`)
      .set(auth(admin.token))
      .send({password: 'Changed-Password-1'});
    expect(change.status).toBe(200);

    expect((await listProfiles(old)).status).toBe(401);
  });

  test('a session issued after the change works', async () => {
    const admin = await staff('admin');
    const {user} = await staff();

    await request(app)
      .put(`/api/users/update/${user.id}`)
      .set(auth(admin.token))
      .send({password: 'Changed-Password-2'});

    expect((await listProfiles(createToken(user))).status).toBe(200);
  });
});

describe('infrastructure failure', () => {
  test('a revocation lookup failure is answered 503, and the session is not ended', async () => {
    const {user} = await staff();
    const token = createToken(user);
    const spy = jest
      .spyOn(sessionRevocation, 'isSessionRevoked')
      .mockRejectedValueOnce(new Error('store unavailable'));

    const failed = await listProfiles(token);
    expect(failed.status).toBe(503);

    expect((await listProfiles(token)).status).toBe(200);
    expect(spy).toHaveBeenCalledTimes(2);
  });
});
