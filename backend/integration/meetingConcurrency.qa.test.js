// QA Firestore integration test: real concurrent requests against the QA
// project. It is skipped unless every guard below is set, and it refuses to run
// (rather than skip) when QA_FIRESTORE_INTEGRATION=1 points at anything but QA.
//
// Run from the repo root, with QA credentials available to firebase-admin:
//   QA_FIRESTORE_INTEGRATION=1 APP_ENV=qa FIREBASE_PROJECT_ID=thematchers-qa \
//   FIREBASE_STORAGE_BUCKET=thematchers-qa.firebasestorage.app JWT_SECRET=... \
//   npx jest backend/integration/meetingConcurrency.qa.test.js
//
// It creates records with a unique run id and deletes every one it created.
// It never touches data it did not create.

const RUN_REQUESTED = process.env.QA_FIRESTORE_INTEGRATION === '1';
const IS_QA =
  process.env.APP_ENV === 'qa' && process.env.FIREBASE_PROJECT_ID === 'thematchers-qa';

if (RUN_REQUESTED && !IS_QA) {
  throw new Error(
    'QA integration refused: set APP_ENV=qa and FIREBASE_PROJECT_ID=thematchers-qa.',
  );
}

const describeQa = RUN_REQUESTED ? describe : describe.skip;

describeQa('meeting concurrency against the QA Firestore project', () => {
  const express = require('express');
  const request = require('supertest');
  const {getFirestore} = require('../config/firebase');
  const {createAuthedUser} = require('../testUtils/testApp');
  const User = require('../models/User');
  const Profile = require('../models/Profile');
  const Match = require('../models/Match');
  const profilesRouter = require('../routes/profiles');
  const matchesRouter = require('../routes/matches');

  const app = express();
  app.use(express.json());
  app.use('/api/profiles', profilesRouter);
  app.use('/api/matches', matchesRouter);
  app.use((err, _req, res, _next) => {
    res.status(err.status || 500).json({error: err.code || 'request_failed'});
  });

  const runId = `it-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const created = {users: [], profiles: [], matches: []};
  const phone = () => `05${String(Math.floor(10000000 + Math.random() * 89999999))}`;
  const auth = token => ({Authorization: `Bearer ${token}`});
  const busy = (date, time) => ({
    meetingStatus: 'busy',
    meetingDate: date,
    meetingTime: time,
    meetingLocation: 'QA',
  });

  let matchmaker;
  let a;
  let b;

  const recordsFor = async (x, y) => {
    const all = await Match.find({candidate: String(x.id)});
    return all.filter(record => String(record.matchWith) === String(y.id));
  };

  beforeAll(async () => {
    if (!process.env.JWT_SECRET) {
      throw new Error('QA integration needs JWT_SECRET to sign test sessions.');
    }

    matchmaker = await createAuthedUser(User, {
      role: 'matchmaker',
      fullName: `${runId} matchmaker`,
      phone: phone(),
      email: `${runId}@integration.invalid`,
    });
    created.users.push(matchmaker.user.id);

    a = await Profile.create({
      fullName: `${runId} A`,
      phone: phone(),
      gender: 'male',
      status: 'active',
      assignedMatchmaker: matchmaker.user.id,
    });
    b = await Profile.create({
      fullName: `${runId} B`,
      phone: phone(),
      gender: 'female',
      status: 'active',
      assignedMatchmaker: matchmaker.user.id,
    });
    created.profiles.push(a.id, b.id);
  });

  afterAll(async () => {
    const db = getFirestore();
    for (const record of await recordsFor(a, b)) {
      created.matches.push(record.id);
    }
    for (const record of await recordsFor(b, a)) {
      created.matches.push(record.id);
    }
    await Promise.all([
      ...new Set(created.matches).values(),
    ].map(id => db.collection('matches').doc(id).delete()));
    await Promise.all(created.profiles.map(id => db.collection('profiles').doc(id).delete()));
    await Promise.all(created.users.map(id => db.collection('users').doc(id).delete()));
  });

  test('two concurrent tracking requests in opposite orders: one 200, one 409, one record', async () => {
    const [first, second] = await Promise.all([
      request(app)
        .put('/api/matches/tracking')
        .set(auth(matchmaker.token))
        .send({candidateId: a.id, matchWithId: b.id, ...busy('2031-01-01', '09:00')}),
      request(app)
        .put('/api/matches/tracking')
        .set(auth(matchmaker.token))
        .send({candidateId: b.id, matchWithId: a.id, ...busy('2031-01-02', '11:00')}),
    ]);

    expect([first.status, second.status].sort()).toEqual([200, 409]);
    const rejected = first.status === 409 ? first : second;
    expect(rejected.body.error).toBe('active_meeting_exists');

    const records = [...(await recordsFor(a, b)), ...(await recordsFor(b, a))];
    expect(records).toHaveLength(1);
    expect(records[0].meetingStatus).toBe('busy');
  });

  test('a profile save and a tracking save at the same time: one 200, one 409', async () => {
    // Start from a cancelled pair, so the race is for a new meeting.
    await request(app)
      .put('/api/matches/tracking')
      .set(auth(matchmaker.token))
      .send({candidateId: a.id, matchWithId: b.id, meetingStatus: 'available'});

    const [viaProfile, viaTracking] = await Promise.all([
      request(app)
        .put(`/api/profiles/${a.id}`)
        .set(auth(matchmaker.token))
        .send({...busy('2031-02-01', '10:00'), partnerProfileId: b.id, partnerName: b.fullName}),
      request(app)
        .put('/api/matches/tracking')
        .set(auth(matchmaker.token))
        .send({candidateId: a.id, matchWithId: b.id, ...busy('2031-02-03', '15:00')}),
    ]);

    expect([viaProfile.status, viaTracking.status].sort()).toEqual([200, 409]);
    const records = await recordsFor(a, b);
    expect(records).toHaveLength(1);
  });

  test('a rejected request leaves the stored meeting unchanged', async () => {
    const stored = (await recordsFor(a, b))[0];
    const response = await request(app)
      .put('/api/matches/tracking')
      .set(auth(matchmaker.token))
      .send({candidateId: b.id, matchWithId: a.id, ...busy('2031-03-03', '20:00')});

    expect(response.status).toBe(409);
    const after = (await recordsFor(a, b))[0];
    expect(after.meetingDate).toBe(stored.meetingDate);
    expect(after.meetingTime).toBe(stored.meetingTime);
  });
});
