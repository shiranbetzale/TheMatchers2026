const jwt = require('jsonwebtoken');
const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {requireAuth} = require('./auth');
const User = require('../models/User');

beforeEach(() => {
  resetFakeFirestore();
});

function createReqRes(headers = {}) {
  const req = {headers};
  const res = {
    statusCode: 200,
    body: undefined,
    locals: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return {req, res};
}

async function createUser(overrides = {}) {
  const user = new User({
    fullName: 'Auth Test',
    phone: '0500000001',
    email: 'auth-test@example.com',
    role: 'matchmaker',
    isActive: true,
    ...overrides,
  });
  await user.save();
  return user;
}

function signToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, {expiresIn: '1h'});
}

describe('requireAuth middleware', () => {
  test('rejects requests without an authorization header', async () => {
    const {req, res} = createReqRes();
    const next = jest.fn();

    await requireAuth()(req, res, next);

    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  test('rejects a malformed authorization header', async () => {
    const {req, res} = createReqRes({authorization: 'Token abc'});
    const next = jest.fn();

    await requireAuth()(req, res, next);

    expect(res.statusCode).toBe(401);
  });

  test('rejects an invalid/garbage token', async () => {
    const {req, res} = createReqRes({authorization: 'Bearer not-a-real-token'});
    const next = jest.fn();

    await requireAuth()(req, res, next);

    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  test('rejects a token for a user that no longer exists', async () => {
    const token = signToken({sub: 'missing-user-id', role: 'admin'});
    const {req, res} = createReqRes({authorization: `Bearer ${token}`});
    const next = jest.fn();

    await requireAuth()(req, res, next);

    expect(res.statusCode).toBe(401);
  });

  test('rejects a token for a deactivated user', async () => {
    const user = await createUser({isActive: false});
    const token = signToken({sub: user.id, role: user.role});
    const {req, res} = createReqRes({authorization: `Bearer ${token}`});
    const next = jest.fn();

    await requireAuth()(req, res, next);

    expect(res.statusCode).toBe(401);
  });

  test('rejects a role that is not in the allowed list', async () => {
    const user = await createUser({role: 'matchmaker'});
    const token = signToken({sub: user.id, role: user.role});
    const {req, res} = createReqRes({authorization: `Bearer ${token}`});
    const next = jest.fn();

    await requireAuth(['admin'])(req, res, next);

    expect(res.statusCode).toBe(403);
    expect(next).not.toHaveBeenCalled();
  });

  test('calls next() and attaches req.user for a valid token and allowed role', async () => {
    const user = await createUser({role: 'admin'});
    const token = signToken({sub: user.id, role: user.role});
    const {req, res} = createReqRes({authorization: `Bearer ${token}`});
    const next = jest.fn();

    await requireAuth(['admin'])(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user).toMatchObject({phone: '0500000001', role: 'admin'});
  });

  test('allows any role when no roles are specified', async () => {
    const user = await createUser({role: 'user'});
    const token = signToken({sub: user.id, role: user.role});
    const {req, res} = createReqRes({authorization: `Bearer ${token}`});
    const next = jest.fn();

    await requireAuth()(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
  });
});
