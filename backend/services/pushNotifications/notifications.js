const Profile = require('../../models/Profile');
const {sendPushNotification} = require('./send');
const {getAdminTokens, getAllUserTokens} = require('./tokens');
const {normalizeRelationshipStatus} = require('./relationshipStatusText');

async function notifyProfileCreated(profile) {
  const profileName = profile.fullName || profile.name || 'כרטיס חדש';

  return sendPushNotification({
    title: 'כרטיס חדש נוסף',
    body: `${profileName} נוסף/ה למאגר השידוכים`,
    data: {
      type: 'profile_created',
      targetScreen: 'MatchCardsScreen',
      profileId: profile.id,
    },
  });
}

async function notifyContactRequestCreated(contactRequest) {
  const senderName = contactRequest.name || 'פונה חדש/ה';

  return sendPushNotification({
    title: 'פנייה חדשה',
    body: `${senderName} שלח/ה פנייה חדשה`,
    data: {
      type: 'contact_request_created',
      targetScreen: 'ContactRequestsScreen',
      requestId: contactRequest.id || '',
    },
    tokens: await getAdminTokens(),
  });
}

async function notifyProfileRelationshipStatus(profile, status) {
  const relationshipStatus = normalizeRelationshipStatus(status);
  const profileName = profile.fullName || profile.name || 'משודך/ת';
  let partnerName = profile.partnerName || '';

  if (!partnerName && profile.partnerProfileId) {
    const partner = await Profile.findById(profile.partnerProfileId);
    partnerName = partner?.fullName || partner?.name || '';
  }

  const statusText = relationshipStatus === 'married' ? 'התחתנו' : 'התארסו';
  const body = partnerName
    ? `${profileName} ו-${partnerName} ${statusText}`
    : `${profileName} ${statusText}`;

  return sendPushNotification({
    title: 'מזל טוב!',
    body,
    data: {
      type: 'relationship_status',
      targetScreen: 'ArchiveScreen',
      profileId: profile.id,
      partnerProfileId: profile.partnerProfileId || '',
      status: relationshipStatus,
    },
    tokens: await getAllUserTokens(),
  });
}

async function notifyRelationshipStatus(match, status) {
  const relationshipStatus = normalizeRelationshipStatus(status);
  const candidate =
    typeof match.candidate === 'object'
      ? match.candidate
      : await Profile.findById(match.candidate);
  const matchWith =
    typeof match.matchWith === 'object'
      ? match.matchWith
      : await Profile.findById(match.matchWith);

  if (!candidate || !matchWith) {
    return {successCount: 0, failureCount: 0};
  }

  const statusText = relationshipStatus === 'married' ? 'התחתנו' : 'התארסו';
  return sendPushNotification({
    title: 'מזל טוב!',
    body: `${candidate.fullName} ו-${matchWith.fullName} ${statusText}`,
    data: {
      type: 'relationship_status',
      targetScreen: 'ArchiveScreen',
      matchId: match.id,
      status: relationshipStatus,
    },
    tokens: await getAllUserTokens(),
  });
}

function formatMeetingDate(value) {
  const date = value ? new Date(value) : null;

  if (!date || Number.isNaN(date.getTime())) {
    return '';
  }

  return date.toLocaleDateString('he-IL', {
    timeZone: 'Asia/Jerusalem',
    day: 'numeric',
    month: 'numeric',
  });
}

async function notifyMeetingScheduled(profile, tokens) {
  const profileName = profile.fullName || profile.name || 'משודך/ת';
  const partnerName = profile.partnerName || '';
  const coupleText = partnerName
    ? `${profileName} ו-${partnerName}`
    : profileName;
  const details = [
    formatMeetingDate(profile.meetingDate),
    profile.meetingTime || '',
    profile.meetingLocation || '',
  ]
    .filter(Boolean)
    .join(', ');

  return sendPushNotification({
    title: 'נקבעה פגישה',
    body: details
      ? `${coupleText}: נקבעה פגישה (${details})`
      : `${coupleText}: נקבעה פגישה`,
    data: {
      type: 'meeting_scheduled',
      profileId: profile.id,
      meetingDate: profile.meetingDate || '',
      meetingTime: profile.meetingTime || '',
    },
    tokens,
  });
}

async function notifyMeetingReminder(profile, reminderType, tokens) {
  const profileName = profile.fullName || profile.name || 'משודך/ת';
  const partnerName = profile.partnerName || '';
  const meetingTime = profile.meetingTime || '';
  const location = profile.meetingLocation || '';
  const reminderText = reminderType === 'day' ? 'מחר' : 'בעוד שעתיים';
  const coupleText = partnerName
    ? `${profileName} ו-${partnerName}`
    : profileName;
  const details = [meetingTime, location].filter(Boolean).join(', ');

  return sendPushNotification({
    title: 'תזכורת לפגישה',
    body: details
      ? `${coupleText}: הפגישה ${reminderText} (${details})`
      : `${coupleText}: הפגישה ${reminderText}`,
    data: {
      type: 'meeting_reminder',
      reminderType,
      profileId: profile.id,
      meetingDate: profile.meetingDate || '',
      meetingTime,
    },
    tokens,
  });
}

module.exports = {
  notifyProfileCreated,
  notifyContactRequestCreated,
  notifyProfileRelationshipStatus,
  notifyRelationshipStatus,
  notifyMeetingReminder,
  notifyMeetingScheduled,
};
