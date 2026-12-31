process.env.JWT_SECRET = 'test-jwt-secret';

const request = require('supertest');

jest.mock('../config/firebase', () => require('../testUtils/mockFirebaseConfig'));
jest.mock('../services/pushNotifications', () => ({
  notifyProfileCreated: jest.fn(async () => undefined),
}));

const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {getFirestore} = require('../config/firebase');
const {createTestApp, createAuthedUser} = require('../testUtils/testApp');
const User = require('../models/User');
const Profile = require('../models/Profile');
const Invitation = require('../models/Invitation');

const app = createTestApp('/api/profiles', require('./profiles'));
const invitationApp = createTestApp('/api/invitations', require('./invitations'));

// Makes every profile write slow, so a second request runs its duplicate check
// while the first has checked but not yet saved.
const slowCreates = () => {
  const create = Profile.create.bind(Profile);
  return jest.spyOn(Profile, 'create').mockImplementation(async data => {
    await new Promise(resolve => setTimeout(resolve, 100));
    return create(data);
  });
};

let matchmaker;
const post = body =>
  request(app)
    .post('/api/profiles')
    .set('Authorization', `Bearer ${matchmaker.token}`)
    .send(body);
const locks = async () => (await getFirestore().collection('candidateLocks').get()).size;

beforeEach(async () => {
  resetFakeFirestore();
  jest.restoreAllMocks();
  matchmaker = await createAuthedUser(User, {
    role: 'matchmaker',
    phone: '0501230000',
    email: 'lock@example.test',
  });
});

test('concurrent submissions of one candidate store it once', async () => {
  slowCreates();

  const responses = await Promise.all([
    post({fullName: 'דנה  כהן', phone: '0502223333'}),
    post({fullName: 'דנה כהן', phone: '972502223333'}),
  ]);

  expect(responses.map(response => response.status).sort()).toEqual([201, 409]);
  expect(await Profile.find({})).toHaveLength(1);
  expect(await locks()).toBe(0);
});

test('siblings on one phone may be saved at the same time', async () => {
  slowCreates();

  const responses = await Promise.all([
    post({fullName: 'א', phone: '0502223333'}),
    post({fullName: 'ב', phone: '0502223333'}),
  ]);

  expect(responses.map(response => response.status)).toEqual([201, 201]);
});

test('a failed save releases the candidate for a retry', async () => {
  jest.spyOn(Profile, 'create').mockRejectedValueOnce(new Error('store down'));
  const body = {fullName: 'ג', phone: '0502223333'};

  expect((await post(body)).status).toBe(500);
  expect(await locks()).toBe(0);
  expect((await post(body)).status).toBe(201);
});

test('a lock left by a stopped request expires', async () => {
  const body = {fullName: 'ד', phone: '0502223333'};
  const create = jest.spyOn(Profile, 'create');
  await post(body);
  const [profile] = await Profile.find({});
  await Profile.findByIdAndDelete(profile.id);
  create.mockClear();
  const {createHash} = require('crypto');
  const id = createHash('sha256').update('ד|0502223333').digest('hex');
  const ref = getFirestore().collection('candidateLocks').doc(id);

  await ref.set({token: 'gone', expiresAt: Date.now() + 60000});
  expect((await post(body)).status).toBe(409);
  await ref.set({token: 'gone', expiresAt: Date.now() - 1});
  expect((await post(body)).status).toBe(201);
});

test('an invitation claim and a matchmaker cannot both add the candidate', async () => {
  slowCreates();
  await Invitation.create({
    code: 'a'.repeat(32),
    status: 'pending',
    assignedMatchmaker: matchmaker.user.id,
    expiresAt: new Date(Date.now() + 3600000),
  });

  const responses = await Promise.all([
    post({fullName: 'ה', phone: '0502223333'}),
    request(invitationApp)
      .post('/api/invitations/claim')
      .send({code: 'a'.repeat(32), fullName: 'ה', phone: '0502223333'}),
  ]);

  expect(responses.map(response => response.status).sort()).toEqual([201, 409]);
  expect(await Profile.find({})).toHaveLength(1);
});
