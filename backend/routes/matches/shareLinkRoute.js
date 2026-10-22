const Match = require('../../models/Match');
const {requireAuth} = require('../../middleware/auth');

function shareLinkRoute(router) {
  router.get('/:id/share-link', requireAuth(['admin', 'matchmaker']), async (req, res, next) => {
    try {
      const match = await Match.findById(req.params.id)
        .populate('candidate')
        .populate('matchWith')
        .populate({
          path: 'candidate',
          populate: { path: 'assignedMatchmaker', model: 'User' },
        })
        .populate({
          path: 'matchWith',
          populate: { path: 'assignedMatchmaker', model: 'User' },
        });

      if (!match) {
        const error = new Error('Match not found');
        error.status = 404;
        throw error;
      }

      if (req.user.role !== 'admin' && String(match.owner || '') !== req.user.id) {
        const error = new Error('Not allowed to share this match');
        error.status = 403;
        throw error;
      }

      const candidate = match.candidate;
      const matchWith = match.matchWith;
      const targetMatchmakerPhone = matchWith.assignedMatchmaker?.phone;

      const message = [
        'התאמה חדשה:',
        `משודך: ${candidate.fullName} (${candidate.phone})`,
        `התאמה עם: ${matchWith.fullName} (${matchWith.phone})`,
        match.notes ? `הערות: ${match.notes}` : null,
      ]
        .filter(Boolean)
        .join('\n');

      const encoded = encodeURIComponent(message);
      const link = targetMatchmakerPhone
        ? `https://wa.me/${targetMatchmakerPhone}?text=${encoded}`
        : `https://wa.me/?text=${encoded}`;

      res.json({ link, message });
    } catch (error) {
      next(error);
    }
  });
}

module.exports = shareLinkRoute;
