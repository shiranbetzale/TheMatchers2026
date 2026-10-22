const {resetFakeFirestore, fakeAdminAuth} = require('../testUtils/mockFirebaseConfig');
const {createTestApp} = require('../testUtils/testApp');

const request = require('supertest');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const authRouter = require('./auth');

const app = createTestApp('/auth', authRouter);

beforeEach(() => {
  resetFakeFirestore();
  jest.clearAllMocks();
  delete process.env.STORE_REVIEW_PHONE;
  delete process.env.STORE_REVIEW_CANDIDATE_PHONE;
  delete process.env.STORE_REVIEW_CANDIDATE_CODE;
});

async function createMatchmaker(overrides = {}) {
  const user = new User({
    fullName: 'שדכנית בדיקה',
    phone: '0500000001',
    email: 'matchmaker@example.com',
    role: 'matchmaker',
    isActive: true,
    ...overrides,
  });
  user.setPassword(overrides.password || 'secret123');
  await user.save();
  return user;
}

describe('POST /auth/register-admin', () => {
  test('creates the first admin when none exists', async () => {
    const response = await request(app).post('/auth/register-admin').send({
      fullName: 'מנהל ראשי',
      phone: '0500000002',
      email: 'admin@example.com',
      password: 'adminpass',
    });

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({role: 'admin'});
    expect(response.body.token).toBeTruthy();
  });

  test('rejects a second admin bootstrap attempt', async () => {
    await request(app).post('/auth/register-admin').send({
      fullName: 'מנהל ראשי',
      phone: '0500000002',
      email: 'admin@example.com',
      password: 'adminpass',
    });

    const second = await request(app).post('/auth/register-admin').send({
      fullName: 'מנהל שני',
      phone: '0500000003',
      email: 'admin2@example.com',
      password: 'adminpass',
    });

    expect(second.status).toBe(403);
  });

  test('rejects a weak password', async () => {
    const response = await request(app).post('/auth/register-admin').send({
      fullName: 'מנהל ראשי',
      phone: '0500000002',
      email: 'admin@example.com',
      password: '123',
    });

    expect(response.status).toBe(400);
  });
});

describe('POST /auth/login', () => {
  test('logs in with the correct phone and password', async () => {
    await createMatchmaker();

    const response = await request(app).post('/auth/login').send({
      phone: '0500000001',
      password: 'secret123',
    });

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({role: 'matchmaker'});
    const decoded = jwt.decode(response.body.token);
    expect(decoded).toMatchObject({role: 'matchmaker'});
  });

  test('rejects an incorrect password', async () => {
    await createMatchmaker();

    const response = await request(app).post('/auth/login').send({
      phone: '0500000001',
      password: 'wrong-password',
    });

    expect(response.status).toBe(401);
  });

  test('rejects a phone number that does not exist', async () => {
    const response = await request(app).post('/auth/login').send({
      phone: '0500000099',
      password: 'whatever',
    });

    expect(response.status).toBe(401);
  });

  test('rejects a deactivated user', async () => {
    await createMatchmaker({isActive: false});

    const response = await request(app).post('/auth/login').send({
      phone: '0500000001',
      password: 'secret123',
    });

    expect(response.status).toBe(403);
  });
});

describe('POST /auth/candidate/send-code', () => {
  test('accepts a candidate when the matchmaker phone is valid', async () => {
    await createMatchmaker();

    const response = await request(app).post('/auth/candidate/send-code').send({
      phone: '0500000010',
      matchmakerPhone: '0500000001',
    });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ok: true, channel: 'firebase'});
  });

  test('rejects when the matchmaker phone does not belong to an active matchmaker', async () => {
    const response = await request(app).post('/auth/candidate/send-code').send({
      phone: '0500000010',
      matchmakerPhone: '0500000099',
    });

    expect(response.status).toBe(404);
  });
});

describe('POST /auth/candidate/verify-code', () => {
  test('accepts the candidate code when it matches the matchmaker phone', async () => {
    await createMatchmaker();

    const response = await request(app).post('/auth/candidate/verify-code').send({
      phone: '0500000010',
      matchmakerPhone: '0500000001',
      code: '0500000001',
    });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({nextScreen: 'Wizard'});
    const decoded = jwt.decode(response.body.token);
    expect(decoded).toMatchObject({role: 'user', matchmakerPhone: '0500000001'});
  });

  test('rejects a wrong verification code', async () => {
    await createMatchmaker();

    const response = await request(app).post('/auth/candidate/verify-code').send({
      phone: '0500000010',
      matchmakerPhone: '0500000001',
      code: '0000000000',
    });

    expect(response.status).toBe(401);
  });

  test('accepts the store-review bypass code even when it does not match the matchmaker phone', async () => {
    process.env.STORE_REVIEW_PHONE = '0500000099';
    process.env.STORE_REVIEW_CANDIDATE_PHONE = '0500000099';
    process.env.STORE_REVIEW_CANDIDATE_CODE = '123456';
    await createMatchmaker({phone: '0500000099'});

    const response = await request(app).post('/auth/candidate/verify-code').send({
      phone: '0500000099',
      matchmakerPhone: '0500000099',
      code: '123456',
    });

    expect(response.status).toBe(200);
  });
});

describe('POST /auth/candidate/verify-firebase', () => {
  test('issues a candidate token when the firebase phone matches', async () => {
    await createMatchmaker();
    fakeAdminAuth.verifyIdToken.mockResolvedValueOnce({
      phone_number: '+972500000010',
    });

    const response = await request(app)
      .post('/auth/candidate/verify-firebase')
      .send({
        phone: '0500000010',
        matchmakerPhone: '0500000001',
        firebaseIdToken: 'valid-firebase-token',
      });

    expect(response.status).toBe(200);
    expect(response.body.nextScreen).toBe('Wizard');
  });

  test('rejects when the firebase-verified phone does not match the submitted phone', async () => {
    await createMatchmaker();
    fakeAdminAuth.verifyIdToken.mockResolvedValueOnce({
      phone_number: '+972500000099',
    });

    const response = await request(app)
      .post('/auth/candidate/verify-firebase')
      .send({
        phone: '0500000010',
        matchmakerPhone: '0500000001',
        firebaseIdToken: 'valid-firebase-token',
      });

    expect(response.status).toBe(401);
  });

  test('rejects an invalid firebase token', async () => {
    await createMatchmaker();
    fakeAdminAuth.verifyIdToken.mockRejectedValueOnce(new Error('bad token'));

    const response = await request(app)
      .post('/auth/candidate/verify-firebase')
      .send({
        phone: '0500000010',
        matchmakerPhone: '0500000001',
        firebaseIdToken: 'garbage',
      });

    expect(response.status).toBe(401);
  });
});
