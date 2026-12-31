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

  test('only the linked pair can advance from engaged to married', async () => {
    const {token, user} = await staff('matchmaker');
    const create = fullName => storeProfile({assignedMatchmaker: user.id, fullName});
    const mine = await create('א');
    const partner = await create('ב');
    const third = await create('ג');
    const save = (profile, relationshipStatus) =>
      request(app)
        .put(`/api/profiles/${profile.id}`)
        .set(auth(token))
        .send({relationshipStatus, partnerName: 'ב', partnerProfileId: partner.id, partnerOutsideApp: false});

    expect((await save(mine, 'engaged')).status).toBe(200);
    const refused = await save(third, 'married');
    expect(refused.status).toBe(409);
    expect(refused.body.error).toBe('partner_already_linked');
    expect((await save(mine, 'married')).status).toBe(200);
    expect(await Profile.findById(partner.id)).toMatchObject({
      partnerProfileId: mine.id,
      relationshipStatus: 'married',
    });
  });

  const linkedPair = async () => {
    const {token, user} = await staff('matchmaker');
    const mine = await storeProfile({assignedMatchmaker: user.id, fullName: 'א'});
    const partner = await storeProfile({assignedMatchmaker: user.id, fullName: 'ב'});
    const save = (id, body) =>
      request(app).put(`/api/profiles/${id}`).set(auth(token)).send(body);
    await save(mine.id, {
      relationshipStatus: 'engaged',
      partnerName: 'ב',
      partnerProfileId: partner.id,
      partnerOutsideApp: false,
    });
    return {user, mine, partner, save};
  };

  test.each([
    ['engaged', {}],
    ['married', {}],
    ['engaged', {partnerProfileId: ''}],
    ['married', {partnerProfileId: ''}],
  ])(
    'replacing a linked partner with an external one releases the old link (%s, %j)',
    async (relationshipStatus, partnerFields) => {
      const {mine, partner, save} = await linkedPair();

      const response = await save(mine.id, {
        ...partnerFields,
        relationshipStatus,
        partnerName: 'מחוץ לאפליקציה',
        partnerOutsideApp: true,
      });

      expect(response.status).toBe(200);
      expect(await Profile.findById(mine.id)).toMatchObject({
        partnerName: 'מחוץ לאפליקציה',
        partnerOutsideApp: true,
        partnerProfileId: '',
        relationshipStatus,
        status: 'archived',
      });
      expect(await Profile.findById(partner.id)).toMatchObject({
        partnerName: '',
        partnerProfileId: '',
        relationshipStatus: '',
        status: 'active',
      });
    },
  );

  test('a partner engaged to someone outside the app cannot be linked', async () => {
    const {user, save} = await linkedPair();
    const mine = await storeProfile({assignedMatchmaker: user.id, fullName: 'ג'});
    const taken = await storeProfile({
      assignedMatchmaker: user.id,
      fullName: 'ד',
      status: 'archived',
      relationshipStatus: 'engaged',
      partnerName: 'חיצוני',
      partnerOutsideApp: true,
    });

    const response = await save(mine.id, {
      relationshipStatus: 'engaged',
      partnerName: 'ד',
      partnerProfileId: taken.id,
    });

    expect(response.status).toBe(409);
    expect(response.body.error).toBe('partner_already_linked');
  });

  test('engaged and married require a partner name', async () => {
    const {token, user} = await staff('matchmaker');
    const mine = await storeProfile({assignedMatchmaker: user.id, fullName: 'ה'});
    const legacy = await storeProfile({
      assignedMatchmaker: user.id,
      fullName: 'ו',
      status: 'archived',
      relationshipStatus: 'engaged',
    });
    const save = (id, body) =>
      request(app).put(`/api/profiles/${id}`).set(auth(token)).send(body);

    for (const relationshipStatus of ['engaged', 'married']) {
      const refused = await save(mine.id, {relationshipStatus, partnerName: ' '});
      expect(refused.status).toBe(400);
    }
    expect((await Profile.findById(mine.id)).status).toBe('active');
    const created = await request(app)
      .post('/api/profiles')
      .set(auth(token))
      .send({fullName: 'ז ח', phone: '0508888888', relationshipStatus: 'married'});
    expect(created.status).toBe(400);
    // An older card without a name stays editable.
    expect((await save(legacy.id, {city: 'חיפה'})).status).toBe(200);
  });

  test.each(['engaged', 'married'])(
    'restoring one %s card leaves the other archived for its own matchmaker',
    async relationshipStatus => {
      const first = await staff('matchmaker');
      const second = await staff('matchmaker');
      const admin = await staff('admin');
      const mine = await storeProfile({assignedMatchmaker: first.user.id, fullName: 'א'});
      const partner = await storeProfile({
        assignedMatchmaker: second.user.id, fullName: 'ב', maritalStatus: 'singleStatus',
      });
      const save = (actor, card, body) => request(app)
        .put(`/api/profiles/${card.id}`).set(auth(actor.token)).send(body);
      const restore = {status: 'active', relationshipStatus: '', archivedReason: ''};
      const list = async status => (await request(app).get('/api/profiles')
        .set(auth(admin.token)).query({status})).body.profiles.map(profile => profile._id);

      expect((await save(admin, mine, {
        relationshipStatus, partnerName: 'ב', partnerProfileId: partner.id,
      })).status).toBe(200);
      expect(await list('archived')).toEqual(expect.arrayContaining([mine.id, partner.id]));
      expect((await save(first, mine, restore)).status).toBe(400);
      expect((await Profile.findById(partner.id)).partnerProfileId).toBe(mine.id);
      expect((await save(first, mine, {...restore, maritalStatus: 'divorcedStatus'})).status).toBe(200);
      expect(await list('active')).toEqual([mine.id]);
      expect(await list('archived')).toEqual([partner.id]);
      expect(await Profile.findById(mine.id)).toMatchObject({
        status: 'active', maritalStatus: 'divorcedStatus', partnerProfileId: '',
      });
      expect(await Profile.findById(partner.id)).toMatchObject({
        status: 'archived', archivedReason: 'pending_status', partnerProfileId: '',
        partnerName: '', relationshipStatus: '', maritalStatus: 'singleStatus',
        assignedMatchmaker: second.user.id,
      });
      expect((await save(first, partner, {...restore, maritalStatus: 'singleStatus'})).status).toBe(403);
      expect((await save(second, partner, {city: 'חיפה'})).status).toBe(200);
      expect((await save(second, partner, restore)).status).toBe(400);
      expect(await list('active')).toEqual([mine.id]);
      expect((await save(second, partner, {...restore, maritalStatus: 'widowedStatus'})).status).toBe(200);
      expect(await list('archived')).toEqual([]);
      expect((await Profile.findById(partner.id)).maritalStatus).toBe('widowedStatus');
      expect((await Profile.findById(mine.id)).maritalStatus).toBe('divorcedStatus');
    },
  );

  test('the same matchmaker must restore each card separately', async () => {
    const {mine, partner, save} = await linkedPair();
    const restore = {status: 'active', relationshipStatus: '', maritalStatus: 'singleStatus'};
    expect((await save(mine.id, restore)).status).toBe(200);
    expect((await Profile.findById(partner.id)).status).toBe('archived');
    expect((await save(partner.id, restore)).status).toBe(200);
    expect((await Profile.findById(partner.id)).status).toBe('active');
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
      .set(auth(matchmaker.token))
      .send({maritalStatus: 'singleStatus'});

    expect((await Profile.findById(partner.id)).status).toBe('archived');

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
  test('candidate responses hide the matchmaker phone while staff keep the link', async () => {
    const session = await holder();
    const created = await request(app)
      .post('/api/profiles')
      .set(auth(session.token))
      .send(candidate('מועמד'));
    const path = `/api/profiles/${created.body.profile._id}`;
    const detail = await request(app).get(path).set(auth(session.token));
    const list = await request(app).get('/api/profiles').set(auth(session.token));
    const edit = await request(app).put(path).set(auth(session.token)).send({city: 'חיפה'});

    for (const profile of [created.body.profile, detail.body.profile, list.body.profiles[0], edit.body.profile]) {
      expect(profile.phone).toBe('0503999999');
      expect(profile).not.toHaveProperty('matcherPhone');
      expect(profile).not.toHaveProperty('matchmakerPhone');
    }
    const staffView = await request(app).get(path).set(auth(session.matchmaker.token));
    expect(staffView.body.profile.matcherPhone).toBe(session.matchmaker.user.phone);
  });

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
