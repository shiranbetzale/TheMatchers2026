const {getUserTokens, notifyMeetingReminder} = require('../pushNotifications');
const {getReminderUserIds} = require('./reminderRecipients');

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
      userIds,
    });
    return;
  }

  const response = await notifyMeetingReminder(profile, reminderType, tokens);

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
