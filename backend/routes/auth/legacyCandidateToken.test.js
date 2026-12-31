process.env.JWT_SECRET = 'test-jwt-secret';

const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../../config/firebase', () => require('../../testUtils/mockFirebaseConfig'));

const {resetFakeFirestore} = require('../../testUtils/mockFirebaseConfig');
const {
  createTestApp,
  createAuthedUser,
  createCandidateSession,
} = require('../../testUtils/testApp');
const User = require('../../models/User');
const Profile = require('../../models/Profile');
const profilesRouter = require('../profiles');

const app = createTestApp('/api/profiles', profilesRouter);
const victimPhone = '0509999999';

const setup = async () => {
  const matchmaker = await createAuthedUser(User, {
    role: 'matchmaker',
    phone: '0501110001',
    email: 'm@example.test',
  });
  const profile = await Profile.create({
    fullName: 'ילד',
    phone: victimPhone,
    ownerUserId: `candidate-${victimPhone}`,
    assignedMatchmaker: matchmaker.user.id,
    status: 'active',
  });
  return {matchmaker, profile};
};

// The shape the previous server signed: no jti.
const oldServerToken = matchmaker =>
  jwt.sign(
    {
      sub: matchmaker.user.id,
      role: 'user',
      phone: victimPhone,
      matchmakerPhone: matchmaker.user.phone,
    },
    process.env.JWT_SECRET,
    {expiresIn: '7d'},
  );

describe('candidate tokens from the previous server', () => {
  beforeEach(() => resetFakeFirestore());

  test.each([
    ['list', agent => agent.get('/api/profiles')],
    ['detail', (agent, id) => agent.get(`/api/profiles/${id}`)],
    ['edit', (agent, id) => agent.put(`/api/profiles/${id}`).send({city: 'x'})],
    ['create', agent => agent.post('/api/profiles').send({fullName: 'x', phone: victimPhone})],
  ])('are refused on %s', async (_name, call) => {
    const {matchmaker, profile} = await setup();

    const response = await call(request(app), profile.id).set(
      'Authorization',
      `Bearer ${oldServerToken(matchmaker)}`,
    );

    expect(response.status).toBe(401);
    expect(await Profile.find({})).toHaveLength(1);
  });

  test('a session from the verified sign-in still works', async () => {
    const {matchmaker} = await setup();
    const candidate = await createCandidateSession(User, {
      matchmaker,
      phone: victimPhone,
    });

    const response = await request(app)
      .get('/api/profiles')
      .set('Authorization', `Bearer ${candidate.token}`);

    expect(response.status).toBe(200);
    expect(response.body.profiles).toHaveLength(1);
  });
});
