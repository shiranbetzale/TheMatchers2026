const express = require('express');
const request = require('supertest');

const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {createAuthedUser, createCandidateSession} = require('../testUtils/testApp');

jest.mock('../services/pushNotifications', () => ({
  notifyProfileCreated: jest.fn(async () => ({successCount: 1, failureCount: 0})),
  notifyProfileRelationshipStatus: jest.fn(async () => ({successCount: 1, failureCount: 0})),
  notifyRelationshipStatus: jest.fn(async () => ({successCount: 1, failureCount: 0})),
}));
jest.mock('../services/meetingReminders', () => ({
  sendMeetingScheduledNotification: jest.fn(async () => ({successCount: 1, failureCount: 0})),
}));

const User = require('../models/User');
const Profile = require('../models/Profile');
const Match = require('../models/Match');
const profilesRouter = require('./profiles');
const matchesRouter = require('./matches');
const statsRouter = require('./stats');
const usersRouter = require('./users');
const invitationsRouter = require('./invitations');

// One app with every router mounted, so the candidate checks run against the
// same gates production uses.
const app = express();
app.use(express.json());
app.use('/api/profiles', profilesRouter);
app.use('/api/matches', matchesRouter);
app.use('/api/stats', statsRouter);
app.use('/api/users', usersRouter);
app.use('/api/invitations', invitationsRouter);
app.use((err, _req, res, _next) => {
  res.status(err.status || 500).json({error: err.code || err.message || 'request_failed'});
});

const auth = token => ({Authorization: `Bearer ${token}`});
let counter = 0;

const staff = async role => {
  counter += 1;
  return createAuthedUser(User, {
    role,
    phone: `05044${String(counter).padStart(5, '0')}`,
    email: `${role}-access-${counter}@example.test`,
  });
};

const candidateOf = async matchmaker => {
  counter += 1;
  return createCandidateSession(User, {
    matchmaker,
    phone: `05055${String(counter).padStart(5, '0')}`,
  });
};

const store = fields =>
  Profile.create({
    fullName: 'שם',
    phone: `0506${String(++counter).padStart(6, '0')}`,
    gender: 'male',
    status: 'active',
    relationshipStatus: '',
    ownerUserId: '',
    assignedMatchmaker: '',
    collaborationMatchmaker: '',
    ...fields,
  });

const busy = (date, time) => ({
  meetingStatus: 'busy',
  meetingDate: date,
  meetingTime: time,
  meetingLocation: 'מקום',
});

// Active match records for one pair, in either order.
const recordsFor = async (a, b) => {
  const all = await Match.find({});
  return all.filter(
    record =>
      (String(record.candidate) === String(a) && String(record.matchWith) === String(b)) ||
      (String(record.candidate) === String(b) && String(record.matchWith) === String(a)),
  );
};

beforeEach(() => {
  resetFakeFirestore();
  jest.clearAllMocks();
});

describe('a candidate account stays registration-only', () => {
  test('a candidate cannot reach staff-only routes', async () => {
    const matchmaker = await staff('matchmaker');
    const candidate = await candidateOf(matchmaker);
    const subject = await store({assignedMatchmaker: matchmaker.user.id});

    const attempts = await Promise.all([
      request(app).get('/api/matches').set(auth(candidate.token)),
      request(app)
        .put('/api/matches/tracking')
        .set(auth(candidate.token))
        .send({candidateId: subject.id, matchWithId: 'other'}),
      request(app).get('/api/stats').set(auth(candidate.token)),
      request(app).get('/api/users/matchmakers').set(auth(candidate.token)),
      request(app).get('/api/users/all').set(auth(candidate.token)),
      request(app).post('/api/invitations').set(auth(candidate.token)).send({}),
    ]);

    attempts.forEach(response => expect(response.status).toBe(403));
  });
});

describe('a matchmaker can view other candidates through Matches', () => {
  test('a matchmaker sees another matchmaker\'s candidate in the matching list', async () => {
    const m1 = await staff('matchmaker');
    const m2 = await staff('matchmaker');
    const theirs = await store({assignedMatchmaker: m1.user.id, fullName: 'של מתווך אחר'});

    const response = await request(app).get('/api/profiles').set(auth(m2.token));

    expect(response.status).toBe(200);
    expect(response.body.profiles.map(profile => profile._id ?? profile.id)).toContain(theirs.id);
  });

  test('a matchmaker can match its own candidate with another matchmaker\'s candidate', async () => {
    const m1 = await staff('matchmaker');
    const m2 = await staff('matchmaker');
    const mine = await store({assignedMatchmaker: m2.user.id, gender: 'female'});
    const theirs = await store({assignedMatchmaker: m1.user.id, gender: 'male'});

    const response = await request(app)
      .put('/api/matches/tracking')
      .set(auth(m2.token))
      .send({candidateId: mine.id, matchWithId: theirs.id, offered: true});

    expect(response.status).toBe(200);
    expect(response.body.match).toMatchObject({matchWith: theirs.id, offered: true});
  });
});

describe('personal profile fields belong to the candidate\'s matchmaker', () => {
  test('a collaborating matchmaker cannot change personal details', async () => {
    const m1 = await staff('matchmaker');
    const m2 = await staff('matchmaker');
    const candidate = await store({
      assignedMatchmaker: m1.user.id,
      collaborationMatchmaker: m2.user.id,
      fullName: 'מקורי',
    });

    const response = await request(app)
      .put(`/api/profiles/${candidate.id}`)
      .set(auth(m2.token))
      .send({fullName: 'שונה'});

    expect(response.status).toBe(403);
    expect(response.body.error).toBe('personal_edit_forbidden');
    expect((await Profile.findById(candidate.id)).fullName).toBe('מקורי');
  });

  test('a collaborating matchmaker may re-send unchanged personal details with a meeting', async () => {
    const m1 = await staff('matchmaker');
    const m2 = await staff('matchmaker');
    const candidate = await store({
      assignedMatchmaker: m1.user.id,
      collaborationMatchmaker: m2.user.id,
      fullName: 'מקורי',
    });
    const partner = await store({
      assignedMatchmaker: m1.user.id,
      collaborationMatchmaker: m2.user.id,
      fullName: 'שותפה',
    });

    const response = await request(app)
      .put(`/api/profiles/${candidate.id}`)
      .set(auth(m2.token))
      .send({
        fullName: 'מקורי',
        ...busy('2030-01-01', '10:00'),
        partnerProfileId: partner.id,
        partnerName: 'שותפה',
      });

    expect(response.status).toBe(200);
    expect((await Profile.findById(candidate.id)).meetingStatus).toBe('busy');
  });

  test('the assigned matchmaker can change personal details', async () => {
    const m1 = await staff('matchmaker');
    const candidate = await store({assignedMatchmaker: m1.user.id, fullName: 'ישן'});

    const response = await request(app)
      .put(`/api/profiles/${candidate.id}`)
      .set(auth(m1.token))
      .send({fullName: 'חדש'});

    expect(response.status).toBe(200);
    expect((await Profile.findById(candidate.id)).fullName).toBe('חדש');
  });

  test('a matchmaker with no link to the candidate cannot edit it at all', async () => {
    const m1 = await staff('matchmaker');
    const m3 = await staff('matchmaker');
    const candidate = await store({assignedMatchmaker: m1.user.id, fullName: 'ישן'});

    const response = await request(app)
      .put(`/api/profiles/${candidate.id}`)
      .set(auth(m3.token))
      .send({fullName: 'חדש'});

    expect(response.status).toBe(403);
    expect((await Profile.findById(candidate.id)).fullName).toBe('ישן');
  });
});

describe('cross-matchmaker matching and meeting scheduling stay supported', () => {
  test('a collaborating matchmaker can schedule a meeting between two candidates', async () => {
    const m1 = await staff('matchmaker');
    const m3 = await staff('matchmaker');
    const m2 = await staff('matchmaker');
    const a = await store({
      assignedMatchmaker: m1.user.id,
      collaborationMatchmaker: m2.user.id,
      gender: 'male',
    });
    const b = await store({
      assignedMatchmaker: m3.user.id,
      collaborationMatchmaker: m2.user.id,
      gender: 'female',
    });

    const tracked = await request(app)
      .put('/api/matches/tracking')
      .set(auth(m2.token))
      .send({candidateId: a.id, matchWithId: b.id, ...busy('2030-02-01', '18:00')});
    expect(tracked.status).toBe(200);

    const scheduled = await request(app)
      .put(`/api/profiles/${a.id}`)
      .set(auth(m2.token))
      .send({...busy('2030-02-01', '18:00'), partnerProfileId: b.id, partnerName: b.fullName});

    expect(scheduled.status).toBe(200);
    expect(scheduled.body.syncedMeetingPartner).toBe(b.id);
    expect((await Profile.findById(b.id)).meetingStatus).toBe('busy');
    expect(await recordsFor(a.id, b.id)).toHaveLength(1);
  });
});

describe('a candidate pair has one active meeting', () => {
  test('concurrent creation requests: one succeeds, one returns 409, one record', async () => {
    const m1 = await staff('matchmaker');
    const a = await store({assignedMatchmaker: m1.user.id});
    const b = await store({assignedMatchmaker: m1.user.id});

    const responses = await Promise.all([
      request(app)
        .put('/api/matches/tracking')
        .set(auth(m1.token))
        .send({candidateId: a.id, matchWithId: b.id, ...busy('2030-03-01', '09:00')}),
      request(app)
        .put('/api/matches/tracking')
        .set(auth(m1.token))
        .send({candidateId: b.id, matchWithId: a.id, ...busy('2030-03-02', '11:00')}),
    ]);

    const statuses = responses.map(response => response.status).sort();
    expect(statuses).toEqual([200, 409]);
    const rejected = responses.find(response => response.status === 409);
    expect(rejected.body.error).toBe('active_meeting_exists');

    const records = await recordsFor(a.id, b.id);
    expect(records).toHaveLength(1);
    const winner = responses.find(response => response.status === 200).body.match;
    expect(records[0].meetingDate).toBe(winner.meetingDate);
    expect(records[0].meetingTime).toBe(winner.meetingTime);
  });

  test('a rejected request leaves the existing meeting and its reminders unchanged', async () => {
    const m1 = await staff('matchmaker');
    const a = await store({assignedMatchmaker: m1.user.id});
    const b = await store({assignedMatchmaker: m1.user.id});
    await request(app)
      .put(`/api/profiles/${a.id}`)
      .set(auth(m1.token))
      .send({...busy('2030-09-01', '09:00'), partnerProfileId: b.id, partnerName: b.fullName});
    const before = (await recordsFor(a.id, b.id))[0];
    const profileBefore = await Profile.findById(a.id);
    profileBefore.meetingReminderDayFor = '2030-08-31T07:00:00.000Z';
    await profileBefore.save();

    const response = await request(app)
      .put(`/api/profiles/${a.id}`)
      .set(auth(m1.token))
      .send({...busy('2030-09-05', '18:00'), partnerProfileId: b.id, partnerName: b.fullName});

    expect(response.status).toBe(409);
    expect(response.body.error).toBe('active_meeting_exists');
    const after = (await recordsFor(a.id, b.id))[0];
    expect(after).toMatchObject({
      meetingDate: before.meetingDate,
      meetingTime: before.meetingTime,
      scheduledBy: before.scheduledBy,
    });
    expect((await Profile.findById(a.id)).meetingDate).toBe('2030-09-01');
    expect((await Profile.findById(a.id)).meetingReminderDayFor).toBe('2030-08-31T07:00:00.000Z');
  });

  test('explicit rescheduling by an authorized matchmaker keeps scheduledBy', async () => {
    const m1 = await staff('matchmaker');
    const a = await store({assignedMatchmaker: m1.user.id});
    const b = await store({assignedMatchmaker: m1.user.id});
    await request(app)
      .put('/api/matches/tracking')
      .set(auth(m1.token))
      .send({candidateId: a.id, matchWithId: b.id, ...busy('2030-10-01', '09:00')});
    const original = (await recordsFor(a.id, b.id))[0];

    const response = await request(app)
      .put('/api/matches/tracking')
      .set(auth(m1.token))
      .send({candidateId: a.id, matchWithId: b.id, reschedule: true, ...busy('2030-10-03', '12:00')});

    expect(response.status).toBe(200);
    const records = await recordsFor(a.id, b.id);
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      meetingDate: '2030-10-03',
      meetingTime: '12:00',
      scheduledBy: original.scheduledBy,
      rescheduledBy: m1.user.id,
    });
  });

  test('an unauthorized matchmaker cannot reschedule, and nothing changes', async () => {
    const m1 = await staff('matchmaker');
    const m3 = await staff('matchmaker');
    const a = await store({assignedMatchmaker: m1.user.id});
    const b = await store({assignedMatchmaker: m1.user.id});
    await request(app)
      .put('/api/matches/tracking')
      .set(auth(m1.token))
      .send({candidateId: a.id, matchWithId: b.id, ...busy('2030-11-01', '09:00')});

    const tracked = await request(app)
      .put('/api/matches/tracking')
      .set(auth(m3.token))
      .send({candidateId: a.id, matchWithId: b.id, reschedule: true, ...busy('2030-11-02', '10:00')});
    const profile = await request(app)
      .put(`/api/profiles/${a.id}`)
      .set(auth(m3.token))
      .send({reschedule: true, ...busy('2030-11-02', '10:00')});

    expect(tracked.status).toBe(403);
    expect(profile.status).toBe(403);
    expect((await recordsFor(a.id, b.id))[0].meetingDate).toBe('2030-11-01');
  });

  test('an admin may reschedule or cancel any meeting', async () => {
    const admin = await staff('admin');
    const m1 = await staff('matchmaker');
    const a = await store({assignedMatchmaker: m1.user.id});
    const b = await store({assignedMatchmaker: m1.user.id});
    await request(app)
      .put('/api/matches/tracking')
      .set(auth(m1.token))
      .send({candidateId: a.id, matchWithId: b.id, ...busy('2030-12-01', '09:00')});

    const rescheduled = await request(app)
      .put('/api/matches/tracking')
      .set(auth(admin.token))
      .send({candidateId: a.id, matchWithId: b.id, reschedule: true, ...busy('2030-12-02', '09:00')});
    expect(rescheduled.status).toBe(200);

    const cancelled = await request(app)
      .put('/api/matches/tracking')
      .set(auth(admin.token))
      .send({candidateId: a.id, matchWithId: b.id, meetingStatus: 'available'});
    expect(cancelled.status).toBe(200);
    expect((await recordsFor(a.id, b.id))[0].meetingStatus).toBe('available');
  });

  test('changing the partner releases the previous meeting on both sides', async () => {
    const m1 = await staff('matchmaker');
    const a = await store({assignedMatchmaker: m1.user.id});
    const b = await store({assignedMatchmaker: m1.user.id});
    const c = await store({assignedMatchmaker: m1.user.id});
    await request(app)
      .put(`/api/profiles/${a.id}`)
      .set(auth(m1.token))
      .send({...busy('2030-01-05', '10:00'), partnerProfileId: b.id, partnerName: b.fullName});

    const response = await request(app)
      .put(`/api/profiles/${a.id}`)
      .set(auth(m1.token))
      .send({...busy('2030-01-06', '11:00'), partnerProfileId: c.id, partnerName: c.fullName});

    expect(response.status).toBe(200);
    expect((await Profile.findById(b.id)).meetingStatus).toBe('available');
    expect((await recordsFor(a.id, b.id))[0].meetingStatus).toBe('available');
    expect(await recordsFor(a.id, c.id)).toHaveLength(1);
  });

  test('replacing the partner without a meeting update releases the old meeting', async () => {
    const m1 = await staff('matchmaker');
    const a = await store({assignedMatchmaker: m1.user.id});
    const b = await store({assignedMatchmaker: m1.user.id});
    const c = await store({assignedMatchmaker: m1.user.id});
    await request(app)
      .put(`/api/profiles/${a.id}`)
      .set(auth(m1.token))
      .send({...busy('2030-01-05', '10:00'), partnerProfileId: b.id, partnerName: b.fullName});

    const response = await request(app)
      .put(`/api/profiles/${a.id}`)
      .set(auth(m1.token))
      .send({partnerProfileId: c.id, partnerName: c.fullName});

    expect(response.status).toBe(200);
    expect((await Profile.findById(a.id)).meetingStatus).toBe('available');
    expect((await Profile.findById(b.id)).meetingStatus).toBe('available');
    expect((await recordsFor(a.id, b.id))[0].meetingStatus).toBe('available');
  });

  test('a legacy active meeting record is protected, and rescheduled in place', async () => {
    const m1 = await staff('matchmaker');
    const a = await store({assignedMatchmaker: m1.user.id});
    const b = await store({assignedMatchmaker: m1.user.id});
    const legacy = await Match.create({
      candidate: b.id,
      matchWith: a.id,
      owner: m1.user.id,
      meetingStatus: 'busy',
      meetingDate: '2030-02-01',
      meetingTime: '09:00',
      meetingLocation: 'ישן',
    });

    const refused = await request(app)
      .put('/api/matches/tracking')
      .set(auth(m1.token))
      .send({candidateId: a.id, matchWithId: b.id, ...busy('2030-02-03', '09:00')});
    expect(refused.status).toBe(409);

    const rescheduled = await request(app)
      .put('/api/matches/tracking')
      .set(auth(m1.token))
      .send({candidateId: a.id, matchWithId: b.id, reschedule: true, ...busy('2030-02-03', '09:00')});
    expect(rescheduled.status).toBe(200);

    const records = await recordsFor(a.id, b.id);
    expect(records).toHaveLength(1);
    expect(records[0].id).toBe(legacy.id);
  });

  test('a legacy meeting stored only on the profiles is protected from a silent overwrite', async () => {
    const m1 = await staff('matchmaker');
    const a = await store({
      assignedMatchmaker: m1.user.id,
      meetingStatus: 'busy',
      meetingDate: '2030-03-01',
      meetingTime: '09:00',
      meetingLocation: 'ישן',
      partnerProfileId: 'legacy-partner',
      partnerName: 'שותפה',
    });
    const b = await store({assignedMatchmaker: m1.user.id});
    const aDoc = await Profile.findById(a.id);
    aDoc.partnerProfileId = b.id;
    await aDoc.save();

    const refused = await request(app)
      .put(`/api/profiles/${a.id}`)
      .set(auth(m1.token))
      .send({...busy('2030-03-05', '09:00'), partnerProfileId: b.id, partnerName: b.fullName});
    expect(refused.status).toBe(409);
    expect(refused.body.error).toBe('active_meeting_exists');
    expect((await Profile.findById(a.id)).meetingDate).toBe('2030-03-01');
  });

  test('both entry points write the same single record', async () => {
    const m1 = await staff('matchmaker');
    const a = await store({assignedMatchmaker: m1.user.id});
    const b = await store({assignedMatchmaker: m1.user.id});

    const viaProfile = await request(app)
      .put(`/api/profiles/${a.id}`)
      .set(auth(m1.token))
      .send({...busy('2030-04-01', '10:00'), partnerProfileId: b.id, partnerName: b.fullName});
    expect(viaProfile.status).toBe(200);

    const viaTracking = await request(app)
      .put('/api/matches/tracking')
      .set(auth(m1.token))
      .send({candidateId: b.id, matchWithId: a.id, ...busy('2030-04-01', '10:00')});
    expect(viaTracking.status).toBe(200);

    const records = await recordsFor(a.id, b.id);
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({meetingStatus: 'busy', meetingTime: '10:00'});
  });

  test('a pair record created before this change is updated, not duplicated', async () => {
    const m1 = await staff('matchmaker');
    const a = await store({assignedMatchmaker: m1.user.id});
    const b = await store({assignedMatchmaker: m1.user.id});
    await Match.create({candidate: b.id, matchWith: a.id, owner: m1.user.id, status: 'new'});

    const response = await request(app)
      .put('/api/matches/tracking')
      .set(auth(m1.token))
      .send({candidateId: a.id, matchWithId: b.id, ...busy('2030-05-01', '12:00')});

    expect(response.status).toBe(200);
    expect(await recordsFor(a.id, b.id)).toHaveLength(1);
  });

  test('a new meeting is allowed after the previous one was cancelled or has passed', async () => {
    const m1 = await staff('matchmaker');
    const a = await store({assignedMatchmaker: m1.user.id});
    const b = await store({assignedMatchmaker: m1.user.id});

    await request(app)
      .put('/api/matches/tracking')
      .set(auth(m1.token))
      .send({candidateId: a.id, matchWithId: b.id, ...busy('2020-01-01', '08:00')});

    const afterPast = await request(app)
      .put('/api/matches/tracking')
      .set(auth(m1.token))
      .send({candidateId: a.id, matchWithId: b.id, ...busy('2030-06-01', '08:00')});
    expect(afterPast.status).toBe(200);

    await request(app)
      .put('/api/matches/tracking')
      .set(auth(m1.token))
      .send({candidateId: a.id, matchWithId: b.id, meetingStatus: 'available'});

    const afterCancel = await request(app)
      .put(`/api/profiles/${a.id}`)
      .set(auth(m1.token))
      .send({...busy('2030-07-01', '08:00'), partnerProfileId: b.id, partnerName: b.fullName});
    expect(afterCancel.status).toBe(200);

    const records = await recordsFor(a.id, b.id);
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({meetingStatus: 'busy', meetingDate: '2030-07-01'});
  });
});

describe('an admin manages all profiles and meetings', () => {
  test('an admin views, edits, and schedules across matchmakers', async () => {
    const admin = await staff('admin');
    const m1 = await staff('matchmaker');
    const m2 = await staff('matchmaker');
    const a = await store({assignedMatchmaker: m1.user.id, fullName: 'א'});
    const b = await store({assignedMatchmaker: m2.user.id, fullName: 'ב'});

    const view = await request(app).get(`/api/profiles/${a.id}`).set(auth(admin.token));
    expect(view.status).toBe(200);

    const edit = await request(app)
      .put(`/api/profiles/${a.id}`)
      .set(auth(admin.token))
      .send({fullName: 'א מעודכן'});
    expect(edit.status).toBe(200);

    const meeting = await request(app)
      .put(`/api/profiles/${a.id}`)
      .set(auth(admin.token))
      .send({...busy('2030-08-01', '20:00'), partnerProfileId: b.id, partnerName: b.fullName});
    expect(meeting.status).toBe(200);

    const tracked = await request(app)
      .put('/api/matches/tracking')
      .set(auth(admin.token))
      .send({candidateId: a.id, matchWithId: b.id, ...busy('2030-08-01', '20:00')});
    expect(tracked.status).toBe(200);

    expect(await recordsFor(a.id, b.id)).toHaveLength(1);
  });
});
