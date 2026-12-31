const {
  getProfileName,
  canManageMatchPair,
  canManageMeetingPair,
  canAdministerCard,
} = require('./helpers');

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

// `context.meeting` is set only while a request changes a meeting. It allows the
// meeting-only rule for another matchmaker's candidate (see helpers).
const hasFullAccess = (profile, partner, {user, writes}) =>
  canManageMatchPair(user, writes.asStored(profile), writes.asStored(partner));

const canChangeMeeting = (profile, partner, context, options) =>
  hasFullAccess(profile, partner, context) ||
  (Boolean(context.meeting) &&
    canManageMeetingPair(
      context.user,
      context.writes.asStored(profile),
      context.writes.asStored(partner),
      options,
    ));

// Syncing a pair never lets a matchmaker choose the collaborator of a card that
// is not their own. An account holder pairing its own children is unchanged.
const mayAssignCollaborator = (profile, partner, context) =>
  hasFullAccess(profile, partner, context) &&
  (context.user.role === 'user' ||
    canAdministerCard(context.user, context.writes.asStored(partner)));

// The partner is the profile named by partnerProfileId, and nothing else. A
// partner is never found by name: two profiles can share a name, and a name
// match could change the wrong candidate.
async function resolvePartnerProfile(profile, context, options) {
  const {writes} = context;
  if (!profile || profile.partnerOutsideApp || !profile.partnerProfileId) {
    return null;
  }

  const partner = await writes.load(profile.partnerProfileId);

  if (partner && canChangeMeeting(profile, partner, context, options)) {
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

  // A relationship status always needs full access to both cards.
  const partner = await resolvePartnerProfile(profile, {...context, meeting: false});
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
  if (mayAssignCollaborator(profile, partner, context)) {
    partner.collaborationMatchmaker = profile.collaborationMatchmaker || '';
  }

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
  const {writes} = context;
  writes.register(profile);

  if (!previousPartnerId) {
    return null;
  }

  const partner = await writes.load(previousPartnerId);

  if (!partner || String(partner.partnerProfileId || '') !== String(profile.id)) {
    return null;
  }

  const mayAssign = mayAssignCollaborator(profile, partner, context);

  if (!canChangeMeeting(profile, partner, context, {linkedOnly: true})) {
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
  releaseCollaboration(partner, profile, mayAssign);
  partner.relationshipNotifiedStatus = '';
  partner.relationshipNotifiedAt = undefined;

  return partner;
}

// Without the right to choose the collaborator, only a collaboration that this
// pairing created is removed. The other matchmaker's own choice of collaborator stays.
function releaseCollaboration(partner, profile, mayAssign) {
  if (
    mayAssign ||
    String(partner.collaborationMatchmaker || '') ===
      String(profile.assignedMatchmaker || '')
  ) {
    partner.collaborationMatchmaker = '';
  }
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
    releaseCollaboration(
      previousPartner,
      profile,
      mayAssignCollaborator(profile, previousPartner, context),
    );
    previousPartner.meetingReminderDayFor = '';
    previousPartner.meetingReminderDaySentAt = undefined;
    previousPartner.meetingReminderHourFor = '';
    previousPartner.meetingReminderHourSentAt = undefined;
  }

  const partner = currentPartner || (!isBusy ? previousPartner : null);

  if (!partner) {
    return null;
  }

  // Checked before the partner is changed below.
  const mayAssign = mayAssignCollaborator(profile, partner, context);

  partner.meetingStatus = meetingStatus;
  partner.meetingDate = isBusy ? profile.meetingDate || '' : '';
  partner.meetingTime = isBusy ? profile.meetingTime || '' : '';
  partner.meetingLocation = isBusy ? profile.meetingLocation || '' : '';
  partner.partnerName = isBusy ? getProfileName(profile) : '';
  partner.partnerProfileId = isBusy ? profile.id : '';
  partner.partnerOutsideApp = false;
  // Scheduling across matchmakers must not give the caller lasting access to
  // the other card, so no collaboration is written on it.
  if (mayAssign) {
    partner.collaborationMatchmaker = isBusy
      ? profile.assignedMatchmaker || profile.collaborationMatchmaker || ''
      : '';
  } else if (!isBusy) {
    releaseCollaboration(partner, profile, false);
  }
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
