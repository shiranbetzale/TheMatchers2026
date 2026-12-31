const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {createTestApp, createAuthedUser} = require('../testUtils/testApp');

jest.mock('../services/pushNotifications', () => ({
  notifyProfileCreated: jest.fn(async () => ({successCount: 1, failureCount: 0})),
  notifyProfileRelationshipStatus: jest.fn(async () => ({successCount: 1, failureCount: 0})),
}));

const request = require('supertest');
const User = require('../models/User');
const Profile = require('../models/Profile');
const profilesRouter = require('./profiles');

const app = createTestApp('/api/profiles', profilesRouter);
const auth = token => ({Authorization: `Bearer ${token}`});

let counter = 0;
const nextPhone = () => `05077${String(++counter).padStart(5, '0')}`;

beforeEach(() => {
  resetFakeFirestore();
  jest.clearAllMocks();
});

// Legacy profiles have no owner until an admin assigns one.
const legacyProfile = () =>
  Profile.create({
    fullName: 'ישנה',
    phone: '0503888888',
    gender: 'female',
    status: 'active',
    relationshipStatus: '',
    ownerUserId: '',
    assignedMatchmaker: '',
  });

describe('PUT /api/profiles/:id/owner (admin only)', () => {
  test('an admin assigns an active account holder as the owner', async () => {
    const admin = await createAuthedUser(User, {role: 'admin', phone: nextPhone(), email: `a${counter}@example.test`});
    const holder = await createAuthedUser(User, {role: 'user', phone: nextPhone(), email: `h${counter}@example.test`});
    const profile = await legacyProfile();

    const response = await request(app)
      .put(`/api/profiles/${profile.id}/owner`)
      .set(auth(admin.token))
      .send({ownerUserId: holder.user.id});

    expect(response.status).toBe(200);
    expect((await Profile.findById(profile.id)).ownerUserId).toBe(String(holder.user.id));
  });

  test('an account holder cannot assign ownership', async () => {
    const holder = await createAuthedUser(User, {role: 'user', phone: nextPhone(), email: `h${counter}@example.test`});
    const profile = await legacyProfile();

    const response = await request(app)
      .put(`/api/profiles/${profile.id}/owner`)
      .set(auth(holder.token))
      .send({ownerUserId: holder.user.id});

    expect(response.status).toBe(403);
    expect((await Profile.findById(profile.id)).ownerUserId).toBe('');
  });

  test('a matchmaker cannot be made the owner of a profile', async () => {
    const admin = await createAuthedUser(User, {role: 'admin', phone: nextPhone(), email: `a${counter}@example.test`});
    const matchmaker = await createAuthedUser(User, {role: 'matchmaker', phone: nextPhone(), email: `m${counter}@example.test`});
    const profile = await legacyProfile();

    const response = await request(app)
      .put(`/api/profiles/${profile.id}/owner`)
      .set(auth(admin.token))
      .send({ownerUserId: matchmaker.user.id});

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('invalid_owner');
    expect((await Profile.findById(profile.id)).ownerUserId).toBe('');
  });
});
