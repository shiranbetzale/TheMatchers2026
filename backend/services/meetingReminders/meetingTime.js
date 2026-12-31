const {
  getMeetingDateTime: getIsraelMeetingDateTime,
} = require('../../routes/matches/helpers');

function normalizePhone(phone) {
  const normalizedPhone = String(phone || '').replace(/\D/g, '');

  if (normalizedPhone.startsWith('972')) {
    return `0${normalizedPhone.slice(3)}`;
  }

  return normalizedPhone;
}

// Meeting times are Israel wall-clock times, whatever the server's time zone.
// One implementation is shared with the meeting rules (routes/matches/helpers).
function getMeetingDateTime(profile) {
  return getIsraelMeetingDateTime({
    meetingDate: profile.meetingDate,
    meetingTime: String(profile.meetingTime || '').trim(),
  });
}

function getReminderMeetingKey(meetingDateTime) {
  return meetingDateTime.toISOString();
}

module.exports = {
  normalizePhone,
  getMeetingDateTime,
  getReminderMeetingKey,
};

// Describes the meeting fields a user can change. Two saves with the same
// snapshot are the same meeting, so an unrelated edit does not re-notify.
function getMeetingSnapshot(profile) {
  return [
    profile.meetingStatus,
    profile.meetingDate,
    profile.meetingTime,
    profile.meetingLocation,
  ]
    .map(value => String(value ?? '').trim())
    .join('|');
}

module.exports.getMeetingSnapshot = getMeetingSnapshot;
