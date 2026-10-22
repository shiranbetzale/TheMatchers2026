const Profile = require('../../models/Profile');

function getMeetingDateTime(match) {
  const meetingDate = match?.meetingDate ? new Date(match.meetingDate) : null;
  const timeMatch = String(match?.meetingTime || '').match(
    /^([01]\d|2[0-3]):([0-5]\d)$/,
  );

  if (!meetingDate || Number.isNaN(meetingDate.getTime()) || !timeMatch) {
    return null;
  }

  const dateParts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jerusalem',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(meetingDate);
  const getPart = type =>
    dateParts.find(datePart => datePart.type === type)?.value;
  const year = getPart('year');
  const month = getPart('month');
  const day = getPart('day');

  if (!year || !month || !day) {
    return null;
  }

  const offsetName = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jerusalem',
    timeZoneName: 'longOffset',
  })
    .formatToParts(meetingDate)
    .find(datePart => datePart.type === 'timeZoneName')?.value;
  const offset = String(offsetName || 'GMT+02:00').replace('GMT', '');

  return new Date(
    `${year}-${month}-${day}T${timeMatch[1]}:${timeMatch[2]}:00${offset}`,
  );
}

function hasCompletedMeeting(match) {
  const meetingDateTime = getMeetingDateTime(match);

  return (
    String(match?.meetingStatus || '') === 'busy' &&
    Boolean(meetingDateTime && meetingDateTime.getTime() <= Date.now())
  );
}

function serializeMatch(match) {
  const data = typeof match.toJSON === 'function' ? match.toJSON() : match;

  return {
    ...data,
    met: hasCompletedMeeting(data),
  };
}

async function loadProfiles(candidateId, matchWithId) {
  const [candidate, matchWith] = await Promise.all([
    Profile.findById(candidateId),
    Profile.findById(matchWithId),
  ]);
  return { candidate, matchWith };
}

function ensureAccess(user, profile) {
  return (
    user.role === 'admin' ||
    String(profile.assignedMatchmaker || '') === user.id ||
    String(profile.collaborationMatchmaker || '') === user.id
  );
}

module.exports = {
  getMeetingDateTime,
  hasCompletedMeeting,
  serializeMatch,
  loadProfiles,
  ensureAccess,
};
