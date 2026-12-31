const Profile = require('../../models/Profile');
const User = require('../../models/User');
const {requireAuth} = require('../../middleware/auth');
const {enrichProfilesWithMatcher} = require('./enrichment');

// Admin-only. Sets or clears the account holder that owns a legacy profile.
// Ownership is never inferred from a phone number; an admin chooses the owner
// after checking the legacy ownership report.
function ownerRoute(router) {
  router.put(
    '/:id/owner',
    requireAuth(['admin']),
    async (req, res, next) => {
      try {
        const profile = await Profile.findById(req.params.id);

        if (!profile) {
          return res.status(404).json({
            error: 'profile_not_found',
            message: 'Profile not found',
          });
        }

        const ownerUserId = String(req.body?.ownerUserId || '').trim();

        if (ownerUserId) {
          const owner = await User.findById(ownerUserId);

          if (!owner || owner.role !== 'user' || !owner.isActive) {
            return res.status(400).json({
              error: 'invalid_owner',
              message: 'The owner must be an active account holder',
            });
          }
        }

        profile.ownerUserId = ownerUserId;
        await profile.save();

        const [enrichedProfile] = await enrichProfilesWithMatcher(profile, req.user.role);

        return res.json({profile: enrichedProfile});
      } catch (error) {
        return next(error);
      }
    },
  );
}

module.exports = ownerRoute;
