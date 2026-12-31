const DeviceToken = require('../../models/DeviceToken');
const User = require('../../models/User');
const {toMillis} = require('../../models/firestoreModel/utils');
const {getFirestore} = require('../../config/firebase');
const {REVOKED_COLLECTION, sessionKey} = require('../sessionRevocation');

// A device that has not opened the app for 30 days is no longer a push target. It is the
// fallback for a sign-out that could not be unregistered. Devices that stay
// active re-register on every start, which refreshes lastSeenAt.
const STALE_AFTER_MS = 30 * 24 * 60 * 60 * 1000;
const isFresh = device => toMillis(device?.lastSeenAt) >= Date.now() - STALE_AFTER_MS;

// Candidate accounts are not User documents. Their id is `candidate-<digits>`
// and they are resolved per request from their matchmaker (see
// middleware/candidatePrincipal.js).
const CANDIDATE_PREFIX = 'candidate-';

// A registration receives pushes only while its session is live: not expired,
// and not revoked by a sign-out. Legacy registrations without a session id
// keep the previous rule.
async function isSessionLive(device, now = Date.now()) {
  const endsAt = Number(device?.sessionExpiresAt);
  if (Number.isFinite(endsAt) && endsAt > 0 && endsAt <= now) {
    return false;
  }

  const sessionId = String(device?.sessionId || '');
  if (!sessionId || sessionId.startsWith('legacy-') || /^\d+$/.test(sessionId)) {
    return true;
  }

  const revoked = await getFirestore()
    .collection(REVOKED_COLLECTION)
    .doc(sessionKey(sessionId))
    .get();
  return !revoked.exists;
}

async function deliverableTokens(deviceTokens) {
  const fresh = deviceTokens.filter(isFresh);
  const live = await Promise.all(fresh.map(device => isSessionLive(device)));

  return fresh.filter((_, index) => live[index]);
}

const cleanIds = userIds =>
  Array.from(
    new Set(
      (userIds || [])
        .map(userId => String(userId || '').trim())
        .filter(Boolean),
    ),
  );

// Keeps the ids that may receive a push: active User documents, and candidate
// accounts. A deleted or deactivated user is dropped here, even when its device
// registrations were not removed.
async function activeRecipientIds(userIds) {
  const ids = cleanIds(userIds);

  const kept = await Promise.all(
    ids.map(async id => {
      if (id.startsWith(CANDIDATE_PREFIX)) {
        return id;
      }

      const user = await User.findById(id);
      return user && user.isActive !== false ? id : null;
    }),
  );

  return kept.filter(Boolean);
}

async function tokensForDevices(deviceTokens) {
  return Array.from(
    new Set(
      (await deliverableTokens(deviceTokens))
        .map(device => String(device.token || '').trim())
        .filter(Boolean),
    ),
  );
}

async function getUserTokens(userIds = []) {
  const ids = await activeRecipientIds(userIds);

  if (!ids.length) {
    return [];
  }

  return tokensForDevices(await DeviceToken.find({user: {$in: ids}}));
}

async function getMatchmakerTokens() {
  const users = await User.find({
    isActive: true,
    role: {$in: ['admin', 'matchmaker']},
  }).select('_id');

  return getUserTokens(users.map(user => user._id));
}

async function getAdminTokens() {
  const users = await User.find({
    isActive: true,
    role: 'admin',
  }).select('_id');

  return getUserTokens(users.map(user => user._id));
}

// Devices of the people who may see these profiles: every active admin, and
// the matchmakers assigned to any of them. Used for notifications about a
// profile's personal or relationship details. Candidates are not included.
async function getProfileStaffTokens(profiles = []) {
  const assigned = profiles
    .filter(Boolean)
    .flatMap(profile => [profile.assignedMatchmaker, profile.collaborationMatchmaker]);

  return getUserTokens([...(await getAdminIds()), ...assigned]);
}

async function getAdminIds() {
  const admins = await User.find({
    isActive: true,
    role: 'admin',
  }).select('_id');

  return admins.map(admin => admin._id);
}

module.exports = {
  activeRecipientIds,
  getUserTokens,
  getMatchmakerTokens,
  getAdminTokens,
  getProfileStaffTokens,
};
