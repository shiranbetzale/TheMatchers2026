const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {createTestApp, createAuthedUser, createCandidateSession} = require('../testUtils/testApp');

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
const nextPhone = prefix => `${prefix}${String(++counter).padStart(5, '0')}`;

// Candidate account holder signed in through its own matchmaker.
const holder = async () => {
  const matchmaker = await createAuthedUser(User, {
    role: 'matchmaker',
    phone: nextPhone('05066'),
    email: `mm${counter}@example.test`,
  });
  return createCandidateSession(User, {matchmaker, phone: nextPhone('05033')});
};

const staff = (role, extra = {}) =>
  createAuthedUser(User, {role, phone: nextPhone('05088'), email: `${role}${counter}@example.test`, ...extra});

const candidate = (fullName, extra = {}) => ({
  fullName,
  phone: '0503999999',
  gender: 'female',
  city: 'בני ברק',
  age: 20,
  status: 'active',
  relationshipStatus: '',
  candidatePermissionConfirmed: true,
  ...extra,
});

const storeProfile = fields =>
  Profile.create({
    fullName: 'שם',
    phone: '0503888888',
    gender: 'male',
    status: 'active',
    relationshipStatus: '',
    ownerUserId: '',
    assignedMatchmaker: '',
    ...fields,
  });

beforeEach(() => {
  resetFakeFirestore();
  jest.clearAllMocks();
});

describe('batch writes fail as a whole', () => {
  test('a batch naming a missing document changes nothing', async () => {
    const existing = await storeProfile({fullName: 'קיימת'});
    const ghost = await storeProfile({fullName: 'נמחקה'});
    await Profile.findByIdAndDelete(ghost.id);

    existing.fullName = 'שונתה';
    ghost.fullName = 'רפאים';

    await expect(
      Profile._writeDocuments({saves: [existing, ghost]}),
    ).rejects.toThrow(/NOT_FOUND/);

    expect((await Profile.findById(existing.id)).fullName).toBe('קיימת');
    expect(await Profile.findById(ghost.id)).toBeNull();
  });
});

describe('partner changes never touch only one profile', () => {
  test('a relationship naming a partner that is not in the app is refused', async () => {
    const matchmaker = await staff('matchmaker');
    const mine = await storeProfile({assignedMatchmaker: matchmaker.user.id});

    const response = await request(app)
      .put(`/api/profiles/${mine.id}`)
      .set(auth(matchmaker.token))
      .send({relationshipStatus: 'engaged', partnerName: 'לא קיימת', partnerOutsideApp: false});

    expect(response.status).toBe(409);
    expect(response.body.error).toBe('partner_sync_required');
    expect((await Profile.findById(mine.id)).status).toBe('active');
  });

  test('a partner recorded as outside the app archives only the candidate, by design', async () => {
    const matchmaker = await staff('matchmaker');
    const mine = await storeProfile({assignedMatchmaker: matchmaker.user.id});

    const response = await request(app)
      .put(`/api/profiles/${mine.id}`)
      .set(auth(matchmaker.token))
      .send({relationshipStatus: 'married', partnerName: 'מחוץ לאפליקציה', partnerOutsideApp: true});

    expect(response.status).toBe(200);
    expect((await Profile.findById(mine.id)).status).toBe('archived');
  });

  test('clearing a link from one side never leaves the partner pointing back', async () => {
    const matchmaker = await staff('matchmaker');
    const first = await storeProfile({assignedMatchmaker: matchmaker.user.id, fullName: 'ראשון', partnerName: 'שני'});
    const second = await storeProfile({assignedMatchmaker: matchmaker.user.id, fullName: 'שני', partnerName: 'ראשון'});
    await Profile._writeDocuments({
      saves: [
        Object.assign(first, {partnerProfileId: second.id, partnerOutsideApp: false}),
        Object.assign(second, {partnerProfileId: first.id, partnerOutsideApp: false}),
      ],
    });

    const response = await request(app)
      .put(`/api/profiles/${first.id}`)
      .set(auth(matchmaker.token))
      .send({partnerProfileId: ''});

    expect(response.status).toBe(200);
    const savedFirst = await Profile.findById(first.id);
    const savedSecond = await Profile.findById(second.id);
    const firstPointsAtSecond = String(savedFirst.partnerProfileId || '') === String(second.id);
    const secondPointsAtFirst = String(savedSecond.partnerProfileId || '') === String(first.id);
    expect(secondPointsAtFirst).toBe(firstPointsAtSecond);
  });

  test('a busy meeting with an inaccessible partner is refused', async () => {
    const m1 = await staff('matchmaker');
    const m2 = await staff('matchmaker');
    const mine = await storeProfile({assignedMatchmaker: m1.user.id, partnerName: 'זרה'});
    const theirs = await storeProfile({assignedMatchmaker: m2.user.id, fullName: 'זרה'});

    const response = await request(app)
      .put(`/api/profiles/${mine.id}`)
      .set(auth(m1.token))
      .send({meetingStatus: 'busy', meetingDate: '2030-01-01', meetingTime: '10:00', meetingLocation: 'מקום'});

    expect(response.status).toBe(409);
    expect((await Profile.findById(theirs.id)).meetingStatus).toBeFalsy();
  });

  test('restoring a candidate unlinks the partner on both sides in one step', async () => {
    const matchmaker = await staff('matchmaker');
    const mine = await storeProfile({assignedMatchmaker: matchmaker.user.id, fullName: 'א'});
    const partner = await storeProfile({assignedMatchmaker: matchmaker.user.id, fullName: 'ב'});
    await request(app)
      .put(`/api/profiles/${mine.id}`)
      .set(auth(matchmaker.token))
      .send({relationshipStatus: 'engaged', partnerName: 'ב', partnerProfileId: partner.id, partnerOutsideApp: false});

    const restored = await request(app)
      .put(`/api/profiles/${mine.id}`)
      .set(auth(matchmaker.token))
      .send({status: 'active', relationshipStatus: '', archivedReason: ''});

    expect(restored.status).toBe(200);
    expect(await Profile.findById(partner.id)).toMatchObject({
      status: 'active',
      partnerProfileId: '',
      partnerName: '',
    });
  });

  test('restoring is refused when the partner belongs to another matchmaker', async () => {
    const m1 = await staff('matchmaker');
    const m2 = await staff('matchmaker');
    const admin = await staff('admin');
    const mine = await storeProfile({assignedMatchmaker: m1.user.id, fullName: 'א'});
    const partner = await storeProfile({assignedMatchmaker: m2.user.id, fullName: 'ב'});
    await request(app)
      .put(`/api/profiles/${mine.id}`)
      .set(auth(admin.token))
      .send({relationshipStatus: 'married', partnerName: 'ב', partnerProfileId: partner.id, partnerOutsideApp: false});

    const restored = await request(app)
      .put(`/api/profiles/${mine.id}`)
      .set(auth(m1.token))
      .send({status: 'active', relationshipStatus: '', archivedReason: ''});

    expect(restored.status).toBe(403);
    expect(restored.body.error).toBe('partner_forbidden');
    expect((await Profile.findById(mine.id)).status).toBe('archived');
    expect((await Profile.findById(partner.id)).status).toBe('archived');
  });

  test('unarchiving unlinks the partner on both sides', async () => {
    const matchmaker = await staff('matchmaker');
    const mine = await storeProfile({assignedMatchmaker: matchmaker.user.id, fullName: 'א'});
    const partner = await storeProfile({assignedMatchmaker: matchmaker.user.id, fullName: 'ב'});
    await request(app)
      .put(`/api/profiles/${mine.id}`)
      .set(auth(matchmaker.token))
      .send({relationshipStatus: 'engaged', partnerName: 'ב', partnerProfileId: partner.id, partnerOutsideApp: false});

    const response = await request(app)
      .patch(`/api/profiles/${mine.id}/unarchive`)
      .set(auth(matchmaker.token));

    expect(response.status).toBe(200);
    expect((await Profile.findById(partner.id)).partnerProfileId).toBe('');
    expect((await Profile.findById(mine.id)).partnerProfileId).toBe('');
  });

  test('deleting a profile removes it and unlinks its partner in one batch', async () => {
    const admin = await staff('admin');
    const matchmaker = await staff('matchmaker');
    const gone = await storeProfile({assignedMatchmaker: matchmaker.user.id, fullName: 'נמחקת'});
    const partner = await storeProfile({
      assignedMatchmaker: matchmaker.user.id,
      fullName: 'שותפה',
      status: 'archived',
      archivedReason: 'married',
      relationshipStatus: 'married',
      partnerProfileId: gone.id,
      partnerName: 'נמחקת',
    });

    const response = await request(app)
      .delete(`/api/profiles/${gone.id}`)
      .set(auth(admin.token));

    expect(response.status).toBe(200);
    expect(await Profile.findById(gone.id)).toBeNull();
    expect(await Profile.findById(partner.id)).toMatchObject({
      status: 'active',
      partnerProfileId: '',
      partnerName: '',
    });
  });
});

describe('candidate sessions', () => {
  test('a candidate cannot change the matcher details of an existing candidate', async () => {
    const session = await holder();
    const created = await request(app)
      .post('/api/profiles')
      .set(auth(session.token))
      .send(candidate('מועמד'));
    const id = created.body.profile._id;

    const response = await request(app)
      .put(`/api/profiles/${id}`)
      .set(auth(session.token))
      .send({matcherPhone: '0500000001', matcherName: 'אחר', matcherMail: 'x@example.test', assignedMatchmaker: 'other'});

    expect(response.status).toBe(200);
    const stored = await Profile.findById(id);
    expect(stored.matcherPhone).toBe(session.matchmaker.user.phone);
    expect(stored.assignedMatchmaker).toBe(String(session.matchmaker.user.id));
  });

  test('a session ends when its matchmaker is deactivated', async () => {
    const session = await holder();
    const matchmaker = await User.findById(session.matchmaker.user.id);
    matchmaker.isActive = false;
    await matchmaker.save();

    const response = await request(app)
      .post('/api/profiles')
      .set(auth(session.token))
      .send(candidate('לא יישמר'));

    expect(response.status).toBe(401);
  });

  test('a candidate session cannot open another candidate account\'s profile', async () => {
    const first = await holder();
    const second = await holder();
    const created = await request(app)
      .post('/api/profiles')
      .set(auth(first.token))
      .send(candidate('של ראשון'));

    const response = await request(app)
      .get(`/api/profiles/${created.body.profile._id}`)
      .set(auth(second.token));

    expect(response.status).toBe(403);
  });
});

describe('candidate permission during rollout', () => {
  afterEach(() => {
    delete process.env.CANDIDATE_CONSENT_MODE;
  });

  test('enforce mode (default) refuses a candidate without permission', async () => {
    const session = await holder();

    const response = await request(app)
      .post('/api/profiles')
      .set(auth(session.token))
      .send({...candidate('בלי אישור'), candidatePermissionConfirmed: false});

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('candidate_permission_required');
  });

  test('record mode saves the candidate and stores no confirmation time', async () => {
    process.env.CANDIDATE_CONSENT_MODE = 'record';
    const session = await holder();

    const response = await request(app)
      .post('/api/profiles')
      .set(auth(session.token))
      .send({...candidate('מועמד ישן'), candidatePermissionConfirmed: undefined});

    expect(response.status).toBe(201);
    expect((await Profile.findById(response.body.profile._id)).candidatePermissionConfirmedAt).toBeNull();
  });
});
