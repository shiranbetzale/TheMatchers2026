const {getUserTokens, notifyMeetingScheduled} = require('../pushNotifications');
const {getReminderUserIds} = require('./reminderRecipients');
const {pseudonymizeUserId, redactForLog} = require('../logRedaction');

// Sends the "meeting scheduled" push to the app accounts of every participant.
// Returns a result object and never throws, so a failed push cannot fail the
// save that triggered it.
async function sendMeetingScheduledNotification(
  profile,
  meetingProfiles = [profile],
  rescheduled = false,
) {
  try {
    const userIdGroups = await Promise.all(
      meetingProfiles.map(getReminderUserIds),
    );
    const userIds = Array.from(new Set(userIdGroups.flat()));
    const tokens = await getUserTokens(userIds);

    if (!tokens.length) {
      console.warn('Meeting scheduled push skipped: no tokens', {
        profileId: profile.id,
        userIds: userIds.map(pseudonymizeUserId),
      });
      return {skipped: true, reason: 'no_tokens'};
    }

    const response = await notifyMeetingScheduled(
      profile,
      tokens,
      meetingProfiles[1],
      rescheduled,
    );

    return {
      skipped: false,
      successCount: response.successCount,
      failureCount: response.failureCount,
    };
  } catch (error) {
    console.warn('Meeting scheduled push failed', redactForLog(error));
    return {skipped: true, reason: 'error'};
  }
}

module.exports = {sendMeetingScheduledNotification};
