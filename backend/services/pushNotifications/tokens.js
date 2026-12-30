const DeviceToken = require('../../models/DeviceToken');
const {toMillis} = require('../../models/firestoreModel/utils');

// A device that has not opened the app for 30 days is no longer a push target. It is the
// fallback for a sign-out that could not be unregistered. Devices that stay
// active re-register on every start, which refreshes lastSeenAt.
const STALE_AFTER_MS = 30 * 24 * 60 * 60 * 1000;
const isFresh = device => toMillis(device?.lastSeenAt) >= Date.now() - STALE_AFTER_MS;
const User = require('../../models/User');

async function getUserTokens(userIds = []) {
  const cleanUserIds = Array.from(
    new Set(userIds.map(userId => String(userId || '').trim()).filter(Boolean)),
  );

  if (!cleanUserIds.length) {
    return [];
  }

  const deviceTokens = await DeviceToken.find({user: {$in: cleanUserIds}});

  return Array.from(
    new Set(
      deviceTokens
        .filter(isFresh)
        .map(device => String(device.token || '').trim())
        .filter(Boolean),
    ),
  );
}

async function getMatchmakerTokens() {
  const users = await User.find({
    isActive: true,
    role: {$in: ['admin', 'matchmaker']},
  }).select('_id');

  const userIds = users.map(user => user._id);
  const deviceTokens = await DeviceToken.find({user: {$in: userIds}});

  return Array.from(
    new Set(
      deviceTokens
        .filter(isFresh)
        .map(device => String(device.token || '').trim())
        .filter(Boolean),
    ),
  );
}

async function getAdminTokens() {
  const users = await User.find({
    isActive: true,
    role: 'admin',
  }).select('_id');

  return getUserTokens(users.map(user => user._id));
}

async function getAllUserTokens() {
  const deviceTokens = await DeviceToken.find({});

  return Array.from(
    new Set(
      deviceTokens
        .filter(isFresh)
        .map(device => String(device.token || '').trim())
        .filter(Boolean),
    ),
  );
}

module.exports = {
  getUserTokens,
  getMatchmakerTokens,
  getAdminTokens,
  getAllUserTokens,
};
