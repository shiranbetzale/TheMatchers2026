jest.mock('../config/firebase', () => require('../testUtils/mockFirebaseConfig'));
jest.mock('./pushNotifications', () => ({
  getUserTokens: jest.fn(async () => ['token']),
  notifyMeetingReminder: jest.fn(),
}));

const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const Profile = require('../models/Profile');
const {notifyMeetingReminder} = require('./pushNotifications');
const {sendReminder} = require('./meetingReminders/sendReminder');

const meetingKey = '2027-01-06T16:00:00.000Z';
const meeting = {
  meetingStatus: 'busy',
  meetingDate: '2027-01-06T08:00:00.000Z',
  meetingTime: '18:00',
};

// Runs `change` on the stored profile while the reminder push is being sent,
// then lets the reminder record itself from its stale copy.
const remindDuring = async change => {
  const created = await Profile.create({fullName: 'א', city: 'ישן', ...meeting});
  const stale = await Profile.findById(created.id);
  notifyMeetingReminder.mockImplementation(async () => {
    const current = await Profile.findById(created.id);
    Object.assign(current, change);
    await current.save();
    return {successCount: 1};
  });

  await sendReminder(stale, 'hour', meetingKey, [stale]);

  return Profile.findById(created.id);
};

beforeEach(() => resetFakeFirestore());

test('an edit made during the send is kept, and the reminder is recorded', async () => {
  const stored = await remindDuring({city: 'חדש'});

  expect(stored.city).toBe('חדש');
  expect(stored.meetingReminderHourFor).toBe(meetingKey);
});

test.each([
  ['cancelled', {meetingStatus: 'available', meetingDate: '', meetingTime: ''}],
  ['moved', {meetingTime: '20:00'}],
])('a meeting %s during the send stays that way, with no marker', async (_name, change) => {
  const stored = await remindDuring(change);

  expect(stored).toMatchObject(change);
  expect(stored.meetingReminderHourFor).toBeFalsy();
});

test('a profile deleted during the send is not recreated', async () => {
  const created = await Profile.create({fullName: 'ב', ...meeting});
  notifyMeetingReminder.mockImplementation(async () => {
    await Profile.findByIdAndDelete(created.id);
    return {successCount: 1};
  });

  await sendReminder(created, 'hour', meetingKey, [created]);

  expect(await Profile.find({})).toHaveLength(0);
});
