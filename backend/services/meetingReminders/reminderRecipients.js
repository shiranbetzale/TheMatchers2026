const User = require('../../models/User');
const {normalizePhone} = require('./meetingTime');

async function getReminderUserIds(profile) {
  const userIds = [
    profile.assignedMatchmaker,
    profile.collaborationMatchmaker,
  ].filter(Boolean);
  const candidatePhone = normalizePhone(profile.phone);

  if (candidatePhone) {
    const users = await User.find({});
    const candidateUser = users.find(
      user =>
        user.role === 'user' && normalizePhone(user.phone) === candidatePhone,
    );

    if (candidateUser) {
      userIds.push(candidateUser.id);
    }
  }

  return Array.from(
    new Set(userIds.map(userId => String(userId || '').trim()).filter(Boolean)),
  );
}

module.exports = {getReminderUserIds};
