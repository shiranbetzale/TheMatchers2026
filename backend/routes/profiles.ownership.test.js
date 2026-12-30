const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {createTestApp, createAuthedUser, createCandidateSession} = require('../testUtils/testApp');

jest.mock('../services/pushNotifications', () => ({
  notifyProfileCreated: jest.fn(async () => ({successCount: 1, failureCount: 0})),
  notifyProfileRelationshipStatus: jest.fn(async () => ({
    successCount: 1,
    failureCount: 0,
  })),
}));

const request = require('supertest');
const User = require('../models/User');
const Profile = require('../models/Profile');
const profilesRouter = require('./profiles');

const app = createTestApp('/api/profiles', profilesRouter);
const auth = token => ({Authorization: `Bearer ${token}`});

let counter = 0;
// A candidate account holder: signed in through its own matchmaker, the way
// the candidate login issues the session.
const accountHolder = async (phone, label) => {
  const matchmaker = await createAuthedUser(User, {
    role: 'matchmaker',
    phone: `05066${String(counter).padStart(5, '0')}`,
    email: `matchmaker-${label}-${counter}@example.test`,
  });
  return createCandidateSession(User, {matchmaker, phone});
};

const account = (role, overrides = {}) => {
  counter += 1;
  if (role === 'user') {
    return accountHolder(`05033${String(counter).padStart(5, '0')}`, 'own');
  }
  return createAuthedUser(User, {
    role,
    phone: `05033${String(counter).padStart(5, '0')}`,
    email: `${role}-own-${counter}@example.test`,
    ...overrides,
  });
};

const child = (fullName, extra = {}) => ({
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

const createAs = (token, body) =>
  request(app).post('/api/profiles').set(auth(token)).send(body);

const editAs = (token, id, body) =>
  request(app).put(`/api/profiles/${id}`).set(auth(token)).send(body);

// A profile stored directly, for setups that need a specific owner or matchmaker.
const storeProfile = (fields) =>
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

describe('an account holder cannot overwrite another account holder\'s profile', () => {
  test('editing another account holder\'s child by id is forbidden and leaves it unchanged', async () => {
    const holderA = await account('user');
    const holderB = await account('user');
    const victim = await createAs(holderB.token, child('ילדה של ב'));

    const response = await editAs(holderA.token, victim.body.profile._id, {
      fullName: 'נדרסה',
      phone: '0503000001',
    });

    expect(response.status).toBe(403);
    const stored = await Profile.findById(victim.body.profile._id);
    expect(stored.fullName).toBe('ילדה של ב');
    expect(stored.ownerUserId).toBe(holderB.user.id);
  });

  test('a client-sent _id cannot redirect an edit to another profile', async () => {
    const holderA = await account('user');
    const holderB = await account('user');
    const victim = await createAs(holderB.token, child('יעל ב'));
    const own = await createAs(holderA.token, child('יעל א'));
    const victimId = victim.body.profile._id;

    const response = await editAs(holderA.token, own.body.profile._id, {
      _id: victimId,
      id: victimId,
      fullName: 'שונה',
    });

    expect(response.status).toBe(200);
    expect(response.body.profile._id).toBe(own.body.profile._id);
    expect((await Profile.findById(victimId)).fullName).toBe('יעל ב');
    expect((await Profile.findById(own.body.profile._id)).fullName).toBe('שונה');
  });

  test('ownership fields sent on edit are ignored', async () => {
    const holderA = await account('user');
    const holderB = await account('user');
    const own = await createAs(holderA.token, child('רות'));

    const response = await editAs(holderA.token, own.body.profile._id, {
      ownerUserId: holderB.user.id,
      createdAt: '2001-01-01T00:00:00.000Z',
      relationshipNotifiedStatus: 'married',
    });

    expect(response.status).toBe(200);
    const stored = await Profile.findById(own.body.profile._id);
    expect(stored.ownerUserId).toBe(holderA.user.id);
    expect(stored.relationshipNotifiedStatus).toBeFalsy();
  });
});

describe('profile creation uses server-generated ids', () => {
  test('a client-chosen _id never overwrites an existing profile', async () => {
    const holderA = await account('user');
    const holderB = await account('user');
    const victim = await createAs(holderB.token, child('מטרה'));
    const victimId = victim.body.profile._id;

    const response = await createAs(holderA.token, child('חדשה', {_id: victimId, id: victimId}));

    expect(response.status).toBe(201);
    expect(response.body.profile._id).not.toBe(victimId);
    expect((await Profile.findById(victimId)).fullName).toBe('מטרה');
  });

  test('a client-sent ownerUserId is ignored on create', async () => {
    const holderA = await account('user');
    const holderB = await account('user');

    const response = await createAs(holderA.token, child('ללא בעלים', {ownerUserId: holderB.user.id}));

    expect(response.status).toBe(201);
    expect(response.body.profile.ownerUserId).toBe(holderA.user.id);
  });

  test('a matchmaker cannot set ownership or the document id', async () => {
    const matchmaker = await account('matchmaker');
    const holder = await account('user');
    const victim = await createAs(holder.token, child('ילדה'));

    const response = await createAs(matchmaker.token, child('של שדכן', {
      _id: victim.body.profile._id,
      ownerUserId: holder.user.id,
    }));

    expect(response.status).toBe(201);
    expect(response.body.profile.ownerUserId).toBe('');
    expect((await Profile.findById(victim.body.profile._id)).ownerUserId).toBe(holder.user.id);
  });

  test('an account holder cannot link a partner it does not own on create', async () => {
    const holderA = await account('user');
    const holderB = await account('user');
    const otherChild = await createAs(holderB.token, child('בת של ב'));

    const response = await createAs(holderA.token, child('בן של א', {
      partnerProfileId: otherChild.body.profile._id,
    }));

    expect(response.status).toBe(403);
    expect(response.body.error).toBe('partner_forbidden');
  });
});

describe('partner links for staff', () => {
  test('a matchmaker cannot link a partner assigned to another matchmaker', async () => {
    const m1 = await account('matchmaker');
    const m2 = await account('matchmaker');
    const mine = await storeProfile({assignedMatchmaker: m1.user.id, fullName: 'שלי'});
    const theirs = await storeProfile({assignedMatchmaker: m2.user.id, fullName: 'שלהם'});

    const response = await editAs(m1.token, mine.id, {
      relationshipStatus: 'engaged',
      partnerName: 'שלהם',
      partnerProfileId: theirs.id,
      partnerOutsideApp: false,
    });

    expect(response.status).toBe(403);
    expect(response.body.error).toBe('partner_forbidden');
    expect((await Profile.findById(mine.id)).status).toBe('active');
    expect((await Profile.findById(theirs.id)).status).toBe('active');
  });

  test('a matchmaker engaging two of its candidates does not need matching owners', async () => {
    const matchmaker = await account('matchmaker');
    const holder = await account('user');
    const holderChild = await storeProfile({
      fullName: 'בת הורה',
      ownerUserId: holder.user.id,
      assignedMatchmaker: matchmaker.user.id,
      gender: 'female',
    });
    const candidate = await storeProfile({
      fullName: 'חתן של שדכן',
      assignedMatchmaker: matchmaker.user.id,
      gender: 'male',
    });

    const response = await editAs(matchmaker.token, candidate.id, {
      relationshipStatus: 'engaged',
      partnerName: 'בת הורה',
      partnerProfileId: holderChild.id,
      partnerOutsideApp: false,
    });

    expect(response.status).toBe(200);
    expect((await Profile.findById(candidate.id)).status).toBe('archived');
    expect(await Profile.findById(holderChild.id)).toMatchObject({
      status: 'archived',
      relationshipStatus: 'engaged',
      partnerProfileId: candidate.id,
    });
  });

  test('an admin may link profiles that belong to different owners', async () => {
    const admin = await account('admin');
    const holderA = await account('user');
    const holderB = await account('user');
    const childA = await storeProfile({fullName: 'א', ownerUserId: holderA.user.id});
    const childB = await storeProfile({fullName: 'ב', ownerUserId: holderB.user.id});

    const response = await editAs(admin.token, childA.id, {
      relationshipStatus: 'married',
      partnerName: 'ב',
      partnerProfileId: childB.id,
      partnerOutsideApp: false,
    });

    expect(response.status).toBe(200);
    expect((await Profile.findById(childB.id)).status).toBe('archived');
  });

  test('a matchmaker\'s meeting update never changes a same-named profile it cannot access', async () => {
    const m1 = await account('matchmaker');
    const m2 = await account('matchmaker');
    const mine = await storeProfile({
      assignedMatchmaker: m1.user.id,
      fullName: 'שלי',
      partnerName: 'נציג אחר',
    });
    const theirs = await storeProfile({assignedMatchmaker: m2.user.id, fullName: 'נציג אחר'});

    const response = await editAs(m1.token, mine.id, {
      meetingStatus: 'busy',
      meetingDate: '2030-01-01',
      meetingTime: '10:00',
      meetingLocation: 'מקום',
    });

    // The partner is not accessible, so the meeting cannot be synced to it.
    // It is refused instead of saved for one profile only.
    expect(response.status).toBe(409);
    expect(response.body.error).toBe('partner_sync_required');
    expect((await Profile.findById(mine.id)).meetingStatus).toBeFalsy();
    expect((await Profile.findById(theirs.id)).meetingStatus).toBeFalsy();
  });
});

describe('an unchanged partner link does not block edits', () => {
  test('a matchmaker can still edit a candidate whose linked partner was reassigned', async () => {
    const m1 = await account('matchmaker');
    const m2 = await account('matchmaker');
    const mine = await storeProfile({assignedMatchmaker: m1.user.id, fullName: 'שלי'});
    const theirs = await storeProfile({assignedMatchmaker: m1.user.id, fullName: 'שלהם'});
    await editAs(m1.token, mine.id, {partnerName: 'שלהם', partnerProfileId: theirs.id});
    await Profile.findById(theirs.id).then(doc => {
      doc.assignedMatchmaker = m2.user.id;
      return doc.save();
    });

    const response = await editAs(m1.token, mine.id, {
      fullName: 'שלי מעודכנת',
      partnerName: 'שלהם',
      partnerProfileId: theirs.id,
    });

    expect(response.status).toBe(200);
    expect((await Profile.findById(mine.id)).fullName).toBe('שלי מעודכנת');
  });
});

describe('partner synchronization is atomic', () => {
  test('when saving the partner fails, the edited profile is not saved either', async () => {
    const matchmaker = await account('matchmaker');
    const mine = await storeProfile({assignedMatchmaker: matchmaker.user.id, fullName: 'לא יישמר'});
    const partner = await storeProfile({assignedMatchmaker: matchmaker.user.id, fullName: 'שותפה'});

    const saveSpy = jest
      .spyOn(Profile, '_writeVersionedDocuments')
      .mockRejectedValueOnce(new Error('partner write failed'));

    const response = await editAs(matchmaker.token, mine.id, {
      relationshipStatus: 'married',
      partnerName: 'שותפה',
      partnerProfileId: partner.id,
      partnerOutsideApp: false,
    });

    expect(response.status).toBe(500);
    expect((await Profile.findById(mine.id)).status).toBe('active');
    expect((await Profile.findById(partner.id)).status).toBe('active');
    saveSpy.mockRestore();
  });
});

describe('candidate permission is confirmed for every new candidate', () => {
  const confirmed = (extra = {}) => child(extra.fullName || 'מועמדת', extra);

  test('an account holder registers a candidate with its own confirmation and it is stored', async () => {
    const holder = await account('user');

    const response = await createAs(holder.token, confirmed({fullName: 'ראשונה'}));

    expect(response.status).toBe(201);
    const stored = await Profile.findById(response.body.profile._id);
    expect(stored.candidatePermissionConfirmedAt).toBeInstanceOf(Date);
  });

  test('a second consecutive candidate without its own confirmation is rejected', async () => {
    const holder = await account('user');
    const first = await createAs(holder.token, confirmed({fullName: 'ראשונה'}));
    expect(first.status).toBe(201);

    const second = await createAs(holder.token, child('שנייה', {candidatePermissionConfirmed: false}));

    expect(second.status).toBe(400);
    expect(second.body.error).toBe('candidate_permission_required');
    expect(await Profile.find({fullName: 'שנייה'})).toHaveLength(0);
  });

  test('a confirmation given for one candidate does not carry over to the next', async () => {
    const holder = await account('user');
    await createAs(holder.token, confirmed({fullName: 'ראשונה'}));

    const withoutConsent = await createAs(holder.token, {...child('שנייה'), candidatePermissionConfirmed: false});
    const withConsent = await createAs(holder.token, confirmed({fullName: 'שלישית'}));

    expect(withoutConsent.status).toBe(400);
    expect(withConsent.status).toBe(201);
    expect(await Profile.find({fullName: 'שלישית'})).toHaveLength(1);
  });

  test('only a boolean true counts as confirmation', async () => {
    const holder = await account('user');

    const response = await createAs(holder.token, {...child('מחרוזת'), candidatePermissionConfirmed: 'true'});

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('candidate_permission_required');
  });

  test('the confirmation timestamp cannot be written by the client', async () => {
    const holder = await account('user');
    const created = await createAs(holder.token, confirmed({fullName: 'זיוף'}));
    const id = created.body.profile._id;

    await editAs(holder.token, id, {candidatePermissionConfirmedAt: '2000-01-01T00:00:00.000Z'});

    const stored = await Profile.findById(id);
    expect(stored.candidatePermissionConfirmedAt.getFullYear()).toBeGreaterThan(2000);
  });

  test('matchmakers creating candidates are not asked for the account holder confirmation', async () => {
    const matchmaker = await account('matchmaker');

    const response = await createAs(matchmaker.token, child('של שדכן'));

    expect(response.status).toBe(201);
  });
});
