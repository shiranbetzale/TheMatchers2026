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
const {
  notifyProfileCreated,
  notifyProfileRelationshipStatus,
} = require('../services/pushNotifications');

const app = createTestApp('/api/profiles', profilesRouter);

const candidate = (fullName, phone, gender, extra = {}) => ({
  fullName,
  phone,
  gender,
  city: 'בני ברק',
  age: gender === 'male' ? 30 : 27,
  status: 'active',
  relationshipStatus: '',
  ...extra,
});

beforeEach(() => {
  resetFakeFirestore();
  jest.clearAllMocks();
});

describe('POST /api/profiles', () => {
  test('rejects creation when fullName or phone is missing', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});

    const missingName = await request(app)
      .post('/api/profiles')
      .set('Authorization', `Bearer ${token}`)
      .send({phone: '0500000014'});
    expect(missingName.status).toBe(400);
    expect(missingName.body.field).toBe('fullName');

    const missingPhone = await request(app)
      .post('/api/profiles')
      .set('Authorization', `Bearer ${token}`)
      .send({fullName: 'ללא טלפון'});
    expect(missingPhone.status).toBe(400);
    expect(missingPhone.body.field).toBe('phone');
  });

  test('rejects unauthenticated requests', async () => {
    const response = await request(app)
      .post('/api/profiles')
      .send(candidate('אין הרשאה', '0500000099', 'male'));
    expect(response.status).toBe(401);
  });

  test('creates a candidate as the assigned matchmaker and fires a push notification', async () => {
    const {token, user} = await createAuthedUser(User, {role: 'matchmaker'});

    const response = await request(app)
      .post('/api/profiles')
      .set('Authorization', `Bearer ${token}`)
      .send(candidate('משודך בדיקה', '0500000010', 'male'));

    expect(response.status).toBe(201);
    expect(response.body.profile).toMatchObject({
      fullName: 'משודך בדיקה',
      phone: '0500000010',
      status: 'active',
      assignedMatchmaker: user.id,
    });
    expect(notifyProfileCreated).toHaveBeenCalledTimes(1);
  });

  test('a candidate account is assigned to the matchmaker of its verified session', async () => {
    const matchmaker = await createAuthedUser(User, {
      role: 'matchmaker',
      phone: '0500000070',
      email: 'matchmaker-session@example.test',
    });
    const session = await createCandidateSession(User, {matchmaker, phone: '0500000080'});

    const response = await request(app)
      .post('/api/profiles')
      .set('Authorization', `Bearer ${session.token}`)
      .send({
        ...candidate('מועמד עצמאי', '0500000011', 'female'),
        candidatePermissionConfirmed: true,
        // Client-sent matchmaker details are ignored.
        assignedMatchmaker: 'someone-else',
        matcherPhone: '0509999999',
      });

    expect(response.status).toBe(201);
    expect(response.body.profile.assignedMatchmaker).toBe(String(matchmaker.user.id));
    expect(response.body.profile.phone).toBe('0500000011');
    expect(response.body.profile).not.toHaveProperty('matcherPhone');
    const stored = await Profile.findById(response.body.profile._id);
    expect(stored.matcherPhone).toBe('0500000070');
    expect(response.body.profile.ownerUserId).toBe('candidate-0500000080');
  });

  test('a login account without a matchmaker link cannot add a candidate', async () => {
    const {token} = await createAuthedUser(User, {role: 'user', phone: '0500000090'});

    const response = await request(app)
      .post('/api/profiles')
      .set('Authorization', `Bearer ${token}`)
      .send({
        ...candidate('מועמד ללא שדכן', '0500000011', 'female'),
        candidatePermissionConfirmed: true,
      });

    expect(response.status).toBe(403);
    expect(response.body.error).toBe('matchmaker_link_required');
    expect(await Profile.find({fullName: 'מועמד ללא שדכן'})).toHaveLength(0);
  });
});

describe('GET /api/profiles', () => {
  test('scope=mine only returns the caller\'s own candidates', async () => {
    const {token: tokenA, user: matchmakerA} = await createAuthedUser(User, {
      role: 'matchmaker',
      phone: '0500000020',
      email: 'a@example.com',
    });
    const {token: tokenB} = await createAuthedUser(User, {
      role: 'matchmaker',
      phone: '0500000021',
      email: 'b@example.com',
    });

    await Profile.create({
      ...candidate('שייך לא', '0500000030', 'male'),
      assignedMatchmaker: matchmakerA.id,
    });
    await Profile.create({
      ...candidate('שייך ב', '0500000031', 'male'),
      assignedMatchmaker: 'someone-else',
    });

    const mine = await request(app)
      .get('/api/profiles?scope=mine')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(mine.body.profiles).toHaveLength(1);
    expect(mine.body.profiles[0].fullName).toBe('שייך לא');

    const allForB = await request(app)
      .get('/api/profiles')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(allForB.body.profiles.map(item => item.fullName).sort()).toEqual([
      'שייך ב',
      'שייך לא',
    ]);
  });

  test('status=archived only returns archived/engaged/married candidates', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});

    await Profile.create(candidate('פעיל', '0500000040', 'male'));
    await Profile.create({
      ...candidate('בארכיון', '0500000041', 'male'),
      status: 'archived',
    });

    const archived = await request(app)
      .get('/api/profiles?status=archived')
      .set('Authorization', `Bearer ${token}`);

    expect(archived.body.profiles).toHaveLength(1);
    expect(archived.body.profiles[0].fullName).toBe('בארכיון');
  });
});

describe('GET /api/profiles/:id access control', () => {
  test('a matchmaker cannot access a profile assigned to someone else', async () => {
    const {token} = await createAuthedUser(User, {role: 'matchmaker'});
    const profile = await Profile.create({
      ...candidate('לא שלי', '0500000050', 'female'),
      assignedMatchmaker: 'someone-else',
    });

    const response = await request(app)
      .get(`/api/profiles/${profile.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(403);
  });

  test('admin can access any profile', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});
    const profile = await Profile.create({
      ...candidate('כרטיס כלשהו', '0500000051', 'female'),
      assignedMatchmaker: 'someone-else',
    });

    const response = await request(app)
      .get(`/api/profiles/${profile.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
  });

  test('returns 404 when the profile does not exist', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});

    const response = await request(app)
      .get('/api/profiles/does-not-exist')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(404);
  });
});

describe('PUT /api/profiles/:id relationship lifecycle', () => {
  test('marking as engaged archives both candidates and links them as partners', async () => {
    const {token, user} = await createAuthedUser(User, {role: 'matchmaker'});
    const male = await Profile.create({...candidate('חתן בדיקה', '0500000011', 'male'), assignedMatchmaker: user.id});
    const female = await Profile.create({...candidate('כלה בדיקה', '0500000012', 'female'), assignedMatchmaker: user.id});

    const matched = await request(app)
      .put(`/api/profiles/${male.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        relationshipStatus: 'engaged',
        partnerName: 'כלה בדיקה',
        partnerProfileId: female.id,
        partnerOutsideApp: false,
      });

    expect(matched.status).toBe(200);
    expect(matched.body.profile).toMatchObject({
      status: 'archived',
      archivedReason: 'engaged',
      relationshipStatus: 'engaged',
      partnerName: 'כלה בדיקה',
    });

    const archivedFemale = await Profile.findById(female.id);
    expect(archivedFemale).toMatchObject({
      status: 'archived',
      relationshipStatus: 'engaged',
      partnerName: 'חתן בדיקה',
      partnerProfileId: male.id,
    });
    expect(notifyProfileRelationshipStatus).toHaveBeenCalledTimes(1);
  });

  test('does not re-send the relationship push notification a second time', async () => {
    const {token, user} = await createAuthedUser(User, {role: 'matchmaker'});
    const male = await Profile.create({...candidate('חתן שני', '0500000013', 'male'), assignedMatchmaker: user.id});
    const female = await Profile.create({...candidate('כלה שנייה', '0500000014', 'female'), assignedMatchmaker: user.id});

    await request(app)
      .put(`/api/profiles/${male.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        relationshipStatus: 'engaged',
        partnerName: 'כלה שנייה',
        partnerProfileId: female.id,
      });

    notifyProfileRelationshipStatus.mockClear();

    const secondUpdate = await request(app)
      .put(`/api/profiles/${male.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({notes: 'no relationship change'});

    expect(secondUpdate.status).toBe(200);
    expect(notifyProfileRelationshipStatus).not.toHaveBeenCalled();
  });

  test('restoring an archived candidate clears match data and reactivates it', async () => {
    const {token, user} = await createAuthedUser(User, {role: 'matchmaker'});
    const profile = await Profile.create({...candidate('משודך לשחזור', '0500000015', 'male'), assignedMatchmaker: user.id});

    await request(app)
      .post(`/api/profiles/${profile.id}/archive`)
      .set('Authorization', `Bearer ${token}`)
      .send({reason: 'married'});

    const restored = await request(app)
      .put(`/api/profiles/${profile.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        status: 'active',
        maritalStatus: 'singleStatus',
        relationshipStatus: '',
        archivedReason: '',
        partnerName: '',
        partnerProfileId: '',
        partnerOutsideApp: false,
      });

    expect(restored.status).toBe(200);
    expect(restored.body.profile).toMatchObject({
      status: 'active',
      relationshipStatus: '',
      archivedReason: '',
    });
  });
});

describe('PATCH /api/profiles/:id/unarchive', () => {
  test('restores a profile to active with a single status', async () => {
    const {token, user} = await createAuthedUser(User, {role: 'matchmaker'});
    const profile = await Profile.create({
      ...candidate('בארכיון לשחזור', '0500000016', 'female'),
      assignedMatchmaker: user.id,
      status: 'archived',
      relationshipStatus: 'married',
    });

    const response = await request(app)
      .patch(`/api/profiles/${profile.id}/unarchive`)
      .set('Authorization', `Bearer ${token}`)
      .send({maritalStatus: 'singleStatus'});

    expect(response.status).toBe(200);
    expect(response.body.profile).toMatchObject({
      status: 'active',
      relationshipStatus: '',
      maritalStatus: 'singleStatus',
    });
  });
});

describe('DELETE /api/profiles/:id', () => {
  test('requires the admin role', async () => {
    const {token, user} = await createAuthedUser(User, {role: 'matchmaker'});
    const profile = await Profile.create({...candidate('לא ניתן למחיקה', '0500000017', 'male'), assignedMatchmaker: user.id});

    const response = await request(app)
      .delete(`/api/profiles/${profile.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(403);
  });

  test('deleting a profile unlinks any profile that pointed at it as a partner', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});
    const male = await Profile.create(candidate('נמחק', '0500000018', 'male'));
    const female = await Profile.create({
      ...candidate('נשארת', '0500000019', 'female'),
      partnerProfileId: male.id,
      partnerName: 'נמחק',
      relationshipStatus: 'engaged',
      status: 'archived',
    });

    const response = await request(app)
      .delete(`/api/profiles/${male.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);

    const updatedFemale = await Profile.findById(female.id);
    expect(updatedFemale).toMatchObject({
      partnerProfileId: '',
      partnerName: '',
      relationshipStatus: '',
      status: 'active',
    });
  });
});
