const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {createTestApp, createAuthedUser} = require('../testUtils/testApp');

const request = require('supertest');
const User = require('../models/User');
const logsRouter = require('./logs');
const {addLog} = require('../services/logStore');

const app = createTestApp('/api/logs', logsRouter);

beforeEach(() => {
  resetFakeFirestore();
});

describe('GET /api/logs', () => {
  test('requires the admin role', async () => {
    const {token} = await createAuthedUser(User, {role: 'matchmaker'});
    const response = await request(app)
      .get('/api/logs')
      .set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(403);
  });

  test('returns the in-memory request log for an admin', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});
    addLog({action: 'TEST action', message: 'hello'});

    const response = await request(app)
      .get('/api/logs')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.logs)).toBe(true);
    expect(response.body.logs.some(log => log.action === 'TEST action')).toBe(true);
  });
});
