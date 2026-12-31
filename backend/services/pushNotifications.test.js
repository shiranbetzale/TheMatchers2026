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
  getUserTokens,
  getProfileStaffTokens,
  sendPushNotification,
  notifyProfileCreated,
  notifyProfileRelationshipStatus,
  notifyRelationshipStatus,
  notifyMeetingReminder,
  notifyMeetingScheduled,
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
  await DeviceToken.create({user: user.id, token: tokenValue, lastSeenAt: new Date()});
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

  test('getUserTokens never returns tokens of a deleted or deactivated account', async () => {
    const active = await createUserWithToken('user', 'token-active');
    const inactive = await createUserWithToken('matchmaker', 'token-inactive');
    inactive.isActive = false;
    await inactive.save();
    await DeviceToken.create({user: 'deleted-user-id', token: 'token-deleted', lastSeenAt: new Date()});

    const tokens = await getUserTokens([active.id, inactive.id, 'deleted-user-id']);
    expect(tokens).toEqual(['token-active']);
  });

  test('getUserTokens keeps candidate accounts, which are not User documents', async () => {
    await DeviceToken.create({user: 'candidate-0500000001', token: 'token-candidate', lastSeenAt: new Date()});

    expect(await getUserTokens(['candidate-0500000001'])).toEqual(['token-candidate']);
  });

  test('getProfileStaffTokens returns only admins and the matchmakers assigned to the profiles', async () => {
    const admin = await createUserWithToken('admin', 'token-admin-staff');
    const assigned = await createUserWithToken('matchmaker', 'token-assigned');
    await createUserWithToken('matchmaker', 'token-unrelated');
    await createUserWithToken('user', 'token-candidate-other');
    const profile = {id: 'p1', assignedMatchmaker: assigned.id};

    const tokens = await getProfileStaffTokens([profile]);
    expect(tokens.sort()).toEqual(['token-admin-staff', 'token-assigned'].sort());
    expect(tokens).not.toContain('token-unrelated');
    expect(tokens).not.toContain('token-candidate-other');
    expect(admin.role).toBe('admin');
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

  test('marriage uses first words only and preserves profile navigation and audience', async () => {
    const assigned = await createUserWithToken('matchmaker', 'token-relationship');
    await createUserWithToken('user', 'token-candidate-not-notified');
    const partner = await Profile.create({fullName: '  ', name: ' נועה לוי ', phone: '0500000200'});
    await notifyProfileRelationshipStatus(
      {id: 'profile-2', fullName: '  דוד  כהן ', partnerProfileId: partner.id, assignedMatchmaker: assigned.id},
      'married',
    );

    const call = sendEachForMulticast.mock.calls[0][0];
    expect(call.notification).toBeUndefined();
    expect(call.tokens).toEqual(['token-relationship']);
    expect(call.data).toMatchObject({
      type: 'relationship_status', targetScreen: 'ArchiveScreen', profileId: 'profile-2',
      status: 'married', body: 'דוד ונועה התחתנו!', bodyEn: 'דוד and נועה got married!',
    });
    expect(JSON.stringify(call)).not.toMatch(/כהן|לוי|0500000200/);
  });

  test('engagement reads the two match profiles without changing their names', async () => {
    const mm = await createUserWithToken('matchmaker', 'token-mm');
    const a = await Profile.create({fullName: 'Sam Jones', assignedMatchmaker: mm.id});
    const b = await Profile.create({name: 'Alex Smith', assignedMatchmaker: mm.id});
    await notifyRelationshipStatus({id: 'match-1', candidate: a.id, matchWith: b.id}, 'engaged');
    const {data} = sendEachForMulticast.mock.calls[0][0];
    expect(data).toMatchObject({matchId: 'match-1', bodyEn: 'Sam and Alex got engaged!'});
    expect(JSON.stringify(data)).not.toMatch(/Jones|Smith/);
    expect((await Profile.findById(a.id)).fullName).toBe('Sam Jones');
  });

  test.each(['scheduled', 'rescheduled', 'reminder'])('%s includes only approved details', async kind => {
    const profile = {
      id: 'a', fullName: '  Sam  Jones', partnerName: 'Alex Smith',
      meetingDate: '2030-01-01T22:00:00.000Z', meetingTime: '19:45',
      meetingLocation: 'Private Street', phone: '0500000000', images: ['private.jpg'],
    };
    if (kind === 'reminder') {
      await notifyMeetingReminder(profile, 'hour', ['token']);
    } else {
      await notifyMeetingScheduled(profile, ['token'], {name: 'Alex Smith'}, kind === 'rescheduled');
    }
    const {data, tokens} = sendEachForMulticast.mock.calls[0][0];
    expect(tokens).toEqual(['token']);
    expect(data.titleEn).toBe('Meeting ' + kind);
    expect(data.bodyEn).toBe(kind === 'reminder'
      ? 'Sam and Alex · 19:45' : 'Sam and Alex · 02/01/2030 · 19:45');
    expect(data.type).toBe(kind === 'reminder' ? 'meeting_reminder' : 'meeting_scheduled');
    expect(JSON.stringify(data)).not.toMatch(/Jones|Smith|Private Street|0500000000|private.jpg/);
  });

  test('missing or malformed names produce generic text and never echo arbitrary time data', async () => {
    await notifyMeetingReminder({id: 'a', fullName: '0500000000', meetingTime: '19:00 Main Street'}, 'hour', ['token']);
    expect(sendEachForMulticast.mock.calls[0][0].data).toMatchObject({
      body: 'בני הזוג', bodyEn: 'The couple', reminderType: 'hour',
    });
  });

  test('cancellation copy omits date and time and does not trigger a send', () => {
    const {meetingContent} = require('./pushNotifications/content');
    const content = meetingContent('cancelled',
      {fullName: 'דוד כהן', meetingTime: '19:00'}, {fullName: 'נועה לוי'});
    expect(content).toEqual({
      title: 'הפגישה בוטלה', body: 'דוד ונועה',
      titleEn: 'Meeting cancelled', bodyEn: 'דוד and נועה',
    });
    expect(sendEachForMulticast).not.toHaveBeenCalled();
  });

  test('a token that has not been seen for 30 days is not a push target', async () => {
    const stale = await User.create({fullName: 'ישן', phone: '0500000300', role: 'matchmaker', isActive: true});
    await DeviceToken.create({
      user: stale.id,
      token: 'token-stale',
      lastSeenAt: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000),
    });

    expect(await getMatchmakerTokens()).toEqual([]);
  });
});
