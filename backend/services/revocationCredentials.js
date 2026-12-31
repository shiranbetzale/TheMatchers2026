const crypto = require('crypto');
let jwt;
try {
  jwt = require('jsonwebtoken');
} catch (err) {
  jwt = null;
}

const {getFirestore} = require('../config/firebase');
const DeviceToken = require('../models/DeviceToken');
const {REVOKED_COLLECTION, sessionKey} = require('./sessionRevocation');

// A revocation-only credential lets a device end its own session when the
// network is down at sign-out. It is random, issued with a session, and kept
// on the device only while the session lives. The server stores a SHA-256 hash
// of it, never the value.
//
// It has no power beyond that. Only POST /api/auth/revoke-session accepts it:
// it cannot authenticate, and requireAuth never reads it. Redeeming it ends the
// one session it belongs to and removes that session's push registrations.
// Nothing else on the account is touched.

const CREDENTIAL_COLLECTION = 'sessionRevocationCredentials';
const CREDENTIAL_BYTES = 32;
const SWEEP_LIMIT = 50;
const MIN_CREDENTIAL_LENGTH = 32;
const MAX_CREDENTIAL_LENGTH = 128;

const credentialKey = secret =>
  crypto.createHash('sha256').update(String(secret)).digest('hex');

// Removes expired credentials and revocation records a bounded number at a
// time. Expired records are never usable, so their removal changes nothing.
async function purgeExpiredRevocationRecords(now = Date.now()) {
  const db = getFirestore();

  for (const name of [CREDENTIAL_COLLECTION, REVOKED_COLLECTION]) {
    const snapshot = await db
      .collection(name)
      .where('expiresAt', '<=', now)
      .limit(SWEEP_LIMIT)
      .get();

    await Promise.all(snapshot.docs.map(doc => db.collection(name).doc(doc.id).delete()));
  }
}

// Issues a credential for the session that `token` represents. Returns null
// when it cannot be issued: the sign-in still succeeds, and the app then
// falls back to an online sign-out with its token.
async function issueRevocationCredential(token, userId) {
  if (!jwt) {
    return null;
  }

  try {
    const payload = jwt.decode(token);

    if (!payload?.jti || !Number.isFinite(payload.exp)) {
      return null;
    }

    const credential = crypto.randomBytes(CREDENTIAL_BYTES).toString('base64url');

    await getFirestore()
      .collection(CREDENTIAL_COLLECTION)
      .doc(credentialKey(credential))
      .set({
        jti: payload.jti,
        userId: String(userId),
        expiresAt: payload.exp * 1000,
        createdAt: new Date(),
      });

    purgeExpiredRevocationRecords().catch(() => undefined);

    return credential;
  } catch (error) {
    return null;
  }
}

// Ends the session this credential belongs to. Safe to repeat and to run
// concurrently.
//
// 1. A transaction records the session as revoked and marks the credential
//    claimed. Either both happen or neither does.
// 2. The session's push registrations are removed.
// 3. The credential is deleted.
//
// A failure at step 2 leaves the credential in place, so the retry repeats
// steps 2 and 3. The caller answers a failure with 503 and the client keeps
// the credential for its next attempt.
async function redeemRevocationCredential(secret, now = Date.now()) {
  if (typeof secret !== 'string' || !secret) {
    return {status: 'invalid'};
  }

  const db = getFirestore();
  const ref = db.collection(CREDENTIAL_COLLECTION).doc(credentialKey(secret));

  const claimed = await db.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);

    if (!snapshot.exists) {
      return {status: 'invalid'};
    }

    const data = snapshot.data();

    if (Number(data.expiresAt) <= now) {
      transaction.delete(ref);
      return {status: 'expired'};
    }

    transaction.set(db.collection(REVOKED_COLLECTION).doc(sessionKey(data.jti)), {
      userId: data.userId,
      revokedAt: new Date(now),
      expiresAt: Number(data.expiresAt),
    });
    transaction.set(ref, {...data, claimedAt: new Date(now)});

    return {status: 'claimed', data};
  });

  if (claimed.status !== 'claimed') {
    return claimed;
  }

  const {userId, jti} = claimed.data;
  const removed = await DeviceToken.deleteMany({user: userId, sessionId: jti});
  await ref.delete();

  return {status: 'revoked', deviceTokensRemoved: removed.deletedCount || 0};
}

const isWellFormed = secret =>
  typeof secret === 'string' &&
  secret.length >= MIN_CREDENTIAL_LENGTH &&
  secret.length <= MAX_CREDENTIAL_LENGTH;

module.exports = {
  CREDENTIAL_COLLECTION,
  issueRevocationCredential,
  redeemRevocationCredential,
  purgeExpiredRevocationRecords,
  isWellFormed,
};
