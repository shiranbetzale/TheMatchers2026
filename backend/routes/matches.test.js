const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {createTestApp, createAuthedUser} = require('../testUtils/testApp');

jest.mock('../services/pushNotifications', () => ({
  notifyRelationshipStatus: jest.fn(async () => ({successCount: 1, failureCount: 0})),
}));

const request = require('supertest');
const User = require('../models/User');
const Profile = require('../models/Profile');
const Match = require('../models/Match');
const matchesRouter = require('./matches');
const {notifyRelationshipStatus} = require('../services/pushNotifications');

const app = createTestApp('/api/matches', matchesRouter);

const candidate = (fullName, phone, gender, extra = {}) => ({
  fullName,
  phone,
  gender,
  status: 'active',
  ...extra,
});

beforeEach(() => {
  resetFakeFirestore();
  jest.clearAllMocks();
});

describe('PUT /api/matches/tracking', () => {
  test('creates a new tracking record and marks it as offered', async () => {
    const {token, user} = await createAuthedUser(User, {role: 'matchmaker'});
    const candidateProfile = await Profile.create({
      ...candidate('חתן', '0500000060', 'male'),
      assignedMatchmaker: user.id,
    });
    const matchWithProfile = await Profile.create(candidate('כלה', '0500000061', 'female'));

    const response = await request(app)
      .put('/api/matches/tracking')
      .set('Authorization', `Bearer ${token}`)
      .send({
        candidateId: candidateProfile.id,
        matchWithId: matchWithProfile.id,
        offered: true,
      });

    expect(response.status).toBe(200);
    expect(response.body.match).toMatchObject({
      candidate: candidateProfile.id,
      matchWith: matchWithProfile.id,
      offered: true,
    });
  });

  test('rejects when candidateId equals matchWithId', async () => {
    const {token} = await createAuthedUser(User, {role: 'matchmaker'});

    const response = await request(app)
      .put('/api/matches/tracking')
      .set('Authorization', `Bearer ${token}`)
      .send({candidateId: 'same', matchWithId: 'same'});

    expect(response.status).toBe(400);
  });

  test('rejects a matchmaker tracking a candidate they do not own', async () => {
    const {token} = await createAuthedUser(User, {role: 'matchmaker'});
    const candidateProfile = await Profile.create({
      ...candidate('לא שלי', '0500000062', 'male'),
      assignedMatchmaker: 'someone-else',
    });
    const matchWithProfile = await Profile.create(candidate('כלה', '0500000063', 'female'));

    const response = await request(app)
      .put('/api/matches/tracking')
      .set('Authorization', `Bearer ${token}`)
      .send({candidateId: candidateProfile.id, matchWithId: matchWithProfile.id});

    expect(response.status).toBe(403);
  });

  test('setting meetingStatus to busy stores the meeting details', async () => {
    const {token, user} = await createAuthedUser(User, {role: 'matchmaker'});
    const candidateProfile = await Profile.create({
      ...candidate('חתן', '0500000064', 'male'),
      assignedMatchmaker: user.id,
    });
    const matchWithProfile = await Profile.create(candidate('כלה', '0500000065', 'female'));

    const response = await request(app)
      .put('/api/matches/tracking')
      .set('Authorization', `Bearer ${token}`)
      .send({
        candidateId: candidateProfile.id,
        matchWithId: matchWithProfile.id,
        meetingStatus: 'busy',
        meetingDate: '2026-01-01',
        meetingTime: '18:00',
        meetingLocation: 'קפה בתל אביב',
      });

    expect(response.status).toBe(200);
    expect(response.body.match).toMatchObject({
      meetingStatus: 'busy',
      meetingDate: '2026-01-01',
      meetingTime: '18:00',
      meetingLocation: 'קפה בתל אביב',
    });
  });
});

describe('POST /api/matches', () => {
  const pairRecordsFor = async (a, b) => {
    const all = await Match.find({});
    return all.filter(
      record =>
        (String(record.candidate) === String(a) && String(record.matchWith) === String(b)) ||
        (String(record.candidate) === String(b) && String(record.matchWith) === String(a)),
    );
  };

  const setup = async () => {
    const {token, user} = await createAuthedUser(User, {role: 'matchmaker'});
    const a = await Profile.create({...candidate('מועמד א', '0500000070', 'male'), assignedMatchmaker: user.id});
    const b = await Profile.create({...candidate('מועמדת ב', '0500000071', 'female'), assignedMatchmaker: user.id});
    return {token, a, b};
  };

  test('creates one match record for a pair', async () => {
    const {token, a, b} = await setup();

    const response = await request(app)
      .post('/api/matches')
      .set('Authorization', `Bearer ${token}`)
      .send({candidateId: a.id, matchWithId: b.id});

    expect(response.status).toBe(201);
    expect(response.body.match).toMatchObject({candidate: a.id, matchWith: b.id});
    expect(await pairRecordsFor(a.id, b.id)).toHaveLength(1);
  });

  test('refuses a second match for the same pair, named in either order, with 409', async () => {
    const {token, a, b} = await setup();
    await request(app)
      .post('/api/matches')
      .set('Authorization', `Bearer ${token}`)
      .send({candidateId: a.id, matchWithId: b.id})
      .expect(201);

    const response = await request(app)
      .post('/api/matches')
      .set('Authorization', `Bearer ${token}`)
      .send({candidateId: b.id, matchWithId: a.id});

    expect(response.status).toBe(409);
    expect(response.body.error).toBe('match_exists');
    expect(await pairRecordsFor(a.id, b.id)).toHaveLength(1);
  });

  test('refuses a match when the pair was already tracked', async () => {
    const {token, a, b} = await setup();
    await request(app)
      .put('/api/matches/tracking')
      .set('Authorization', `Bearer ${token}`)
      .send({candidateId: a.id, matchWithId: b.id, offered: true})
      .expect(200);

    const response = await request(app)
      .post('/api/matches')
      .set('Authorization', `Bearer ${token}`)
      .send({candidateId: a.id, matchWithId: b.id});

    expect(response.status).toBe(409);
    expect(await pairRecordsFor(a.id, b.id)).toHaveLength(1);
  });

  test('concurrent matches for one pair: one 201, one 409, one record', async () => {
    const {token, a, b} = await setup();

    const responses = await Promise.all([
      request(app).post('/api/matches').set('Authorization', `Bearer ${token}`)
        .send({candidateId: a.id, matchWithId: b.id}),
      request(app).post('/api/matches').set('Authorization', `Bearer ${token}`)
        .send({candidateId: b.id, matchWithId: a.id}),
    ]);

    expect(responses.map(response => response.status).sort()).toEqual([201, 409]);
    expect(await pairRecordsFor(a.id, b.id)).toHaveLength(1);
  });
});

describe('GET /api/matches', () => {
  test('a non-admin only sees matches they own', async () => {
    const {token: tokenA, user: userA} = await createAuthedUser(User, {
      role: 'matchmaker',
      phone: '0500000070',
      email: 'owner-a@example.com',
    });
    const {token: tokenB, user: userB} = await createAuthedUser(User, {
      role: 'matchmaker',
      phone: '0500000071',
      email: 'owner-b@example.com',
    });
    const male = await Profile.create({
      ...candidate('חתן א', '0500000072', 'male'),
      assignedMatchmaker: userA.id,
    });
    const female = await Profile.create(candidate('כלה א', '0500000073', 'female'));

    await request(app)
      .put('/api/matches/tracking')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({candidateId: male.id, matchWithId: female.id});

    const forA = await request(app)
      .get('/api/matches')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(forA.body.matches).toHaveLength(1);

    const forB = await request(app)
      .get('/api/matches')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(forB.body.matches).toHaveLength(0);
  });
});

describe('PATCH /api/matches/:id/status', () => {
  test('fires a relationship push notification when moving to engaged', async () => {
    const {token, user} = await createAuthedUser(User, {role: 'matchmaker'});
    const male = await Profile.create({
      ...candidate('חתן ב', '0500000074', 'male'),
      assignedMatchmaker: user.id,
    });
    const female = await Profile.create(candidate('כלה ב', '0500000075', 'female'));

    const created = await request(app)
      .put('/api/matches/tracking')
      .set('Authorization', `Bearer ${token}`)
      .send({candidateId: male.id, matchWithId: female.id});
    const matchId = created.body.match._id;

    const response = await request(app)
      .patch(`/api/matches/${matchId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({status: 'engaged'});

    expect(response.status).toBe(200);
    expect(response.body.match.status).toBe('engaged');
    await new Promise(resolve => setImmediate(resolve));
    expect(notifyRelationshipStatus).toHaveBeenCalledTimes(1);
  });

  test('rejects updates from a matchmaker who does not own the match', async () => {
    const {token: ownerToken, user: owner} = await createAuthedUser(User, {
      role: 'matchmaker',
      phone: '0500000076',
      email: 'match-owner@example.com',
    });
    const {token: otherToken} = await createAuthedUser(User, {
      role: 'matchmaker',
      phone: '0500000077',
      email: 'match-other@example.com',
    });
    const male = await Profile.create({
      ...candidate('חתן ג', '0500000078', 'male'),
      assignedMatchmaker: owner.id,
    });
    const female = await Profile.create(candidate('כלה ג', '0500000079', 'female'));

    const created = await request(app)
      .put('/api/matches/tracking')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({candidateId: male.id, matchWithId: female.id});

    const response = await request(app)
      .patch(`/api/matches/${created.body.match._id}/status`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({status: 'engaged'});

    expect(response.status).toBe(403);
  });
});

describe('GET /api/matches/:id/share-link', () => {
  test('builds a WhatsApp deep link with the candidate details', async () => {
    const {token, user} = await createAuthedUser(User, {role: 'matchmaker'});
    const male = await Profile.create({
      ...candidate('חתן ד', '0500000080', 'male'),
      assignedMatchmaker: user.id,
    });
    const female = await Profile.create(candidate('כלה ד', '0500000081', 'female'));

    const created = await request(app)
      .put('/api/matches/tracking')
      .set('Authorization', `Bearer ${token}`)
      .send({candidateId: male.id, matchWithId: female.id});

    const response = await request(app)
      .get(`/api/matches/${created.body.match._id}/share-link`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.link).toContain('https://wa.me/');
    expect(response.body.message).toContain('חתן ד');
    expect(response.body.message).toContain('כלה ד');
  });
});
