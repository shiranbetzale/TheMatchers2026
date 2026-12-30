function normalizePhone(phone) {
  const normalizedPhone = String(phone || '').replace(/\D/g, '');

  if (normalizedPhone.startsWith('972')) {
    return `0${normalizedPhone.slice(3)}`;
  }

  return normalizedPhone;
}

function getMeetingDateTime(profile) {
  const meetingDate = profile.meetingDate ? new Date(profile.meetingDate) : null;
  const meetingTime = String(profile.meetingTime || '').trim();
  const match = meetingTime.match(/^([01]\d|2[0-3]):([0-5]\d)$/);

  if (!meetingDate || Number.isNaN(meetingDate.getTime()) || !match) {
    return null;
  }

  const meetingDateTime = new Date(meetingDate);
  meetingDateTime.setHours(Number(match[1]), Number(match[2]), 0, 0);

  return meetingDateTime;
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
