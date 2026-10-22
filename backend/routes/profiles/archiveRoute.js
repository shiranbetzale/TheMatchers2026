const Profile = require('../../models/Profile');
const {requireAuth} = require('../../middleware/auth');
const {assertProfileAccess} = require('./helpers');
const {enrichProfilesWithMatcher} = require('./enrichment');
const {syncPartnerRelationship} = require('./partnerSync');
const {notifyRelationshipStatusOnce} = require('./notifications');

function archiveRoute(router) {
  router.post(
    '/:id/archive',
    requireAuth(['admin', 'matchmaker']),
    async (req, res, next) => {
      try {
        const profile = await Profile.findById(req.params.id);

        assertProfileAccess(req.user, profile);

        profile.status = 'archived';
        profile.archivedReason = req.body.reason || 'married';

        const previousRelationshipStatus = String(
          profile.relationshipStatus || '',
        );

        if (req.body.reason === 'engaged' || req.body.reason === 'married') {
          profile.relationshipStatus = req.body.reason;
        }

        await profile.save();

        const relationshipStatus = String(profile.relationshipStatus || '');
        await syncPartnerRelationship(profile, relationshipStatus);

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

        res.json({profile: enrichedProfile, notification: notificationResult});
      } catch (error) {
        next(error);
      }
    },
  );
}

module.exports = archiveRoute;
