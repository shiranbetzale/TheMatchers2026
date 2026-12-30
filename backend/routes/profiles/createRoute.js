const Profile = require('../../models/Profile');
const {requireAuth} = require('../../middleware/auth');
const {notifyProfileCreated} = require('../../services/pushNotifications');
const {validateProfilePayload} = require('./helpers');
const {enrichProfilesWithMatcher} = require('./enrichment');
const {deleteOrphanedProfileImages} = require('../../services/profileImages');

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
          // Set by the server only; a client-sent ownerUserId is ignored.
          ownerUserId: isCandidateUser ? String(req.user.id) : '',
        };

        validateProfilePayload(payload);

        const profile = await Profile.create(payload);
        const [enrichedProfile] = await enrichProfilesWithMatcher(profile);

        notifyProfileCreated(profile).catch(error => {
          console.warn('Failed to send profile-created push notification', error);
        });

        res.status(201).json({profile: enrichedProfile});
      } catch (error) {
        await cleanupFailedCreateImages(req.body?.images, req.user?.id);
        next(error);
      }
    },
  );
}

async function cleanupFailedCreateImages(urls, ownerId) {
  if (!ownerId) {
    return;
  }

  try {
    await deleteOrphanedProfileImages(urls, ownerId);
  } catch (cleanupError) {
    console.warn('Failed to remove images of a failed profile creation', {
      message: cleanupError?.message,
    });
  }
}

module.exports = createRoute;
