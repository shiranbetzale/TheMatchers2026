const {notifyProfileRelationshipStatus} = require('../../services/pushNotifications');
const {logDev} = require('./helpers');

async function notifyRelationshipStatusOnce(profile, relationshipStatus) {
  if (relationshipStatus !== 'engaged' && relationshipStatus !== 'married') {
    return {skipped: true, reason: 'not_relationship_status'};
  }

  if (String(profile.relationshipNotifiedStatus || '') === relationshipStatus) {
    logDev('RELATIONSHIP PUSH SKIPPED: already notified', {
      profileId: profile.id,
      relationshipStatus,
    });
    return {skipped: true, reason: 'already_notified'};
  }

  const response = await notifyProfileRelationshipStatus(
    profile,
    relationshipStatus,
  );

  logDev('RELATIONSHIP PUSH RESULT:', {
    profileId: profile.id,
    relationshipStatus,
    successCount: response.successCount,
    failureCount: response.failureCount,
  });

  if (response.successCount > 0) {
    profile.relationshipNotifiedStatus = relationshipStatus;
    profile.relationshipNotifiedAt = new Date();
    await profile.save();
  }

  return {
    skipped: false,
    successCount: response.successCount,
    failureCount: response.failureCount,
  };
}

module.exports = {notifyRelationshipStatusOnce};
