const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');

const sendEachForMulticast = jest.fn(async () => ({
  successCount: 1,
  failureCount: 0,
  responses: [{success: true}],
}));

jest.mock('firebase-admin', () => ({
  messaging: jest.fn(() => ({sendEachForMulticast})),
}));

const User = require('../models/User');
const DeviceToken = require('../models/DeviceToken');
const Profile = require('../models/Profile');
const {
  getMatchmakerTokens,
  getAdminTokens,
  getAllUserTokens,
  sendPushNotification,
  notifyProfileCreated,
  notifyProfileRelationshipStatus,
} = require('./pushNotifications');

beforeEach(() => {
  resetFakeFirestore();
  jest.clearAllMocks();
  sendEachForMulticast.mockResolvedValue({
    successCount: 1,
    failureCount: 0,
    responses: [{success: true}],
  });
});

async function createUserWithToken(role, tokenValue) {
  const user = await User.create({
    fullName: `User ${tokenValue}`,
    phone: `05${tokenValue}`,
    email: `${tokenValue}@example.com`,
    role,
    isActive: true,
  });
  await DeviceToken.create({user: user.id, token: tokenValue});
  return user;
}

describe('token collection helpers', () => {
  test('getMatchmakerTokens only returns tokens for active admins/matchmakers', async () => {
    await createUserWithToken('matchmaker', 'token-mm');
    await createUserWithToken('admin', 'token-admin');
    await createUserWithToken('user', 'token-candidate');

    const tokens = await getMatchmakerTokens();
    expect(tokens.sort()).toEqual(['token-admin', 'token-mm']);
  });

  test('getAdminTokens only returns tokens for admins', async () => {
    await createUserWithToken('matchmaker', 'token-mm-2');
    await createUserWithToken('admin', 'token-admin-2');

    const tokens = await getAdminTokens();
    expect(tokens).toEqual(['token-admin-2']);
  });

  test('getAllUserTokens returns every registered token', async () => {
    const user = await createUserWithToken('user', 'token-first');
    await DeviceToken.create({user: user.id, token: 'token-second'});

    const tokens = await getAllUserTokens();
    expect(tokens.sort()).toEqual(['token-first', 'token-second']);
  });

  test('device tokens are unique, so the same token cannot be registered twice', async () => {
    const user = await createUserWithToken('user', 'token-dupe');

    await expect(
      DeviceToken.create({user: user.id, token: 'token-dupe'}),
    ).rejects.toThrow('token is already in use');
  });
});

describe('sendPushNotification', () => {
  test('skips sending and returns zero counts when there are no tokens', async () => {
    const response = await sendPushNotification({
      title: 't',
      body: 'b',
      tokens: [],
    });

    expect(response).toEqual({successCount: 0, failureCount: 0});
    expect(sendEachForMulticast).not.toHaveBeenCalled();
  });

  test('sends to the provided tokens and prunes invalid ones', async () => {
    await DeviceToken.create({user: 'someone', token: 'valid-token'});
    await DeviceToken.create({user: 'someone', token: 'invalid-token'});
    sendEachForMulticast.mockResolvedValueOnce({
      successCount: 1,
      failureCount: 1,
      responses: [
        {success: true},
        {error: {code: 'messaging/registration-token-not-registered'}},
      ],
    });

    await sendPushNotification({
      title: 'Title',
      body: 'Body',
      tokens: ['valid-token', 'invalid-token'],
    });

    const remaining = await DeviceToken.find({});
    expect(remaining.map(item => item.token)).toEqual(['valid-token']);
  });
});

describe('notification builders', () => {
  test('notifyProfileCreated sends to matchmaker tokens with the right payload shape', async () => {
    await createUserWithToken('matchmaker', 'token-created');

    const response = await notifyProfileCreated({
      id: 'profile-1',
      fullName: 'מועמד חדש',
    });

    expect(response.successCount).toBe(1);
    expect(sendEachForMulticast).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({type: 'profile_created', profileId: 'profile-1'}),
      }),
    );
  });

  test('notifyProfileRelationshipStatus includes the partner name when resolvable', async () => {
    await createUserWithToken('user', 'token-relationship');
    const partner = await Profile.create({fullName: 'שותפ/ה', phone: '0500000200'});

    const response = await notifyProfileRelationshipStatus(
      {id: 'profile-2', fullName: 'מועמד', partnerProfileId: partner.id},
      'married',
    );

    expect(response.successCount).toBe(1);
    const call = sendEachForMulticast.mock.calls[0][0];
    expect(call.notification).toBeUndefined();
    expect(call.data.body).toContain('שותפ/ה');
  });
});
