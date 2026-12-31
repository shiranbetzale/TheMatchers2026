// The deployed server runs in UTC; meetings are entered in Israel time.
process.env.TZ = 'UTC';

jest.mock('../../config/firebase', () => require('../../testUtils/mockFirebaseConfig'));

const {getMeetingDateTime} = require('./meetingTime');

test.each([
  ['winter', '2027-01-06T08:00:00.000Z', '2027-01-06T16:00:00.000Z'],
  ['summer', '2027-07-06T08:00:00.000Z', '2027-07-06T15:00:00.000Z'],
  // Midnight in Israel is still the previous day in UTC.
  ['date picked at Israel midnight', '2027-01-05T22:00:00.000Z', '2027-01-06T16:00:00.000Z'],
])('18:00 is Israel time (%s)', (_name, meetingDate, expected) => {
  const result = getMeetingDateTime({meetingDate, meetingTime: ' 18:00 '});

  expect(result.toISOString()).toBe(expected);
});

test.each([
  [{meetingDate: '', meetingTime: '18:00'}],
  [{meetingDate: 'not-a-date', meetingTime: '18:00'}],
  [{meetingDate: '2027-01-06T08:00:00.000Z', meetingTime: '25:00'}],
])('an incomplete meeting has no time: %j', meeting => {
  expect(getMeetingDateTime(meeting)).toBeNull();
});
