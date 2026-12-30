const Profile = require('../../models/Profile');
const {requireAuth} = require('../../middleware/auth');
const {assertProfileAccess} = require('./helpers');
const {enrichProfilesWithMatcher} = require('./enrichment');
const {resolvePartnerProfile, syncPartnerRelationship, syncPartnerMeeting} = require('./partnerSync');
const {notifyRelationshipStatusOnce} = require('./notifications');
const {
  getMeetingDateTime,
  getMeetingSnapshot,
} = require('../../services/meetingReminders/meetingTime');
const {sendMeetingScheduledNotification} = require('../../services/meetingReminders');

function updateRoute(router) {
  router.put(
    '/:id',
    requireAuth(['admin', 'matchmaker']),
    async (req, res, next) => {
      try {
        const profile = await Profile.findById(req.params.id);

        assertProfileAccess(req.user, profile);

        const previousRelationshipStatus = String(
          profile.relationshipStatus || '',
        );
        const hasMeetingUpdate =
          Object.prototype.hasOwnProperty.call(req.body, 'meetingDate') ||
          Object.prototype.hasOwnProperty.call(req.body, 'meetingTime') ||
          Object.prototype.hasOwnProperty.call(req.body, 'meetingStatus');
        const previousMeetingPartner = hasMeetingUpdate
          ? await resolvePartnerProfile(profile)
          : null;
        const previousMeetingSnapshot = hasMeetingUpdate
          ? getMeetingSnapshot(profile)
          : null;

        Object.assign(profile, req.body);

        if (hasMeetingUpdate) {
          profile.meetingReminderDayFor = '';
          profile.meetingReminderDaySentAt = undefined;
          profile.meetingReminderHourFor = '';
          profile.meetingReminderHourSentAt = undefined;
        }

        const relationshipStatus = String(profile.relationshipStatus || '');

        if (
          relationshipStatus === 'engaged' ||
          relationshipStatus === 'married'
        ) {
          profile.status = 'archived';
          profile.archivedReason = relationshipStatus;
        } else if (profile.status === 'archived') {
          profile.status = 'active';
          profile.archivedReason = '';
          profile.relationshipStatus = '';
          profile.partnerName = '';
          profile.partnerProfileId = '';
          profile.partnerOutsideApp = false;
          profile.collaborationMatchmaker = '';
          profile.relationshipNotifiedStatus = '';
          profile.relationshipNotifiedAt = undefined;
        } else if (!relationshipStatus) {
          profile.relationshipNotifiedStatus = '';
          profile.relationshipNotifiedAt = undefined;
        }

        await profile.save();
        await syncPartnerRelationship(profile, relationshipStatus);
        const syncedMeetingPartner = hasMeetingUpdate
          ? await syncPartnerMeeting(profile, previousMeetingPartner)
          : null;

        const isMeetingScheduledNow =
          hasMeetingUpdate &&
          profile.meetingStatus === 'busy' &&
          getMeetingSnapshot(profile) !== previousMeetingSnapshot &&
          Boolean(getMeetingDateTime(profile));

        if (isMeetingScheduledNow) {
          const meetingPartner = await resolvePartnerProfile(profile);

          await sendMeetingScheduledNotification(
            profile,
            meetingPartner ? [profile, meetingPartner] : [profile],
          );
        }

        let notificationResult = null;

        if (
          relationshipStatus !== previousRelationshipStatus ||
          String(profile.relationshipNotifiedStatus || '') !== relationshipStatus
        ) {
          notificationResult = await notifyRelationshipStatusOnce(
            profile,
            relationshipStatus,
          );
        }

        const [enrichedProfile] = await enrichProfilesWithMatcher(profile);

        res.json({
          profile: enrichedProfile,
          notification: notificationResult,
          syncedMeetingPartner: syncedMeetingPartner
            ? syncedMeetingPartner.id
            : null,
        });
      } catch (error) {
        next(error);
      }
    },
  );
}

module.exports = updateRoute;
