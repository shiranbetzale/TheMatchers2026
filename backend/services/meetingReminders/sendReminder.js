const {getUserTokens, notifyMeetingReminder} = require('../pushNotifications');
const {getReminderUserIds} = require('./reminderRecipients');
const {pseudonymizeUserId} = require('../logRedaction');
const {getMeetingDateTime} = require('./meetingTime');
const {setProfileMarker} = require('../profileMarkers');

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

    const fields =
      reminderType === 'day'
        ? {meetingReminderDayFor: meetingKey, meetingReminderDaySentAt: sentAt}
        : {meetingReminderHourFor: meetingKey, meetingReminderHourSentAt: sentAt};
    // A meeting cancelled or moved while the push was sent gets no marker.
    const isSameMeeting = stored =>
      stored.meetingStatus === 'busy' &&
      getMeetingDateTime(stored)?.toISOString() === meetingKey;

    await Promise.all(
      meetingProfiles.map(meetingProfile =>
        setProfileMarker(meetingProfile.id, isSameMeeting, fields),
      ),
    );
  }
}

module.exports = {sendReminder};
