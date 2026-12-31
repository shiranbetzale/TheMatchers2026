const Match = require('../../models/Match');
const {requireAuth} = require('../../middleware/auth');
const {notifyRelationshipStatus} = require('../../services/pushNotifications');
const {redactForLog} = require('../../services/logRedaction');

function statusRoute(router) {
  router.patch('/:id/status', requireAuth(['admin', 'matchmaker']), async (req, res, next) => {
    try {
      const { status, notes, notified } = req.body;
      const match = await Match.findById(req.params.id);
      if (!match) {
        const error = new Error('Match not found');
        error.status = 404;
        throw error;
      }

      if (req.user.role !== 'admin' && String(match.owner || '') !== req.user.id) {
        const error = new Error('Not allowed to update this match');
        error.status = 403;
        throw error;
      }

      const previousStatus = match.status;
      if (status) match.status = status;
      if (notes !== undefined) match.notes = notes;
      if (notified) {
        match.notified = true;
        match.notifiedAt = new Date();
      }

      await match.save();

      if (
        status &&
        status !== previousStatus &&
        (status === 'engaged' || status === 'married')
      ) {
        notifyRelationshipStatus(match, status).catch(error => {
          console.warn('Failed to send relationship-status push notification', redactForLog(error));
        });
      }

      res.json({ match });
    } catch (error) {
      next(error);
    }
  });
}

module.exports = statusRoute;
