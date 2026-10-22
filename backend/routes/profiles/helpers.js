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

function canAccessProfile(user, profile) {
  if (!profile) {
    return false;
  }

  return (
    user.role === 'admin' ||
    String(profile.assignedMatchmaker || '') === String(user.id) ||
    String(profile.collaborationMatchmaker || '') === String(user.id)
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

module.exports = {
  logDev,
  normalizeName,
  getProfileName,
  validateProfilePayload,
  canAccessProfile,
  assertProfileAccess,
};
