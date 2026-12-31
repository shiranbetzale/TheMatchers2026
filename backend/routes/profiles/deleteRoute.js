const Profile = require('../../models/Profile');
const {requireAuth} = require('../../middleware/auth');
const {redactForLog} = require('../../services/logRedaction');
const {deleteUnreferencedImages, refsOf} = require('../../services/profileImages');
const {ProfileWriteSet} = require('./writeSet');

function deleteRoute(router) {
  router.delete(
    '/:id',
    requireAuth(['admin']),
    async (req, res, next) => {
      try {
        const writes = new ProfileWriteSet();
        const profile = await Profile.findById(req.params.id);

        if (!profile) {
          const error = new Error('Profile not found');
          error.status = 404;
          throw error;
        }

        // The deleted profile and every unlinked partner change in one batch.
        const linkedProfiles = await Profile.find({
          partnerProfileId: req.params.id,
        });

        linkedProfiles.forEach(linkedProfile => {
          const linked = writes.register(linkedProfile);
          linked.partnerName = '';
          linked.partnerProfileId = '';
          linked.partnerOutsideApp = false;
          linked.relationshipStatus = '';
          linked.status = 'active';
          linked.archivedReason = '';
          linked.collaborationMatchmaker = '';
          linked.meetingStatus = 'available';
          linked.meetingDate = '';
          linked.meetingTime = '';
          linked.meetingLocation = '';
        });

        const deletedRefs = refsOf(profile);

        writes.remove(profile);
        await writes.commit();

        // The photos of a deleted profile are removed once the deletion is saved,
        // unless another stored profile still uses them.
        if (deletedRefs.length) {
          await deleteUnreferencedImages(deletedRefs).catch(error => {
            console.warn('Failed to remove images of a deleted profile', redactForLog(error));
          });
        }

        res.json({message: 'Profile deleted', id: req.params.id});
      } catch (error) {
        next(error);
      }
    },
  );
}

module.exports = deleteRoute;
