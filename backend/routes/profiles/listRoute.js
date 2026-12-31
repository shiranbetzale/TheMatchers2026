const Profile = require('../../models/Profile');
const {requireAuth} = require('../../middleware/auth');
const {logDev} = require('./helpers');
const {enrichProfilesWithMatcher} = require('./enrichment');

function listRoute(router) {
  router.get(
    '/',
    requireAuth(['admin', 'matchmaker', 'user']),
    async (req, res, next) => {
      try {
        const {status, scope} = req.query;
        const query = {};

        if (req.user.role === 'user') {
          query.ownerUserId = String(req.user.id);
        } else if (scope === 'mine') {
          query.assignedMatchmaker = req.user.id;
        }

        const profiles = await Profile.find(query);

        logDev('GET PROFILES:', {
          scope,
          userId: req.user.id,
          found: profiles.length,
          assigned: profiles.map(profile => ({
            name: profile.fullName || profile.name,
            assignedMatchmaker: profile.assignedMatchmaker,
            status: profile.status,
            maritalStatus: profile.maritalStatus,
            relationshipStatus: profile.relationshipStatus,
          })),
        });

        const filteredProfiles = profiles.filter(profile => {
          const profileStatus = String(profile.status || '');
          const relationshipStatus = String(profile.relationshipStatus || '');

          const isArchived =
            profileStatus === 'archived' ||
            relationshipStatus === 'engaged' ||
            relationshipStatus === 'married';

          if (status === 'archived') {
            return isArchived;
          }

          if (status === 'all') {
            return true;
          }

          return !isArchived;
        });

        filteredProfiles.sort((a, b) => {
          const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;

          return bTime - aTime;
        });

        const enrichedProfiles =
          await enrichProfilesWithMatcher(filteredProfiles, req.user.role);

        res.json({profiles: enrichedProfiles});
      } catch (error) {
        next(error);
      }
    },
  );
}

module.exports = listRoute;
