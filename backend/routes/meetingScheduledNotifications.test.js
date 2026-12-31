const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {createTestApp, createAuthedUser} = require('../testUtils/testApp');

jest.mock('../services/pushNotifications', () => ({
  getUserTokens: jest.fn(async () => ['fake-token']),
  notifyProfileCreated: jest.fn(async () => ({successCount: 1, failureCount: 0})),
  notifyProfileRelationshipStatus: jest.fn(async () => ({successCount: 1, failureCount: 0})),
  notifyMeetingScheduled: jest.fn(async () => ({successCount: 1, failureCount: 0})),
}));

const request = require('supertest');
const User = require('../models/User');
const Profile = require('../models/Profile');
const profilesRouter = require('./profiles');
const {getMeetingSnapshot} = require('../services/meetingReminders/meetingTime');
const {
  getUserTokens,
  notifyMeetingScheduled,
} = require('../services/pushNotifications');

const app = createTestApp('/api/profiles', profilesRouter);

const meeting = {
  meetingStatus: 'busy',
  meetingDate: '2099-02-10',
  meetingTime: '19:00',
  meetingLocation: 'בית קפה',
};

beforeEach(() => {
  resetFakeFirestore();
  jest.clearAllMocks();
  getUserTokens.mockResolvedValue(['fake-token']);
  notifyMeetingScheduled.mockResolvedValue({successCount: 1, failureCount: 0});
});

async function setupCouple() {
  const {token, user} = await createAuthedUser(User, {role: 'matchmaker'});
  const male = await Profile.create({
    fullName: 'חתן פגישה',
    phone: '0500000601',
    gender: 'male',
    status: 'active',
    assignedMatchmaker: user.id,
  });
  const female = await Profile.create({
    fullName: 'כלה פגישה',
    phone: '0500000602',
    gender: 'female',
    status: 'active',
    assignedMatchmaker: user.id,
  });
  // App accounts of the participants, found by phone (role 'user').
  await User.create({fullName: 'חתן', phone: '0500000601', role: 'user', isActive: true});
  await User.create({fullName: 'כלה', phone: '0500000602', role: 'user', isActive: true});

  return {token, male, female};
}

describe('meeting scheduled notifications', () => {
  test('notifies both participants when a meeting is set', async () => {
    const {token, male, female} = await setupCouple();
    await request(app)
      .put(`/api/profiles/${male.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({...meeting, partnerProfileId: female.id, partnerName: 'כלה פגישה'});

    expect(notifyMeetingScheduled).toHaveBeenCalledTimes(1);
    expect(notifyMeetingScheduled).toHaveBeenCalledWith(
      expect.objectContaining({id: male.id, meetingTime: '19:00'}),
      ['fake-token'],
      expect.objectContaining({id: female.id}),
      false,
    );
    // Recipients: both participants' app accounts plus the assigned matchmaker.
    const userIds = getUserTokens.mock.calls[0][0];
    expect(userIds).toHaveLength(3);
  });

  test('does not notify again for an unrelated edit of the same meeting', async () => {
    const {token, male, female} = await setupCouple();
    await request(app)
      .put(`/api/profiles/${male.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({...meeting, partnerProfileId: female.id, partnerName: 'כלה פגישה'});

    const second = await request(app)
      .put(`/api/profiles/${male.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({...meeting, notes: 'unrelated note'});

    expect(second.status).toBe(200);
    expect(notifyMeetingScheduled).toHaveBeenCalledTimes(1);
  });

  test('notifies again when the meeting time changes', async () => {
    const {token, male, female} = await setupCouple();
    await request(app)
      .put(`/api/profiles/${male.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({...meeting, partnerProfileId: female.id, partnerName: 'כלה פגישה'});

    await request(app)
      .put(`/api/profiles/${male.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({...meeting, meetingTime: '20:30', reschedule: true});

    expect(notifyMeetingScheduled).toHaveBeenCalledTimes(2);
    expect(notifyMeetingScheduled).toHaveBeenLastCalledWith(
      expect.objectContaining({meetingTime: '20:30'}), ['fake-token'],
      expect.objectContaining({id: female.id}), true,
    );
  });

  test('does not notify when the meeting is cleared', async () => {
    const {token, male, female} = await setupCouple();
    await request(app)
      .put(`/api/profiles/${male.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({...meeting, partnerProfileId: female.id, partnerName: female.fullName})
      .expect(200);
    expect(notifyMeetingScheduled).toHaveBeenCalledTimes(1);
    notifyMeetingScheduled.mockClear();

    await request(app)
      .put(`/api/profiles/${male.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({meetingStatus: 'available', meetingDate: '', meetingTime: '', meetingLocation: ''})
      .expect(200);

    expect(notifyMeetingScheduled).not.toHaveBeenCalled();
  });

  test('a failing push does not fail the save', async () => {
    const {token, male} = await setupCouple();
    notifyMeetingScheduled.mockRejectedValueOnce(new Error('fcm down'));

    const response = await request(app)
      .put(`/api/profiles/${male.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send(meeting);

    expect(response.status).toBe(200);
    const saved = await Profile.findById(male.id);
    expect(saved.meetingTime).toBe('19:00');
  });
});

describe('getMeetingSnapshot', () => {
  test('is equal for the same meeting and differs when a meeting field changes', () => {
    const base = {...meeting};
    expect(getMeetingSnapshot(base)).toBe(getMeetingSnapshot({...meeting, notes: 'x'}));
    expect(getMeetingSnapshot(base)).not.toBe(
      getMeetingSnapshot({...meeting, meetingLocation: 'אחר'}),
    );
  });
});
