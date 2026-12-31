const Profile = require('../../models/Profile');
const {requireAuth} = require('../../middleware/auth');
const {
  logDev,
  assertProfileAccess,
  assertCanAdministerCard,
} = require('./helpers');
const {enrichProfilesWithMatcher} = require('./enrichment');
const {unlinkPartner} = require('./partnerSync');
const {ProfileWriteSet} = require('./writeSet');

function unarchiveRoute(router) {
  router.patch(
    '/:id/unarchive',
    requireAuth(['admin', 'matchmaker', 'user']),
    async (req, res, next) => {
      try {
        const writes = new ProfileWriteSet();
        const found = await Profile.findById(req.params.id);

        assertProfileAccess(req.user, found);
        assertCanAdministerCard(req.user, found);
        const profile = writes.register(found);
        await unlinkPartner(profile, {user: req.user, writes});

        profile.status = 'active';
        profile.relationshipStatus = 'single';
        profile.archivedReason = '';
        profile.partnerName = '';
        profile.partnerProfileId = '';
        profile.partnerOutsideApp = false;
        profile.collaborationMatchmaker = '';
        profile.relationshipNotifiedStatus = '';
        profile.relationshipNotifiedAt = undefined;

        await writes.commit();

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
