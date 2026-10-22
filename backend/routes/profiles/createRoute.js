const Profile = require('../../models/Profile');
const {requireAuth} = require('../../middleware/auth');
const {notifyProfileCreated} = require('../../services/pushNotifications');
const {validateProfilePayload} = require('./helpers');
const {enrichProfilesWithMatcher} = require('./enrichment');

function createRoute(router) {
  router.post(
    '/',
    requireAuth(['admin', 'matchmaker', 'user']),
    async (req, res, next) => {
      try {
        const isCandidateUser = req.user.role === 'user';
        const payload = {
          ...req.body,
          assignedMatchmaker: isCandidateUser
            ? req.body.assignedMatchmaker || ''
            : req.user.id,
          matcherName: isCandidateUser
            ? req.body.matcherName || ''
            : req.user.fullName || req.body.matcherName || '',
          matcherPhone: isCandidateUser
            ? req.body.matcherPhone || ''
            : req.user.phone || req.body.matcherPhone || '',
          matcherMail: isCandidateUser
            ? req.body.matcherMail || ''
            : req.user.email || req.body.matcherMail || '',
        };

        validateProfilePayload(payload);

        const profile = await Profile.create(payload);
        const [enrichedProfile] = await enrichProfilesWithMatcher(profile);

        notifyProfileCreated(profile).catch(error => {
          console.warn('Failed to send profile-created push notification', error);
        });

        res.status(201).json({profile: enrichedProfile});
      } catch (error) {
        next(error);
      }
    },
  );
}

module.exports = createRoute;
