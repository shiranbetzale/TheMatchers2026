const User = require('../../models/User');
const {normalizePhone} = require('./meetingTime');

async function getReminderUserIds(profile) {
  const userIds = [
    profile.assignedMatchmaker,
    profile.collaborationMatchmaker,
  ].filter(Boolean);
  if (profile.ownerUserId) {
    // The owning account holder is the candidate's contact. Profiles that
    // share a phone number are told apart by their owner, not by phone.
    userIds.push(String(profile.ownerUserId));
  }

  // Legacy profiles without an owner keep the phone-based contact, which is
  // used only to address reminders and never to grant access.
  const candidatePhone = profile.ownerUserId ? '' : normalizePhone(profile.phone);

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
