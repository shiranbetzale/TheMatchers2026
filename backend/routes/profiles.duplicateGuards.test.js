const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {createTestApp, createAuthedUser} = require('../testUtils/testApp');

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
const invitationsRouter = require('./invitations');

const profilesApp = createTestApp('/api/profiles', profilesRouter);
const invitationsApp = createTestApp('/api/invitations', invitationsRouter);

const auth = token => ({Authorization: `Bearer ${token}`});

let counter = 0;
const matchmaker = async () => {
  counter += 1;
  return createAuthedUser(User, {
    role: 'matchmaker',
    phone: `05078${String(counter).padStart(5, '0')}`,
    email: `dup-guard${counter}@example.test`,
  });
};

beforeEach(() => {
  resetFakeFirestore();
  jest.clearAllMocks();
});

describe('duplicate candidates are refused when a profile is edited', () => {
  test('renaming a candidate onto an existing candidate of the same phone is refused', async () => {
    const {token, user} = await matchmaker();
    const phone = '0501234567';
    await Profile.create({fullName: 'רות כהן', phone, assignedMatchmaker: user.id});
    const other = await Profile.create({
      fullName: 'שרה לוי',
      phone,
      assignedMatchmaker: user.id,
    });

    const response = await request(profilesApp)
      .put(`/api/profiles/${other.id}`)
      .set(auth(token))
      .send({fullName: 'רות כהן', phone});

    expect(response.status).toBe(409);
    expect(response.body.error).toBe('candidate_already_exists');
    const stored = await Profile.findById(other.id);
    expect(stored.fullName).toBe('שרה לוי');
  });

  test('changing a candidate phone onto an existing candidate with the same name is refused', async () => {
    const {token, user} = await matchmaker();
    await Profile.create({fullName: 'רות כהן', phone: '0509999999', assignedMatchmaker: user.id});
    const mover = await Profile.create({
      fullName: 'רות כהן',
      phone: '0501111111',
      assignedMatchmaker: user.id,
    });

    const response = await request(profilesApp)
      .put(`/api/profiles/${mover.id}`)
      .set(auth(token))
      .send({phone: '0509999999'});

    expect(response.status).toBe(409);
    expect((await Profile.findById(mover.id)).phone).toBe('0501111111');
  });

  test('saving a candidate without changing name or phone is not a duplicate of itself', async () => {
    const {token, user} = await matchmaker();
    const phone = '0502222222';
    const candidate = await Profile.create({
      fullName: 'מיכל דוד',
      phone,
      assignedMatchmaker: user.id,
    });

    const response = await request(profilesApp)
      .put(`/api/profiles/${candidate.id}`)
      .set(auth(token))
      .send({fullName: 'מיכל דוד', phone, city: 'ירושלים'});

    expect(response.status).toBe(200);
    expect(response.body.profile.city).toBe('ירושלים');
  });

  test('a rename to a name that is not used for that phone is allowed', async () => {
    const {token, user} = await matchmaker();
    const phone = '0503333333';
    await Profile.create({fullName: 'אחת', phone, assignedMatchmaker: user.id});
    const candidate = await Profile.create({fullName: 'שתיים', phone, assignedMatchmaker: user.id});

    const response = await request(profilesApp)
      .put(`/api/profiles/${candidate.id}`)
      .set(auth(token))
      .send({fullName: 'שלוש', phone});

    expect(response.status).toBe(200);
    expect(response.body.profile.fullName).toBe('שלוש');
  });
});

describe('invitation claims respect duplicate prevention', () => {
  const createInvitation = async token =>
    (
      await request(invitationsApp)
        .post('/api/invitations')
        .set(auth(token))
        .send({})
    ).body.invitation;

  test('a claim that duplicates an existing candidate is refused and the code stays usable', async () => {
    const {token, user} = await matchmaker();
    const phone = '0504444444';
    await Profile.create({fullName: 'נועה ברק', phone, assignedMatchmaker: user.id});
    const invitation = await createInvitation(token);

    const refused = await request(invitationsApp).post('/api/invitations/claim').send({
      code: invitation.code,
      fullName: 'נועה ברק',
      phone,
    });

    expect(refused.status).toBe(409);
    expect(refused.body.error).toBe('candidate_already_exists');
    expect(await Profile.find({phone})).toHaveLength(1);

    // The refused claim gave the code back, so a valid claim still succeeds.
    const accepted = await request(invitationsApp).post('/api/invitations/claim').send({
      code: invitation.code,
      fullName: 'נועה אחרת',
      phone,
    });

    expect(accepted.status).toBe(201);
    expect(accepted.body.profile.assignedMatchmaker).toBe(user.id);
  });
});
