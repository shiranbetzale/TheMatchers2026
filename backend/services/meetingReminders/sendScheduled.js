const {getUserTokens, notifyMeetingScheduled} = require('../pushNotifications');
const {getReminderUserIds} = require('./reminderRecipients');

// Sends the "meeting scheduled" push to the app accounts of every participant.
// Returns a result object and never throws, so a failed push cannot fail the
// save that triggered it.
async function sendMeetingScheduledNotification(profile, meetingProfiles = [profile]) {
  try {
    const userIdGroups = await Promise.all(
      meetingProfiles.map(getReminderUserIds),
    );
    const userIds = Array.from(new Set(userIdGroups.flat()));
    const tokens = await getUserTokens(userIds);

    if (!tokens.length) {
      console.warn('Meeting scheduled push skipped: no tokens', {
        profileId: profile.id,
        userIds,
      });
      return {skipped: true, reason: 'no_tokens'};
    }

    const response = await notifyMeetingScheduled(profile, tokens);

    return {
      skipped: false,
      successCount: response.successCount,
      failureCount: response.failureCount,
    };
  } catch (error) {
    console.warn('Meeting scheduled push failed', error);
    return {skipped: true, reason: 'error'};
  }
}

module.exports = {sendMeetingScheduledNotification};
