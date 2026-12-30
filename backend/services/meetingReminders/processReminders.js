const Profile = require('../../models/Profile');
const {TWO_HOURS_MS} = require('./constants');
const {getMeetingDateTime, getReminderMeetingKey} = require('./meetingTime');
const {sendReminder} = require('./sendReminder');
const {redactForLog} = require('../logRedaction');

let isReminderRunActive = false;

async function processMeetingReminders() {
  if (isReminderRunActive) {
    return;
  }

  isReminderRunActive = true;

  try {
    const profiles = await Profile.find({});
    const profilesById = new Map(
      profiles.map(profile => [String(profile.id), profile]),
    );
    const processedReminderKeys = new Set();
    const now = Date.now();

    for (const profile of profiles) {
      if (profile.meetingStatus !== 'busy') {
        continue;
      }

      const meetingDateTime = getMeetingDateTime(profile);

      if (!meetingDateTime) {
        continue;
      }

      const diffMs = meetingDateTime.getTime() - now;

      if (diffMs <= 0 || diffMs > TWO_HOURS_MS) {
        continue;
      }

      const meetingKey = getReminderMeetingKey(meetingDateTime);
      // Only one reminder per meeting: two hours before it starts.
      const reminderType = 'hour';
      const partner = profile.partnerProfileId
        ? profilesById.get(String(profile.partnerProfileId))
        : null;
      const partnerMeetingDateTime = partner
        ? getMeetingDateTime(partner)
        : null;
      const isSameMutualMeeting = Boolean(
        partner &&
          partner.meetingStatus === 'busy' &&
          String(partner.partnerProfileId || '') === String(profile.id) &&
          partnerMeetingDateTime?.toISOString() === meetingKey,
      );
      const meetingProfiles = isSameMutualMeeting
        ? [profile, partner]
        : [profile];
      const pairKey = meetingProfiles
        .map(meetingProfile => String(meetingProfile.id))
        .sort()
        .join('|');
      const reminderKey = `${reminderType}:${meetingKey}:${pairKey}`;
      const reminderField =
        reminderType === 'hour'
          ? 'meetingReminderHourFor'
          : 'meetingReminderDayFor';
      const wasAlreadySent = meetingProfiles.some(
        meetingProfile =>
          String(meetingProfile[reminderField] || '') === meetingKey,
      );

      if (processedReminderKeys.has(reminderKey) || wasAlreadySent) {
        continue;
      }

      processedReminderKeys.add(reminderKey);
      await sendReminder(
        profile,
        reminderType,
        meetingKey,
        meetingProfiles,
      );
    }
  } catch (error) {
    console.warn('Meeting reminder job failed', redactForLog(error));
  } finally {
    isReminderRunActive = false;
  }
}

module.exports = {processMeetingReminders};
