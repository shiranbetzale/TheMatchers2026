const {getProfileName, canManageMatchPair} = require('./helpers');

// Partner synchronization changes two profiles. Every change is staged in the
// request's ProfileWriteSet and committed as one batch. `context` is
// {user, writes}. Each partner is changed only when the acting user may manage
// the pair. A change that needs a partner, but cannot find an authorized one,
// is refused with an explicit error. It is never applied to one profile alone.

function partnerSyncError(message, code, status) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

// The partner is the profile named by partnerProfileId, and nothing else. A
// partner is never found by name: two profiles can share a name, and a name
// match could change the wrong candidate.
async function resolvePartnerProfile(profile, {user, writes}) {
  if (!profile || profile.partnerOutsideApp || !profile.partnerProfileId) {
    return null;
  }

  const partner = await writes.load(profile.partnerProfileId);

  if (partner && canManageMatchPair(user, profile, partner)) {
    return partner;
  }

  return null;
}

// A partner may be linked to one profile only. Linking to a partner that is
// already linked to another profile is refused, so no one-sided link is left.
function assertPartnerNotLinkedElsewhere(profile, partner) {
  if (
    partner &&
    partner.partnerProfileId &&
    String(partner.partnerProfileId) !== String(profile.id)
  ) {
    throw partnerSyncError(
      'The partner profile is already linked to another profile',
      'partner_already_linked',
      409,
    );
  }
}

// A relationship or a busy meeting names a partner. When the partner is not in
// the app, the profile says so (partnerOutsideApp). Otherwise an authorized
// partner must exist, or the change is refused.
function assertPartnerResolved(profile, partner, reason) {
  if (partner || profile.partnerOutsideApp || !profile.partnerName) {
    return;
  }

  throw partnerSyncError(
    `The partner profile for this ${reason} could not be found or is not accessible`,
    'partner_sync_required',
    409,
  );
}

async function syncPartnerRelationship(profile, relationshipStatus, context) {
  if (relationshipStatus !== 'engaged' && relationshipStatus !== 'married') {
    return null;
  }

  const {writes} = context;
  writes.register(profile);

  const partner = await resolvePartnerProfile(profile, context);
  assertPartnerResolved(profile, partner, 'relationship');
  assertPartnerNotLinkedElsewhere(profile, partner);

  if (!partner) {
    return null;
  }

  partner.status = 'archived';
  partner.archivedReason = relationshipStatus;
  partner.relationshipStatus = relationshipStatus;
  partner.partnerName = getProfileName(profile);
  partner.partnerProfileId = profile.id;
  partner.partnerOutsideApp = false;
  partner.collaborationMatchmaker = profile.collaborationMatchmaker || '';

  if (!profile.partnerProfileId) {
    profile.partnerProfileId = partner.id;
    profile.partnerOutsideApp = false;
  }

  return partner;
}

// Clears the link from both sides, for a profile that is restored or unarchived.
// The partner that was archived by this relationship is made active again.
// A partner the acting user may not manage is refused, so no one-sided change
// is left behind.
async function unlinkPartner(
  profile,
  context,
  previousPartnerId = profile.partnerProfileId,
) {
  const {user, writes} = context;
  writes.register(profile);

  if (!previousPartnerId) {
    return null;
  }

  const partner = await writes.load(previousPartnerId);

  if (!partner || String(partner.partnerProfileId || '') !== String(profile.id)) {
    return null;
  }

  if (!canManageMatchPair(user, profile, partner)) {
    throw partnerSyncError(
      'Partner profile is not accessible to this account',
      'partner_forbidden',
      403,
    );
  }

  if (
    partner.status === 'archived' &&
    (partner.archivedReason === 'engaged' || partner.archivedReason === 'married')
  ) {
    partner.status = 'active';
    partner.archivedReason = '';
    partner.relationshipStatus = '';
  }

  partner.partnerName = '';
  partner.partnerProfileId = '';
  partner.partnerOutsideApp = false;
  partner.collaborationMatchmaker = '';
  partner.relationshipNotifiedStatus = '';
  partner.relationshipNotifiedAt = undefined;

  return partner;
}

async function syncPartnerMeeting(profile, previousPartner, context) {
  const {writes} = context;
  writes.register(profile);

  const meetingStatus = String(profile.meetingStatus || 'available');
  const isBusy = meetingStatus === 'busy';
  const currentPartner = await resolvePartnerProfile(profile, context);

  if (isBusy) {
    assertPartnerResolved(profile, currentPartner, 'meeting');
  }
  assertPartnerNotLinkedElsewhere(profile, currentPartner);

  const partnerChanged =
    previousPartner &&
    (!currentPartner || String(previousPartner.id) !== String(currentPartner.id));

  if (partnerChanged) {
    previousPartner.meetingStatus = 'available';
    previousPartner.meetingDate = '';
    previousPartner.meetingTime = '';
    previousPartner.meetingLocation = '';
    previousPartner.partnerName = '';
    previousPartner.partnerProfileId = '';
    previousPartner.partnerOutsideApp = false;
    previousPartner.collaborationMatchmaker = '';
    previousPartner.meetingReminderDayFor = '';
    previousPartner.meetingReminderDaySentAt = undefined;
    previousPartner.meetingReminderHourFor = '';
    previousPartner.meetingReminderHourSentAt = undefined;
  }

  const partner = currentPartner || (!isBusy ? previousPartner : null);

  if (!partner) {
    return null;
  }

  partner.meetingStatus = meetingStatus;
  partner.meetingDate = isBusy ? profile.meetingDate || '' : '';
  partner.meetingTime = isBusy ? profile.meetingTime || '' : '';
  partner.meetingLocation = isBusy ? profile.meetingLocation || '' : '';
  partner.partnerName = isBusy ? getProfileName(profile) : '';
  partner.partnerProfileId = isBusy ? profile.id : '';
  partner.partnerOutsideApp = false;
  partner.collaborationMatchmaker = isBusy
    ? profile.assignedMatchmaker || profile.collaborationMatchmaker || ''
    : '';
  partner.meetingReminderDayFor = '';
  partner.meetingReminderDaySentAt = undefined;
  partner.meetingReminderHourFor = '';
  partner.meetingReminderHourSentAt = undefined;

  if (isBusy && !profile.partnerProfileId) {
    profile.partnerProfileId = partner.id;
    profile.partnerOutsideApp = false;
  }

  return partner;
}

module.exports = {
  resolvePartnerProfile,
  syncPartnerRelationship,
  syncPartnerMeeting,
  unlinkPartner,
};
