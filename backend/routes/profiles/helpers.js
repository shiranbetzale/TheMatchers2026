const {createHash, randomUUID} = require('crypto');
const {redactForLog} = require('../../services/logRedaction');
const User = require('../../models/User');
const Profile = require('../../models/Profile');
const {buildPhoneLookupValues, normalizeLocalPhone} = require('../auth/phone');
const {getFirestore} = require('../../config/firebase');
const {isActiveMeeting} = require('../../services/meetingPairs');
const {isChildrenCountApplicable} = require('./requiredGroups');

// The matchmaker or admin a profile is assigned to must be an active staff
// account now. The id comes from a client, so it is never trusted on its own.
async function resolveActiveMatchmaker(id) {
  const value = String(id || '').trim();
  const user = value ? await User.findById(value) : null;

  if (
    !user ||
    user.isActive === false ||
    (user.role !== 'matchmaker' && user.role !== 'admin')
  ) {
    throw createAccessError(
      'The matchmaker assignment is not valid',
      'invalid_matchmaker',
      400,
    );
  }

  return user;
}

// Diagnostic output for local development only. Silent in production, and
// every argument is redacted, so names, phones and e-mails never reach logs.
function logDev(...args) {
  if (process.env.NODE_ENV === 'production') {
    return;
  }

  console.log(...args.map(arg => redactForLog(arg)));
}

function normalizeName(value) {
  return String(value || '')
    .trim()
    .toLowerCase();
}

function getProfileName(profile) {
  return profile?.fullName || profile?.name || '';
}

function validateProfilePayload(payload) {
  const fullName = String(payload.fullName || payload.name || '').trim();
  const phone = String(payload.phone || '').trim();

  if (!fullName) {
    const error = new Error('Missing required field: fullName');
    error.status = 400;
    error.field = 'fullName';
    throw error;
  }

  if (!phone) {
    const error = new Error('Missing required field: phone');
    error.status = 400;
    error.field = 'phone';
    throw error;
  }
}

// A profile created by an account holder (role "user") records that account in
// ownerUserId. Profiles created by matchmakers have no owner.
function isOwnedBy(user, profile) {
  return (
    user.role === 'user' &&
    Boolean(profile.ownerUserId) &&
    String(profile.ownerUserId) === String(user.id)
  );
}

function canAccessProfile(user, profile) {
  if (!profile) {
    return false;
  }

  // A stale staff assignment must never grant a plain account access.
  if (user.role === 'user') {
    return isOwnedBy(user, profile);
  }

  return (
    user.role === 'admin' ||
    String(profile.assignedMatchmaker || '') === String(user.id) ||
    String(profile.collaborationMatchmaker || '') === String(user.id)
  );
}

// Personal fields describe the candidate: name, photos, background, and the
// assignment itself. Only the candidate's own matchmaker, an admin, or the
// account that owns the profile may change them. A collaborating matchmaker may
// still manage meetings and partner links (see canManageMatchPair), but not
// these fields.
const LIFECYCLE_AND_PAIR_FIELDS = new Set([
  'meetingStatus',
  'meetingDate',
  'meetingTime',
  'meetingLocation',
  'partnerName',
  'partnerProfileId',
  'partnerOutsideApp',
  'collaborationMatchmaker',
  'relationshipStatus',
  'archivedReason',
  'status',
]);

function canEditPersonalFields(user, profile) {
  if (!user || !profile) {
    return false;
  }

  return (
    user.role === 'admin' ||
    (user.role === 'matchmaker' &&
      String(profile.assignedMatchmaker || '') === String(user.id)) ||
    isOwnedBy(user, profile)
  );
}

// The app empties the partner children count when no "with children" status is
// offered and selected. Emptying a count that already has no effect is not a
// personal edit. Only the stored card decides this.
function isStaleChildrenCountCleanup(key, profile, updates) {
  return (
    key === 'matchCountOfChildren' &&
    updates[key] === '' &&
    !isChildrenCountApplicable(profile)
  );
}

// `status` holds the card's lifecycle state and, as the app writes it, the
// candidate's marital status. Only the first is open to a collaborating
// matchmaker: the marital status may be re-sent, not changed.
const LIFECYCLE_STATUSES = new Set(['active', 'archived']);
const MARITAL_STATUS_KEYS = {
  single: 'single',
  singlestatus: 'single',
  widower: 'widowed',
  widowedstatus: 'widowed',
  divorced: 'divorced',
  divorcedstatus: 'divorced',
  widowerwithchildren: 'widowedWithChildren',
  widowedwithchildrenstatus: 'widowedWithChildren',
  divorcedwithchildren: 'divorcedWithChildren',
  divorcedwithchildrenstatus: 'divorcedWithChildren',
};

const maritalKey = value =>
  MARITAL_STATUS_KEYS[String(value || '').toLowerCase()] || String(value || '');

function isMaritalStatusChange(key, profile, updates) {
  if (key !== 'status') {
    return false;
  }

  const next = String(updates.status || '');

  return (
    !LIFECYCLE_STATUSES.has(next) &&
    next !== String(profile.status || '') &&
    maritalKey(next) !== maritalKey(profile.maritalStatus)
  );
}

// Archiving, restoring and choosing the collaborating matchmaker belong to the
// card's own matchmaker and to admins. A collaborator, a meeting-only
// matchmaker and an account holder may not.
function canAdministerCard(user, profile) {
  return (
    user?.role === 'admin' ||
    (user?.role === 'matchmaker' &&
      String(profile?.assignedMatchmaker || '') === String(user.id))
  );
}

function assertCanAdministerCard(user, profile) {
  if (!canAdministerCard(user, profile)) {
    throw createAccessError(
      'Only the assigned matchmaker or an admin can do this',
      'card_admin_forbidden',
      403,
    );
  }
}

// Returns the personal fields an update would change. Compared by value, because
// the wizard re-sends every field on each save, unchanged ones included.
function personalFieldChanges(profile, updates) {
  return Object.keys(updates).filter(
    key =>
      (isMaritalStatusChange(key, profile, updates) ||
        (!LIFECYCLE_AND_PAIR_FIELDS.has(key) &&
          !isStaleChildrenCountCleanup(key, profile, updates) &&
          JSON.stringify(updates[key] ?? null) !==
            JSON.stringify(profile[key] ?? null))),
  );
}

function assertCanEditPersonalFields(user, profile, updates) {
  if (canEditPersonalFields(user, profile)) {
    return;
  }

  if (personalFieldChanges(profile, updates).length) {
    throw createAccessError(
      'Only the assigned matchmaker can change this candidate\'s personal details',
      'personal_edit_forbidden',
      403,
    );
  }
}

function assertProfileAccess(user, profile) {
  if (!profile) {
    const error = new Error('Profile not found');
    error.status = 404;
    throw error;
  }

  if (!canAccessProfile(user, profile)) {
    const error = new Error('Forbidden profile access');
    error.status = 403;
    throw error;
  }
}

// Two profiles may be linked as partners, and changed together, only when the
// acting user may manage both. An account holder may pair only children it owns. Staff
// pair any two profiles they can access, whatever their owners, because a match
// can join an account holder's child with a matchmaker's candidate.
function canManageMatchPair(user, profile, partner) {
  if (!user || !profile || !partner) {
    return false;
  }

  if (String(profile.id) === String(partner.id)) {
    return false;
  }

  if (user.role === 'user') {
    return isOwnedBy(user, profile) && isOwnedBy(user, partner);
  }

  return canAccessProfile(user, profile) && canAccessProfile(user, partner);
}

// A card that is engaged, married or archived takes no part in a new or changed
// meeting with another matchmaker's card.
function isSettled(profile) {
  const relationshipStatus = String(profile?.relationshipStatus || '');

  return (
    relationshipStatus === 'engaged' ||
    relationshipStatus === 'married' ||
    String(profile?.status || '') === 'archived'
  );
}

// A matchmaker who manages one side may schedule, reschedule and cancel a
// meeting with another matchmaker's candidate. This grants the meeting only:
// no personal fields, no relationship status, and no lasting access to the
// other card. The other card must be linked to this one already, or be free.
// `linkedOnly` is for an existing link, which is the only thing to change or end.
function canManageMeetingPair(user, profile, partner, {linkedOnly = false} = {}) {
  if (!user || !profile || !partner || user.role !== 'matchmaker') {
    return false;
  }

  if (
    String(profile.id) === String(partner.id) ||
    !canAccessProfile(user, profile) ||
    isSettled(profile) ||
    isSettled(partner)
  ) {
    return false;
  }

  if (String(partner.partnerProfileId || '') === String(profile.id)) {
    return true;
  }

  return !linkedOnly && !partner.partnerProfileId && !isActiveMeeting(partner);
}

// Resolves an explicitly requested partner id. The partner must exist, differ
// from the profile, and be manageable by the acting user.
// `forMeeting` is true only for a request that schedules a meeting.
function assertCanLinkPartner(user, profile, partner, {forMeeting = false} = {}) {
  if (!partner) {
    const error = new Error('Partner profile not found');
    error.status = 404;
    error.code = 'partner_not_found';
    throw error;
  }

  if (String(profile.id) === String(partner.id)) {
    const error = new Error('A profile cannot be its own partner');
    error.status = 400;
    error.code = 'invalid_partner';
    throw error;
  }

  // A partner belongs to one profile at a time. A conflicting link is refused,
  // so no profile is left pointing at a partner that names someone else.
  if (
    partner.partnerProfileId &&
    String(partner.partnerProfileId) !== String(profile.id || '')
  ) {
    throw createAccessError(
      'The partner profile is already linked to another profile',
      'partner_already_linked',
      409,
    );
  }

  // Engaged or married to someone outside the app: there is no id to compare.
  if (
    partner.partnerOutsideApp &&
    ['engaged', 'married'].includes(String(partner.relationshipStatus || '')) &&
    String(partner.partnerProfileId || '') !== String(profile.id || '')
  ) {
    throw createAccessError(
      'The partner profile is already linked to another partner',
      'partner_already_linked',
      409,
    );
  }

  if (
    !canManageMatchPair(user, profile, partner) &&
    !(forMeeting && canManageMeetingPair(user, profile, partner))
  ) {
    // The other matchmaker's candidate already has a meeting outside this pair.
    if (
      forMeeting &&
      user.role === 'matchmaker' &&
      canAccessProfile(user, profile) &&
      !isSettled(profile) &&
      !isSettled(partner) &&
      isActiveMeeting(partner)
    ) {
      throw createAccessError(
        'The other candidate already has an active meeting',
        'active_meeting_exists',
        409,
      );
    }

    const error = new Error('Partner profile is not accessible to this account');
    error.status = 403;
    error.code = 'partner_forbidden';
    throw error;
  }

  return partner;
}

// Engagement and marriage name the partner: typed, or a linked profile.
function assertPartnerNamed(profile) {
  if (
    !['engaged', 'married'].includes(String(profile.relationshipStatus || '')) ||
    String(profile.partnerName || '').trim() ||
    profile.partnerProfileId
  ) {
    return;
  }

  const error = new Error('Missing required field: partnerName');
  error.status = 400;
  error.field = 'partnerName';
  throw error;
}

function createAccessError(message, code, status) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

// The same candidate (same name and phone) may not be added twice, whoever adds
// them. Several children may share a phone, so the name is part of the check.
// Phone formats are compared by their lookup variants (05x, 972, +972).
function normalizeCandidateName(value) {
  return String(value || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

// Returns true when a profile with this name and phone already exists. Only the
// boolean leaves this check, never the matching record. `excludeId` names the
// profile being edited, so a save that keeps its own name and phone is not a
// duplicate of itself.
async function isDuplicateCandidate({fullName, name, phone}, {excludeId} = {}) {
  const normalizedName = normalizeCandidateName(fullName || name);

  for (const value of buildPhoneLookupValues(phone)) {
    const sameNumber = await Profile.find({phone: value});
    if (
      sameNumber.some(
        profile =>
          (!excludeId || String(profile.id) !== String(excludeId)) &&
          normalizeCandidateName(getProfileName(profile)) === normalizedName,
      )
    ) {
      return true;
    }
  }

  return false;
}

const CANDIDATE_LOCKS = 'candidateLocks';
// A request that stopped before releasing its lock frees the identity after this.
const CANDIDATE_LOCK_MS = 60 * 1000;

// The duplicate check and the write that follows it must not interleave between
// two requests, on this instance or another. Holds a lock for one name and
// phone, and returns the function that releases it. Call the check only while
// holding it.
async function lockCandidate({fullName, name, phone}) {
  const identity = `${normalizeCandidateName(fullName || name)}|${normalizeLocalPhone(phone)}`;
  const db = getFirestore();
  const ref = db
    .collection(CANDIDATE_LOCKS)
    .doc(createHash('sha256').update(identity).digest('hex'));
  const token = randomUUID();

  await db.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);

    if (snapshot.exists && Number(snapshot.data().expiresAt) > Date.now()) {
      const error = createAccessError(
        'This candidate is already being saved',
        'candidate_already_exists',
        409,
      );
      // The other request may still be using the same uploaded photos.
      error.saveInProgress = true;
      throw error;
    }

    transaction.set(ref, {token, expiresAt: Date.now() + CANDIDATE_LOCK_MS});
  });

  return () =>
    db
      .runTransaction(async transaction => {
        const snapshot = await transaction.get(ref);

        if (snapshot.exists && snapshot.data().token === token) {
          transaction.delete(ref);
        }
      })
      // The lease frees the lock; the save itself has already happened.
      .catch(error => {
        console.warn('Failed to release a candidate lock', redactForLog(error));
      });
}

async function assertNoDuplicateCandidate(payload, options) {
  if (await isDuplicateCandidate(payload, options)) {
    throw createAccessError(
      'This candidate already exists in the system',
      'candidate_already_exists',
      409,
    );
  }
}

module.exports = {
  isDuplicateCandidate,
  assertNoDuplicateCandidate,
  lockCandidate,
  createAccessError,
  resolveActiveMatchmaker,
  logDev,
  normalizeName,
  getProfileName,
  validateProfilePayload,
  canAccessProfile,
  assertProfileAccess,
  assertCanLinkPartner,
  assertPartnerNamed,
  canManageMatchPair,
  canManageMeetingPair,
  isSettled,
  canEditPersonalFields,
  assertCanEditPersonalFields,
  canAdministerCard,
  assertCanAdministerCard,
  isOwnedBy,
};
