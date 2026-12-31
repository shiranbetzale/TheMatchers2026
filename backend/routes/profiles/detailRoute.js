const Profile = require('../../models/Profile');
const {requireAuth} = require('../../middleware/auth');
const {assertProfileAccess} = require('./helpers');
const {enrichProfilesWithMatcher} = require('./enrichment');

function detailRoute(router) {
  router.get(
    '/:id',
    requireAuth(['admin', 'matchmaker', 'user']),
    async (req, res, next) => {
      try {
        const profile = await Profile.findById(req.params.id);

        assertProfileAccess(req.user, profile);

        const [enrichedProfile] = await enrichProfilesWithMatcher(profile, req.user.role);

        res.json({profile: enrichedProfile});
      } catch (error) {
        next(error);
      }
    },
  );
}

module.exports = detailRoute;
