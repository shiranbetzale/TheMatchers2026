const DeviceToken = require('../../models/DeviceToken');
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
  const deviceTokens = await DeviceToken.find({user: {$in: userIds}}).select(
    'token',
  );

  return Array.from(
    new Set(
      deviceTokens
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
  const deviceTokens = await DeviceToken.find({}).select('token');

  return Array.from(
    new Set(
      deviceTokens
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
