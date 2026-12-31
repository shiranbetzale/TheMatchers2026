const crypto = require('crypto');

const {getFirestore} = require('../config/firebase');

// Server-side session revocation. Every session token already carries a random
// `jti` (see routes/auth/tokens.js). Two things can end a session before its
// 7-day expiry:
//
// - An explicit sign-out revokes that one session, by its jti. Other devices of
//   the same account keep their own sessions.
// - A password change sets `sessionsValidAfter` on the account. Every session
//   issued before that moment (by its `iat`) is refused, on every device.
//
// Only a hash of the jti is stored, never the token itself. A session token
// without a jti (issued before jti existed) can be ended by a password change,
// but not by a sign-out. Those tokens expire on their own.

const REVOKED_COLLECTION = 'revokedSessions';

const sessionKey = jti =>
  crypto.createHash('sha256').update(String(jti)).digest('hex');

// True when this session was explicitly signed out. Throws on a storage error,
// so the caller can answer 503 instead of treating the session as valid or
// invalid.
async function isSessionRevoked(payload) {
  if (!payload?.jti) {
    return false;
  }

  const snapshot = await getFirestore()
    .collection(REVOKED_COLLECTION)
    .doc(sessionKey(payload.jti))
    .get();

  return snapshot.exists;
}

// True when the account's password was changed after this session was issued.
function isBeforePasswordChange(user, payload) {
  const cutoff = Number(user?.sessionsValidAfter || 0);

  if (!cutoff) {
    return false;
  }

  return Number(payload?.iat || 0) < cutoff;
}

// Ends the session this token belongs to. Returns false for a token without a
// jti, which cannot be revoked on its own.
async function revokeSession(payload, userId) {
  if (!payload?.jti) {
    return false;
  }

  await getFirestore()
    .collection(REVOKED_COLLECTION)
    .doc(sessionKey(payload.jti))
    .set({
      userId: String(userId || ''),
      revokedAt: new Date(),
      // The session cannot be used after this moment, so the record is no longer needed.
      expiresAt: Number(payload.exp) > 0 ? Number(payload.exp) * 1000 : 0,
    });

  return true;
}

// The cutoff value written to the account when its password changes. Sessions
// issued at or before this second are refused.
const nowSeconds = (now = Date.now()) => Math.floor(now / 1000);

module.exports = {
  REVOKED_COLLECTION,
  sessionKey,
  isSessionRevoked,
  isBeforePasswordChange,
  revokeSession,
  nowSeconds,
};
