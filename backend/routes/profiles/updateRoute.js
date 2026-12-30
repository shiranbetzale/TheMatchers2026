const Profile = require('../../models/Profile');
const {requireAuth} = require('../../middleware/auth');
const {assertProfileAccess, assertCanLinkPartner} = require('./helpers');
const {pickProfileFields} = require('./fields');
const {assertOwnedImageReferences} = require('../../services/profileImages');
const {enrichProfilesWithMatcher} = require('./enrichment');
const {
  resolvePartnerProfile,
  syncPartnerRelationship,
  syncPartnerMeeting,
  unlinkPartner,
} = require('./partnerSync');
const {notifyRelationshipStatusOnce} = require('./notifications');
const {ProfileWriteSet} = require('./writeSet');
const {
  getMeetingDateTime,
  getMeetingSnapshot,
} = require('../../services/meetingReminders/meetingTime');
const {sendMeetingScheduledNotification} = require('../../services/meetingReminders');

function updateRoute(router) {
  router.put(
    '/:id',
    requireAuth(['admin', 'matchmaker', 'user']),
    async (req, res, next) => {
      try {
        // The document written is always the one named by the route, and only
        // after the caller has been checked against it.
        const writes = new ProfileWriteSet();
        const found = await Profile.findById(req.params.id);

        assertProfileAccess(req.user, found);
        const profile = writes.register(found);
        const context = {user: req.user, writes};

        const previousRelationshipStatus = String(
          profile.relationshipStatus || '',
        );
        const wasArchived = profile.status === 'archived';
        const previousPartnerId = String(profile.partnerProfileId || '');
        const hasMeetingUpdate =
          Object.prototype.hasOwnProperty.call(req.body, 'meetingDate') ||
          Object.prototype.hasOwnProperty.call(req.body, 'meetingTime') ||
          Object.prototype.hasOwnProperty.call(req.body, 'meetingStatus');
        const previousMeetingPartner = hasMeetingUpdate
          ? await resolvePartnerProfile(profile, context)
          : null;
        const previousMeetingSnapshot = hasMeetingUpdate
          ? getMeetingSnapshot(profile)
          : null;

        // Only allowlisted fields are applied: no id, owner or bookkeeping.
        const updates = pickProfileFields(req.body);

        if (req.user.role === 'user') {
          // Account holders cannot reassign matchmakers or change matcher details.
          delete updates.assignedMatchmaker;
          delete updates.collaborationMatchmaker;
          delete updates.matcherName;
          delete updates.matcherPhone;
          delete updates.matcherMail;
        }

        // Only a changed link is checked: an unchanged link is re-sent by the
        // wizard on every edit, and a stale one must not block unrelated edits.
        const isPartnerLinkChanged =
          Boolean(updates.partnerProfileId) &&
          String(updates.partnerProfileId) !==
            String(profile.partnerProfileId || '');

        if (isPartnerLinkChanged) {
          const partner = await Profile.findById(
            String(updates.partnerProfileId),
          );
          assertCanLinkPartner(req.user, profile, partner);
        }

        if (req.user.role === 'user' && 'images' in updates) {
          // An account holder may keep photos already on this profile and add photos
          // from its own uploads only.
          assertOwnedImageReferences({
            urls: updates.images,
            ownerId: req.user.id,
            allowedUrls: profile.images,
          });
        }

        Object.assign(profile, updates);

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

        // A link ends when the candidate is restored or the relationship is
        // cleared. Both sides are unlinked in the same batch.
        const wasRelated =
          previousRelationshipStatus === 'engaged' ||
          previousRelationshipStatus === 'married';
        // An explicit empty partnerProfileId also ends the link: clearing only
        // this side would leave the partner pointing at a profile that no
        // longer names it.
        const clearsPartnerLink =
          Object.prototype.hasOwnProperty.call(updates, 'partnerProfileId') &&
          !updates.partnerProfileId;
        const endsPartnerLink =
          Boolean(previousPartnerId) &&
          (clearsPartnerLink ||
            (wasArchived && profile.status === 'active') ||
            (wasRelated && !relationshipStatus));

        if (endsPartnerLink) {
          await unlinkPartner(profile, context, previousPartnerId);
          profile.partnerProfileId = '';
          profile.partnerName = '';
          profile.partnerOutsideApp = false;
          profile.collaborationMatchmaker = '';
        }

        await syncPartnerRelationship(profile, relationshipStatus, context);
        const syncedMeetingPartner = hasMeetingUpdate
          ? await syncPartnerMeeting(profile, previousMeetingPartner, context)
          : null;

        // The edited profile and its partner are saved together, or not at all.
        await writes.commit();

        const isMeetingScheduledNow =
          hasMeetingUpdate &&
          profile.meetingStatus === 'busy' &&
          getMeetingSnapshot(profile) !== previousMeetingSnapshot &&
          Boolean(getMeetingDateTime(profile));

        if (isMeetingScheduledNow) {
          const meetingPartner = await resolvePartnerProfile(profile, context);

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
