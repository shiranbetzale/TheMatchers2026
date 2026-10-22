const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {createTestApp, createAuthedUser} = require('../testUtils/testApp');

const request = require('supertest');
const User = require('../models/User');
const Invitation = require('../models/Invitation');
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
    expect(response.body.invitation.code).toHaveLength(8);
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
});
