const {redactForLog} = require('../../services/logRedaction');
const User = require('../../models/User');
const Profile = require('../../models/Profile');
const {buildPhoneLookupValues} = require('../auth/phone');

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

// Returns the personal fields an update would change. Compared by value, because
// the wizard re-sends every field on each save, unchanged ones included.
function personalFieldChanges(profile, updates) {
  return Object.keys(updates).filter(
    key =>
      !LIFECYCLE_AND_PAIR_FIELDS.has(key) &&
      JSON.stringify(updates[key] ?? null) !==
        JSON.stringify(profile[key] ?? null),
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

// Resolves an explicitly requested partner id. The partner must exist, differ
// from the profile, and be manageable by the acting user.
function assertCanLinkPartner(user, profile, partner) {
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

  if (!canManageMatchPair(user, profile, partner)) {
    const error = new Error('Partner profile is not accessible to this account');
    error.status = 403;
    error.code = 'partner_forbidden';
    throw error;
  }

  return partner;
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
  createAccessError,
  resolveActiveMatchmaker,
  logDev,
  normalizeName,
  getProfileName,
  validateProfilePayload,
  canAccessProfile,
  assertProfileAccess,
  assertCanLinkPartner,
  canManageMatchPair,
  canEditPersonalFields,
  assertCanEditPersonalFields,
  isOwnedBy,
};
