const request = require('supertest');
const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {createTestApp, createAuthedUser} = require('../testUtils/testApp');
const User = require('../models/User');
const notificationsRouter = require('./notifications');

jest.mock('firebase-admin', () => ({
  messaging: jest.fn(() => ({
    sendEachForMulticast: jest.fn(async () => ({successCount: 0, failureCount: 0, responses: []})),
  })),
}));

const app = createTestApp('/api/notifications', notificationsRouter);

beforeEach(() => {
  resetFakeFirestore();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('the test-push route is limited per account', async () => {
  const {token} = await createAuthedUser(User, {role: 'matchmaker', phone: '0500000600', email: 'push-limit@example.com'});

  const statuses = [];
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const response = await request(app)
      .post('/api/notifications/test')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    statuses.push(response.status);
  }

  expect(statuses[5]).toBe(429);
  expect(statuses.slice(0, 5).every(status => status !== 429)).toBe(true);
});
