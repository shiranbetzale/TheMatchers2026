process.env.TZ = 'UTC';

const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');

jest.mock('./pushNotifications', () => ({
  getUserTokens: jest.fn(async () => ['fake-token']),
  notifyMeetingReminder: jest.fn(async () => ({successCount: 1, failureCount: 0})),
}));

const Profile = require('../models/Profile');
const {processMeetingReminders} = require('./meetingReminders');
const {getUserTokens, notifyMeetingReminder} = require('./pushNotifications');

// 12:00 in Israel. Meeting times below are Israel wall-clock times.
const NOW = new Date(Date.UTC(2026, 0, 15, 10, 0, 0));

beforeEach(() => {
  resetFakeFirestore();
  jest.clearAllMocks();
  getUserTokens.mockResolvedValue(['fake-token']);
  notifyMeetingReminder.mockResolvedValue({successCount: 1, failureCount: 0});
  jest.useFakeTimers();
  jest.setSystemTime(NOW);
});

afterEach(() => {
  jest.useRealTimers();
});

describe('processMeetingReminders', () => {
  test('sends an "hour" reminder for a meeting starting within the next hour', async () => {
    const profile = await Profile.create({
      fullName: 'פגישה בעוד חצי שעה',
      phone: '0500000300',
      meetingStatus: 'busy',
      meetingDate: '2026-01-15',
      meetingTime: '12:30',
      assignedMatchmaker: 'mm-1',
    });

    await processMeetingReminders();

    expect(notifyMeetingReminder).toHaveBeenCalledWith(
      expect.objectContaining({id: profile.id}),
      'hour',
      ['fake-token'],
      undefined,
    );
    const updated = await Profile.findById(profile.id);
    expect(updated.meetingReminderHourFor).toBeTruthy();
  });

  test('sends the "hour" reminder two hours before the meeting, not earlier', async () => {
    const profile = await Profile.create({
      fullName: 'פגישה בעוד שעה וחצי',
      phone: '0500000303',
      meetingStatus: 'busy',
      meetingDate: '2026-01-15',
      meetingTime: '13:30',
      assignedMatchmaker: 'mm-1',
    });

    await processMeetingReminders();

    expect(notifyMeetingReminder).toHaveBeenCalledWith(
      expect.objectContaining({id: profile.id}),
      'hour',
      ['fake-token'],
      undefined,
    );
  });

  test('sends no reminder for a meeting more than two hours away', async () => {
    await Profile.create({
      fullName: 'פגישה בעוד חמש שעות',
      phone: '0500000301',
      meetingStatus: 'busy',
      meetingDate: '2026-01-15',
      meetingTime: '17:00',
      assignedMatchmaker: 'mm-1',
    });

    await processMeetingReminders();

    expect(notifyMeetingReminder).not.toHaveBeenCalled();
  });

  test('skips a meeting that already happened', async () => {
    await Profile.create({
      fullName: 'פגישה שעברה',
      phone: '0500000302',
      meetingStatus: 'busy',
      meetingDate: '2026-01-14',
      meetingTime: '10:00',
      assignedMatchmaker: 'mm-1',
    });

    await processMeetingReminders();

    expect(notifyMeetingReminder).not.toHaveBeenCalled();
  });

  test('skips a meeting more than 24 hours away', async () => {
    await Profile.create({
      fullName: 'פגישה בעוד יומיים',
      phone: '0500000303',
      meetingStatus: 'busy',
      meetingDate: '2026-01-17',
      meetingTime: '10:00',
      assignedMatchmaker: 'mm-1',
    });

    await processMeetingReminders();

    expect(notifyMeetingReminder).not.toHaveBeenCalled();
  });

  test('sends a single combined reminder for a mutual meeting between two partners', async () => {
    const male = await Profile.create({
      fullName: 'חתן',
      phone: '0500000304',
      meetingStatus: 'busy',
      meetingDate: '2026-01-15',
      meetingTime: '12:30',
      assignedMatchmaker: 'mm-1',
    });
    const female = await Profile.create({
      fullName: 'כלה',
      phone: '0500000305',
      meetingStatus: 'busy',
      meetingDate: '2026-01-15',
      meetingTime: '12:30',
      assignedMatchmaker: 'mm-2',
      partnerProfileId: male.id,
    });
    male.partnerProfileId = female.id;
    await male.save();

    await processMeetingReminders();

    expect(notifyMeetingReminder).toHaveBeenCalledTimes(1);
    expect(notifyMeetingReminder).toHaveBeenCalledWith(
      expect.objectContaining({id: male.id}), 'hour', ['fake-token'],
      expect.objectContaining({id: female.id}),
    );
    const updatedMale = await Profile.findById(male.id);
    const updatedFemale = await Profile.findById(female.id);
    expect(updatedMale.meetingReminderHourFor).toBe(updatedFemale.meetingReminderHourFor);
  });

  test('does not resend a reminder that was already sent for the same meeting', async () => {
    const meetingDateTime = new Date(Date.UTC(2026, 0, 15, 10, 30, 0));
    await Profile.create({
      fullName: 'תזכורת נשלחה',
      phone: '0500000306',
      meetingStatus: 'busy',
      meetingDate: '2026-01-15',
      meetingTime: '12:30',
      assignedMatchmaker: 'mm-1',
      meetingReminderHourFor: meetingDateTime.toISOString(),
    });

    await processMeetingReminders();

    expect(notifyMeetingReminder).not.toHaveBeenCalled();
  });

  test('skips profiles that are not marked busy', async () => {
    await Profile.create({
      fullName: 'לא תפוס',
      phone: '0500000307',
      meetingStatus: 'available',
      assignedMatchmaker: 'mm-1',
    });

    await processMeetingReminders();

    expect(notifyMeetingReminder).not.toHaveBeenCalled();
  });
});
