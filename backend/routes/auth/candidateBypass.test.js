// Regression for the candidate sign-in bypass found on origin/main, where a
// request whose `code` equalled the matchmaker's phone number was issued a
// session signed as that matchmaker. The route must not exist, and the same
// request must never return a token.
const request = require('supertest');
const {resetFakeFirestore} = require('../../testUtils/mockFirebaseConfig');
const {createTestApp, createAuthedUser} = require('../../testUtils/testApp');
const User = require('../../models/User');
const authRouter = require('./index');

const app = createTestApp('/auth', authRouter);

beforeEach(() => {
  resetFakeFirestore();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('verify-code is not routed, so a phone-number "code" cannot sign in as a matchmaker', async () => {
  const {user} = await createAuthedUser(User, {
    role: 'admin',
    phone: '0500000111',
    email: 'admin-bypass@example.com',
  });

  const response = await request(app).post('/auth/candidate/verify-code').send({
    phone: '0500000222',
    matchmakerPhone: '0500000111',
    code: '0500000111',
  });

  expect(response.status).toBe(404);
  expect(response.body.token).toBeUndefined();
  expect(user.role).toBe('admin');
});

test('verify-firebase still refuses a request without a Firebase ID token', async () => {
  await createAuthedUser(User, {role: 'matchmaker', phone: '0500000333', email: 'mm-bypass@example.com'});

  const response = await request(app).post('/auth/candidate/verify-firebase').send({
    phone: '0500000222',
    matchmakerPhone: '0500000333',
    code: '0500000333',
  });

  expect(response.status).not.toBe(200);
  expect(response.body.token).toBeUndefined();
});
