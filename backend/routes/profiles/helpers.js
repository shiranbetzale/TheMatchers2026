function logDev(...args) {
  if (process.env.NODE_ENV !== 'production') {
    console.log(...args);
  }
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

  return (
    user.role === 'admin' ||
    String(profile.assignedMatchmaker || '') === String(user.id) ||
    String(profile.collaborationMatchmaker || '') === String(user.id) ||
    isOwnedBy(user, profile)
  );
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

module.exports = {
  createAccessError,
  logDev,
  normalizeName,
  getProfileName,
  validateProfilePayload,
  canAccessProfile,
  assertProfileAccess,
  assertCanLinkPartner,
  canManageMatchPair,
  isOwnedBy,
};
