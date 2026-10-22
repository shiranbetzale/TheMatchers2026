const Profile = require('../../models/Profile');
const {requireAuth} = require('../../middleware/auth');
const {logDev, assertProfileAccess} = require('./helpers');
const {enrichProfilesWithMatcher} = require('./enrichment');

function unarchiveRoute(router) {
  router.patch(
    '/:id/unarchive',
    requireAuth(['admin', 'matchmaker']),
    async (req, res, next) => {
      try {
        const profile = await Profile.findById(req.params.id);

        assertProfileAccess(req.user, profile);

        profile.status = 'active';
        profile.relationshipStatus = 'single';
        profile.archivedReason = '';
        profile.partnerName = '';
        profile.partnerProfileId = '';
        profile.partnerOutsideApp = false;
        profile.collaborationMatchmaker = '';
        profile.relationshipNotifiedStatus = '';
        profile.relationshipNotifiedAt = undefined;

        await profile.save();

        logDev('AFTER UNARCHIVE:', {
          id: profile.id,
          status: profile.status,
          relationshipStatus: profile.relationshipStatus,
          archivedReason: profile.archivedReason,
        });

        const [enrichedProfile] = await enrichProfilesWithMatcher(profile);

        res.json({
          message: 'Profile restored successfully',
          profile: enrichedProfile,
        });
      } catch (error) {
        next(error);
      }
    },
  );
}

module.exports = unarchiveRoute;
