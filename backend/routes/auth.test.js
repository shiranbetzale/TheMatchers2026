const crypto = require('crypto');

const {resetFakeFirestore, fakeAdminAuth} = require('../testUtils/mockFirebaseConfig');
const {createTestApp} = require('../testUtils/testApp');

const request = require('supertest');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const authRouter = require('./auth');

const app = createTestApp('/auth', authRouter);

const BOOTSTRAP = 'bootstrap-secret-for-tests';
const BOOTSTRAP_HEADER = 'X-Admin-Bootstrap-Token';

const originalBootstrap = process.env.ADMIN_BOOTSTRAP_TOKEN;

beforeEach(() => {
  resetFakeFirestore();
  jest.clearAllMocks();
  process.env.ADMIN_BOOTSTRAP_TOKEN = BOOTSTRAP;
});

afterAll(() => {
  if (originalBootstrap === undefined) {
    delete process.env.ADMIN_BOOTSTRAP_TOKEN;
  } else {
    process.env.ADMIN_BOOTSTRAP_TOKEN = originalBootstrap;
  }
});

const ADMIN_BODY = {
  fullName: 'מנהל ראשי',
  phone: '0500000002',
  email: 'admin@example.com',
  password: 'adminpass',
};

const bootstrapAdmin = (body = ADMIN_BODY) =>
  request(app)
    .post('/auth/register-admin')
    .set(BOOTSTRAP_HEADER, BOOTSTRAP)
    .send(body);

async function createMatchmaker(overrides = {}) {
  const user = new User({
    fullName: 'שדכנית בדיקה',
    phone: '0500000001',
    email: 'matchmaker@example.com',
    role: 'matchmaker',
    isActive: true,
    ...overrides,
  });
  await user.setPassword(overrides.password || 'secret123');
  await user.save();
  return user;
}

describe('POST /auth/register-admin (H1 bootstrap)', () => {
  test('does not exist unless ADMIN_BOOTSTRAP_TOKEN is configured', async () => {
    delete process.env.ADMIN_BOOTSTRAP_TOKEN;

    const response = await bootstrapAdmin();

    expect(response.status).toBe(404);
    expect(await User.find({})).toHaveLength(0);
  });

  test('refuses a request without the bootstrap token, and creates nothing', async () => {
    const missing = await request(app).post('/auth/register-admin').send(ADMIN_BODY);
    const wrong = await request(app)
      .post('/auth/register-admin')
      .set(BOOTSTRAP_HEADER, 'not-the-secret')
      .send(ADMIN_BODY);

    expect(missing.status).toBe(403);
    expect(wrong.status).toBe(403);
    expect(await User.find({})).toHaveLength(0);
  });

  test('creates the first admin with the bootstrap token', async () => {
    const response = await bootstrapAdmin();

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({role: 'admin'});
    expect(response.body.token).toBeTruthy();
    expect(response.body.expiresAt).toBeGreaterThan(Date.now());
  });

  test('refuses a second admin bootstrap once an admin exists', async () => {
    await bootstrapAdmin();

    const second = await bootstrapAdmin({
      ...ADMIN_BODY,
      phone: '0500000003',
      email: 'admin2@example.com',
    });

    expect(second.status).toBe(403);
    expect(second.body.error).toBe('admin_exists');
  });

  test('concurrent bootstrap requests create exactly one admin', async () => {
    const results = await Promise.all([
      bootstrapAdmin({...ADMIN_BODY, phone: '0500000010', email: 'a@example.com'}),
      bootstrapAdmin({...ADMIN_BODY, phone: '0500000011', email: 'b@example.com'}),
      bootstrapAdmin({...ADMIN_BODY, phone: '0500000012', email: 'c@example.com'}),
    ]);

    expect(results.filter(result => result.status === 201)).toHaveLength(1);
    expect(results.filter(result => result.status === 403)).toHaveLength(2);
    expect((await User.find({role: 'admin'})).length).toBe(1);
  });

  test('releases the bootstrap lock when the admin is not created, so a retry can succeed', async () => {
    await createMatchmaker({phone: '0500000002', email: 'taken@example.com'});

    const conflict = await bootstrapAdmin();
    expect(conflict.status).toBe(409);

    const retry = await bootstrapAdmin({...ADMIN_BODY, phone: '0500000004', email: 'new@example.com'});
    expect(retry.status).toBe(201);
  });

  test('rejects a weak password', async () => {
    const response = await bootstrapAdmin({...ADMIN_BODY, password: '123'});

    expect(response.status).toBe(400);
  });
});

describe('POST /auth/login (H5/M6)', () => {
  test('logs in with the correct phone and password, and returns the token expiry', async () => {
    await createMatchmaker();

    const response = await request(app).post('/auth/login').send({
      phone: '0500000001',
      password: 'secret123',
    });

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({role: 'matchmaker'});
    expect(jwt.decode(response.body.token)).toMatchObject({role: 'matchmaker'});
    const sevenDays = 7 * 24 * 60 * 60 * 1000;
    expect(response.body.expiresAt - Date.now()).toBeGreaterThan(sevenDays - 60 * 1000);
    expect(response.body.expiresAt - Date.now()).toBeLessThanOrEqual(sevenDays);
  });

  test('gives the same generic answer for a wrong password, an unknown phone and a deactivated user', async () => {
    await createMatchmaker();
    await createMatchmaker({phone: '0500000005', email: 'off@example.com', isActive: false});

    const wrongPassword = await request(app).post('/auth/login').send({
      phone: '0500000001',
      password: 'wrong-password',
    });
    const unknown = await request(app).post('/auth/login').send({
      phone: '0500000099',
      password: 'whatever',
    });
    const inactive = await request(app).post('/auth/login').send({
      phone: '0500000005',
      password: 'secret123',
    });

    for (const response of [wrongPassword, unknown, inactive]) {
      expect(response.status).toBe(401);
      // The test app mirrors the error code only. The message and request id
      // are covered by errorHandler.test.js.
      expect(response.body).toEqual({error: 'invalid_credentials'});
    }
  });

  test('upgrades a legacy password hash after a successful sign-in', async () => {
    const salt = crypto.randomBytes(16).toString('hex');
    const legacyHash = crypto.pbkdf2Sync('secret123', salt, 10000, 64, 'sha512').toString('hex');
    const user = new User({
      fullName: 'ישן',
      phone: '0500000007',
      email: 'legacy@example.com',
      role: 'matchmaker',
      isActive: true,
      passwordHash: `${salt}:${legacyHash}`,
    });
    await user.save();

    const response = await request(app).post('/auth/login').send({
      phone: '0500000007',
      password: 'secret123',
    });

    expect(response.status).toBe(200);
    const stored = await User.findById(user.id);
    expect(stored.passwordHash).toMatch(/^pbkdf2-sha512\$210000\$/);

    const again = await request(app).post('/auth/login').send({
      phone: '0500000007',
      password: 'secret123',
    });
    expect(again.status).toBe(200);
  });

  test('a legacy hash with the wrong password is not upgraded', async () => {
    const salt = crypto.randomBytes(16).toString('hex');
    const legacyHash = crypto.pbkdf2Sync('secret123', salt, 10000, 64, 'sha512').toString('hex');
    const legacy = `${salt}:${legacyHash}`;
    const user = new User({
      fullName: 'ישן',
      phone: '0500000008',
      email: 'legacy2@example.com',
      role: 'matchmaker',
      isActive: true,
      passwordHash: legacy,
    });
    await user.save();

    await request(app).post('/auth/login').send({phone: '0500000008', password: 'nope'});

    expect((await User.findById(user.id)).passwordHash).toBe(legacy);
  });

  test('blocks further attempts on a phone after too many failures, even with the right password', async () => {
    await createMatchmaker();

    for (let attempt = 0; attempt < 10; attempt += 1) {
      await request(app).post('/auth/login').send({phone: '0500000001', password: 'wrong'});
    }

    const blocked = await request(app).post('/auth/login').send({
      phone: '0500000001',
      password: 'secret123',
    });

    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toBe('rate_limited');
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
  });

  test('answers 503, not 401, when the user store cannot be read', async () => {
    const User2 = require('../models/User');
    const spy = jest.spyOn(User2, 'find').mockRejectedValueOnce(new Error('store down'));

    const response = await request(app).post('/auth/login').send({
      phone: '0500000001',
      password: 'secret123',
    });

    expect(response.status).toBe(503);
    expect(response.body.error).toBe('temporarily_unavailable');
    spy.mockRestore();
  });
});

describe('POST /auth/candidate/send-code (H5 enumeration)', () => {
  test('answers the same way for a real matchmaker and an unknown number', async () => {
    await createMatchmaker();

    const real = await request(app).post('/auth/candidate/send-code').send({
      phone: '0500000010',
      matchmakerPhone: '0500000001',
    });
    const unknown = await request(app).post('/auth/candidate/send-code').send({
      phone: '0500000010',
      matchmakerPhone: '0500000099',
    });

    expect(real.status).toBe(200);
    expect(unknown.status).toBe(200);
    expect(unknown.body).toEqual(real.body);
  });

  test('is rate limited per phone number', async () => {
    const body = {phone: '0500000010', matchmakerPhone: '0500000001'};

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await request(app).post('/auth/candidate/send-code').send(body);
    }

    const sixth = await request(app).post('/auth/candidate/send-code').send(body);
    expect(sixth.status).toBe(429);
  });

  test('does not log phone numbers or matchmaker details', async () => {
    await createMatchmaker();
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    await request(app).post('/auth/candidate/send-code').send({
      phone: '0500000010',
      matchmakerPhone: '0500000001',
    });

    const logged = JSON.stringify([...logSpy.mock.calls, ...warnSpy.mock.calls]);
    expect(logged).not.toMatch(/0500000010|0500000001/);
    logSpy.mockRestore();
    warnSpy.mockRestore();
  });
});

describe('removed voice endpoints (H5)', () => {
  test('send-voice-code and verify-voice-code no longer exist', async () => {
    await createMatchmaker();

    const send = await request(app).post('/auth/candidate/send-voice-code').send({
      phone: '0500000010',
      matchmakerPhone: '0500000001',
    });
    const verify = await request(app).post('/auth/candidate/verify-voice-code').send({
      phone: '0500000010',
      matchmakerPhone: '0500000001',
      code: '123456',
    });

    expect(send.status).toBe(404);
    expect(verify.status).toBe(404);
  });
});

describe('POST /auth/candidate/verify-firebase (H2/H5)', () => {
  const verifyBody = (overrides = {}) => ({
    phone: '0500000010',
    matchmakerPhone: '0500000001',
    firebaseIdToken: 'valid-firebase-token',
    ...overrides,
  });

  test('issues a candidate token with an expiry when the firebase phone matches', async () => {
    await createMatchmaker();
    fakeAdminAuth.verifyIdToken.mockResolvedValueOnce({phone_number: '+972500000010'});

    const response = await request(app).post('/auth/candidate/verify-firebase').send(verifyBody());

    expect(response.status).toBe(200);
    expect(response.body.nextScreen).toBe('ChildrenScreen');
    expect(response.body.expiresAt).toBeGreaterThan(Date.now());
  });

  test('a phone mismatch, an inactive matchmaker and an unknown matchmaker all get the same generic 401', async () => {
    await createMatchmaker();
    await createMatchmaker({phone: '0500000009', email: 'inactive@example.com', isActive: false});

    fakeAdminAuth.verifyIdToken.mockResolvedValueOnce({phone_number: '+972500000099'});
    const mismatch = await request(app).post('/auth/candidate/verify-firebase').send(verifyBody());

    fakeAdminAuth.verifyIdToken.mockResolvedValueOnce({phone_number: '+972500000010'});
    const inactive = await request(app)
      .post('/auth/candidate/verify-firebase')
      .send(verifyBody({matchmakerPhone: '0500000009'}));

    fakeAdminAuth.verifyIdToken.mockResolvedValueOnce({phone_number: '+972500000010'});
    const unknown = await request(app)
      .post('/auth/candidate/verify-firebase')
      .send(verifyBody({matchmakerPhone: '0500000099'}));

    for (const response of [mismatch, inactive, unknown]) {
      expect(response.status).toBe(401);
      expect(response.body.error).toBe('invalid_credentials');
    }
  });

  test('an expired or invalid firebase token is a 401 and does not reveal the token', async () => {
    await createMatchmaker();
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const invalid = Object.assign(new Error('Firebase ID token has expired'), {
      code: 'auth/id-token-expired',
    });
    fakeAdminAuth.verifyIdToken.mockRejectedValueOnce(invalid);

    const response = await request(app)
      .post('/auth/candidate/verify-firebase')
      .send(verifyBody({firebaseIdToken: 'garbage-token-value'}));

    expect(response.status).toBe(401);
    expect(JSON.stringify(warnSpy.mock.calls)).not.toContain('garbage-token-value');
    warnSpy.mockRestore();
  });

  test('a failure of the firebase service is a 503, not a rejected credential', async () => {
    await createMatchmaker();
    fakeAdminAuth.verifyIdToken.mockRejectedValueOnce(new Error('network unreachable'));

    const response = await request(app).post('/auth/candidate/verify-firebase').send(verifyBody());

    expect(response.status).toBe(503);
    expect(response.body.error).toBe('temporarily_unavailable');
  });
});
