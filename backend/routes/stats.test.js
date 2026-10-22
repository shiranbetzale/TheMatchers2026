const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {createTestApp, createAuthedUser} = require('../testUtils/testApp');

const request = require('supertest');
const User = require('../models/User');
const Profile = require('../models/Profile');
const statsRouter = require('./stats');

const app = createTestApp('/api/stats', statsRouter);

beforeEach(() => {
  resetFakeFirestore();
});

describe('GET /api/stats', () => {
  test('requires the admin role', async () => {
    const {token} = await createAuthedUser(User, {role: 'matchmaker'});
    const response = await request(app)
      .get('/api/stats')
      .set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(403);
  });

  test('aggregates profile, user, and meeting counts', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});
    await User.create({
      fullName: 'שדכנית',
      phone: '0500000100',
      email: 'matchmaker-stats@example.com',
      role: 'matchmaker',
      isActive: true,
    });
    await User.create({
      fullName: 'לא פעיל',
      phone: '0500000101',
      email: 'inactive-stats@example.com',
      role: 'matchmaker',
      isActive: false,
    });
    await Profile.create({
      fullName: 'פעיל',
      phone: '0500000102',
      status: 'active',
      meetingStatus: 'busy',
    });
    await Profile.create({
      fullName: 'מאורס',
      phone: '0500000103',
      status: 'archived',
      relationshipStatus: 'engaged',
    });

    const response = await request(app)
      .get('/api/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.stats.profiles).toMatchObject({
      total: 2,
      active: 1,
      archived: 1,
      engaged: 1,
      married: 0,
    });
    expect(response.body.stats.users.total).toBeGreaterThanOrEqual(3);
    expect(response.body.stats.meetings).toMatchObject({busy: 1});
  });
});
