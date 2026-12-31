const {sendPushNotification} = require('./send');
const {getAdminTokens, getProfileStaffTokens} = require('./tokens');
const {normalizeRelationshipStatus} = require('./relationshipStatusText');

const Profile = require('../../models/Profile');
const {relationshipContent, meetingContent} = require('./content');

// Missing or unavailable profiles must not prevent the original notification.
async function readProfile(id) {
  if (!id) return null;
  try {
    return await Profile.findById(id);
  } catch {
    return null;
  }
}

async function notifyProfileCreated(profile) {
  return sendPushNotification({
    title: 'כרטיס חדש נוסף',
    body: 'נוסף כרטיס חדש למאגר השידוכים',
    data: {
      type: 'profile_created',
      targetScreen: 'MatchCardsScreen',
      profileId: profile.id,
    },
  });
}

async function notifyContactRequestCreated(contactRequest) {
  return sendPushNotification({
    title: 'פנייה חדשה',
    body: 'התקבלה פנייה חדשה',
    data: {
      type: 'contact_request_created',
      targetScreen: 'ContactRequestsScreen',
      requestId: contactRequest.id || '',
    },
    tokens: await getAdminTokens(),
  });
}

async function sendRelationship(status, profile, partner, ids) {
  const {title, body, titleEn, bodyEn} = relationshipContent(
    status,
    profile,
    partner,
  );
  return sendPushNotification({
    title,
    body,
    data: {
      type: 'relationship_status',
      targetScreen: 'ArchiveScreen',
      ...ids,
      status,
      titleEn,
      bodyEn,
    },
    // Only the staff who may see these two profiles. Never every device.
    tokens: await getProfileStaffTokens([profile, partner]),
  });
}

async function notifyProfileRelationshipStatus(profile, status) {
  const partner = profile.partnerOutsideApp
    ? null
    : await readProfile(profile.partnerProfileId);
  return sendRelationship(
    normalizeRelationshipStatus(status),
    profile,
    partner || {fullName: profile.partnerName},
    {profileId: profile.id},
  );
}

async function notifyRelationshipStatus(match, status) {
  const [candidate, partner] = await Promise.all([
    readProfile(match.candidate),
    readProfile(match.matchWith),
  ]);
  return sendRelationship(
    normalizeRelationshipStatus(status),
    candidate,
    partner,
    {matchId: match.id},
  );
}

function sendMeeting(kind, profile, partner, tokens, data) {
  const {title, body, titleEn, bodyEn} = meetingContent(
    kind,
    profile,
    partner || {fullName: profile.partnerName},
  );
  return sendPushNotification({
    title,
    body,
    data: {...data, profileId: profile.id, titleEn, bodyEn},
    tokens,
  });
}

function notifyMeetingScheduled(profile, tokens, partner, rescheduled = false) {
  return sendMeeting(
    rescheduled ? 'rescheduled' : 'scheduled',
    profile,
    partner,
    tokens,
    {
      type: 'meeting_scheduled',
    },
  );
}

function notifyMeetingReminder(profile, reminderType, tokens, partner) {
  return sendMeeting('reminder', profile, partner, tokens, {
    type: 'meeting_reminder',
    reminderType,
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
