const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {createTestApp, createAuthedUser} = require('../testUtils/testApp');

const request = require('supertest');
const User = require('../models/User');
const Invitation = require('../models/Invitation');
const Profile = require('../models/Profile');
const invitationsRouter = require('./invitations');

const app = createTestApp('/api/invitations', invitationsRouter);

beforeEach(() => {
  resetFakeFirestore();
});

describe('POST /api/invitations', () => {
  test('requires authentication', async () => {
    const response = await request(app).post('/api/invitations').send({});
    expect(response.status).toBe(401);
  });

  test('a matchmaker can generate an invitation code', async () => {
    const {token, user} = await createAuthedUser(User, {role: 'matchmaker'});

    const response = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${token}`)
      .send({});

    expect(response.status).toBe(201);
    expect(response.body.invitation).toMatchObject({
      status: 'pending',
      assignedMatchmaker: user.id,
    });
    expect(response.body.invitation.code).toMatch(/^[0-9a-f]{32}$/);
  });
});

describe('POST /api/invitations/claim', () => {
  test('creates a profile linked to the inviting matchmaker and marks the code claimed', async () => {
    const {token, user} = await createAuthedUser(User, {role: 'matchmaker'});
    const created = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    const {code} = created.body.invitation;

    const response = await request(app).post('/api/invitations/claim').send({
      code,
      fullName: 'מועמד מוזמן',
      phone: '0500000090',
      gender: 'male',
      city: 'חיפה',
      age: 28,
    });

    expect(response.status).toBe(201);
    expect(response.body.profile).toMatchObject({
      fullName: 'מועמד מוזמן',
      assignedMatchmaker: user.id,
    });

    const updatedInvitation = await Invitation.findOne({code});
    expect(updatedInvitation).toMatchObject({
      status: 'claimed',
      claimedByProfile: response.body.profile._id,
    });
  });

  test('rejects a code that was already claimed', async () => {
    const {token} = await createAuthedUser(User, {role: 'matchmaker'});
    const created = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    const {code} = created.body.invitation;

    await request(app).post('/api/invitations/claim').send({
      code,
      fullName: 'מועמד א',
      phone: '0500000091',
    });

    const secondClaim = await request(app).post('/api/invitations/claim').send({
      code,
      fullName: 'מועמד ב',
      phone: '0500000092',
    });

    expect(secondClaim.status).toBe(400);
  });

  test('rejects missing required fields', async () => {
    const response = await request(app).post('/api/invitations/claim').send({
      code: 'anything',
    });

    expect(response.status).toBe(400);
  });

  test('rejects an unknown code', async () => {
    const response = await request(app).post('/api/invitations/claim').send({
      code: 'DOESNOTEXIST',
      fullName: 'מועמד',
      phone: '0500000093',
    });

    expect(response.status).toBe(400);
  });

  test('rejects an expired code and creates no profile', async () => {
    const {user} = await createAuthedUser(User, {role: 'matchmaker'});
    await Invitation.create({
      code: 'a'.repeat(32),
      assignedMatchmaker: user.id,
      expiresAt: new Date(Date.now() - 1000),
    });

    const response = await request(app).post('/api/invitations/claim').send({
      code: 'a'.repeat(32),
      fullName: 'מועמד שפג',
      phone: '0500000094',
    });

    expect(response.status).toBe(400);
    expect((await Profile.find({})).length).toBe(0);
  });

  test('two simultaneous claims of one code create exactly one profile', async () => {
    const {user} = await createAuthedUser(User, {role: 'matchmaker'});
    await Invitation.create({
      code: 'b'.repeat(32),
      assignedMatchmaker: user.id,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    const claim = (name, phone) =>
      request(app).post('/api/invitations/claim').send({
        code: 'b'.repeat(32),
        fullName: name,
        phone,
      });

    const [first, second] = await Promise.all([
      claim('מועמד ראשון', '0500000095'),
      claim('מועמד שני', '0500000096'),
    ]);

    expect([first.status, second.status].sort()).toEqual([201, 400]);
    expect((await Profile.find({})).length).toBe(1);
  });

  test('a claim whose lease ended can be taken over, but not one still in progress', async () => {
    const {user} = await createAuthedUser(User, {role: 'matchmaker'});
    await Invitation.create({
      code: 'c'.repeat(32),
      assignedMatchmaker: user.id,
      status: 'claiming',
      claimToken: 'stale',
      claimLeaseUntil: new Date(Date.now() - 1000),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    const response = await request(app).post('/api/invitations/claim').send({
      code: 'c'.repeat(32),
      fullName: 'מועמד מהחזקה',
      phone: '0500000097',
    });

    expect(response.status).toBe(201);
    const invitation = await Invitation.findOne({code: 'c'.repeat(32)});
    expect(invitation.status).toBe('claimed');
  });

  test('a claim still holding its lease blocks another claim', async () => {
    const {user} = await createAuthedUser(User, {role: 'matchmaker'});
    await Invitation.create({
      code: 'd'.repeat(32),
      assignedMatchmaker: user.id,
      status: 'claiming',
      claimToken: 'active',
      claimLeaseUntil: new Date(Date.now() + 60 * 1000),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    const response = await request(app).post('/api/invitations/claim').send({
      code: 'd'.repeat(32),
      fullName: 'מועמד חסום',
      phone: '0500000098',
    });

    expect(response.status).toBe(400);
  });

  test('repeated claim attempts for one code are rate limited', async () => {
    const statuses = [];
    for (let attempt = 0; attempt < 11; attempt += 1) {
      const response = await request(app).post('/api/invitations/claim').send({
        code: 'e'.repeat(32),
        fullName: 'מועמד',
        phone: '0500000099',
      });
      statuses.push(response.status);
    }

    expect(statuses.slice(0, 10).every(status => status === 400)).toBe(true);
    expect(statuses[10]).toBe(429);
  });

  test('a code shorter than the minimum is refused without a lookup', async () => {
    const response = await request(app).post('/api/invitations/claim').send({
      code: 'abc',
      fullName: 'מועמד',
      phone: '0500000089',
    });

    expect(response.status).toBe(400);
  });
});
