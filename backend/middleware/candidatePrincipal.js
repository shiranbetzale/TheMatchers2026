const User = require('../models/User');

const digitsOnly = value => String(value || '').replace(/\D/g, '');

// A candidate account holder signs in with a verified phone through a
// matchmaker. The token names that matchmaker in `sub` and `matchmakerPhone`.
// The matchmaker is checked again on every request, so deactivating a
// matchmaker also ends the sessions they opened for candidates.
async function resolveCandidatePrincipal(payload) {
  const phone = digitsOnly(payload.phone);
  const matchmakerPhone = digitsOnly(payload.matchmakerPhone);

  if (!phone || !matchmakerPhone) {
    return null;
  }

  const matchmaker = await User.findById(String(payload.sub || ''));

  if (
    !matchmaker ||
    matchmaker.isActive === false ||
    (matchmaker.role !== 'matchmaker' && matchmaker.role !== 'admin') ||
    digitsOnly(matchmaker.phone) !== matchmakerPhone
  ) {
    return null;
  }

  return {
    // Stable per phone; not a document id, and never a client choice.
    id: `candidate-${phone}`,
    role: 'user',
    phone: payload.phone,
    fullName: '',
    email: '',
    isActive: true,
    candidateAccount: true,
    matchmakerId: String(matchmaker.id),
    matchmakerName: matchmaker.fullName || '',
    matchmakerPhone: matchmaker.phone,
  };
}

module.exports = {resolveCandidatePrincipal};
