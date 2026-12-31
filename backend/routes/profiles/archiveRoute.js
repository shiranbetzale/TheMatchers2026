const Profile = require('../../models/Profile');
const {requireAuth} = require('../../middleware/auth');
const {assertProfileAccess, assertCanAdministerCard} = require('./helpers');
const {enrichProfilesWithMatcher} = require('./enrichment');
const {syncPartnerRelationship} = require('./partnerSync');
const {notifyRelationshipStatusOnce} = require('./notifications');
const {ProfileWriteSet} = require('./writeSet');

function archiveRoute(router) {
  router.post(
    '/:id/archive',
    requireAuth(['admin', 'matchmaker', 'user']),
    async (req, res, next) => {
      try {
        const writes = new ProfileWriteSet();
        const found = await Profile.findById(req.params.id);

        assertProfileAccess(req.user, found);
        assertCanAdministerCard(req.user, found);
        const profile = writes.register(found);

        profile.status = 'archived';
        profile.archivedReason = req.body.reason || 'married';

        const previousRelationshipStatus = String(
          profile.relationshipStatus || '',
        );

        if (req.body.reason === 'engaged' || req.body.reason === 'married') {
          profile.relationshipStatus = req.body.reason;
        }

        const relationshipStatus = String(profile.relationshipStatus || '');
        await syncPartnerRelationship(profile, relationshipStatus, {
          user: req.user,
          writes,
        });
        await writes.commit();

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

        const [enrichedProfile] = await enrichProfilesWithMatcher(profile, req.user.role);

        res.json({profile: enrichedProfile, notification: notificationResult});
      } catch (error) {
        next(error);
      }
    },
  );
}

module.exports = archiveRoute;
