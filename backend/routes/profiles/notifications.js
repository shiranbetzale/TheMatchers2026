const {notifyProfileRelationshipStatus} = require('../../services/pushNotifications');
const {logDev} = require('./helpers');
const {setProfileMarker} = require('../../services/profileMarkers');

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
    const fields = {
      relationshipNotifiedStatus: relationshipStatus,
      relationshipNotifiedAt: new Date(),
    };
    // Kept in step for the response; the stored profile is updated field by field.
    Object.assign(profile, fields);
    await setProfileMarker(
      profile.id,
      stored => String(stored.relationshipStatus || '') === relationshipStatus,
      fields,
    );
  }

  return {
    skipped: false,
    successCount: response.successCount,
    failureCount: response.failureCount,
  };
}

module.exports = {notifyRelationshipStatusOnce};
