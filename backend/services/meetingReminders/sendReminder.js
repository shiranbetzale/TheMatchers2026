const {getUserTokens, notifyMeetingReminder} = require('../pushNotifications');
const {getReminderUserIds} = require('./reminderRecipients');
const {pseudonymizeUserId} = require('../logRedaction');

async function sendReminder(
  profile,
  reminderType,
  meetingKey,
  meetingProfiles = [profile],
) {
  const userIdGroups = await Promise.all(
    meetingProfiles.map(getReminderUserIds),
  );
  const userIds = Array.from(new Set(userIdGroups.flat()));
  const tokens = await getUserTokens(userIds);

  if (!tokens.length) {
    console.warn('Meeting reminder skipped: no tokens', {
      profileId: profile.id,
      reminderType,
      userIds: userIds.map(pseudonymizeUserId),
    });
    return;
  }

  const response = await notifyMeetingReminder(
    profile,
    reminderType,
    tokens,
    meetingProfiles[1],
  );

  if (response.successCount > 0) {
    const sentAt = new Date();

    await Promise.all(
      meetingProfiles.map(meetingProfile => {
        if (reminderType === 'day') {
          meetingProfile.meetingReminderDayFor = meetingKey;
          meetingProfile.meetingReminderDaySentAt = sentAt;
        } else {
          meetingProfile.meetingReminderHourFor = meetingKey;
          meetingProfile.meetingReminderHourSentAt = sentAt;
        }

        return meetingProfile.save();
      }),
    );
  }
}

module.exports = {sendReminder};
