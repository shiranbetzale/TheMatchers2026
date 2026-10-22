const Match = require('../../models/Match');
const {requireAuth} = require('../../middleware/auth');
const {loadProfiles, ensureAccess, hasCompletedMeeting, serializeMatch} = require('./helpers');

function trackingRoute(router) {
  router.put(
    '/tracking',
    requireAuth(['admin', 'matchmaker']),
    async (req, res, next) => {
      try {
        const {candidateId, matchWithId} = req.body;

        if (!candidateId || !matchWithId || candidateId === matchWithId) {
          const error = new Error(
            'Distinct candidateId and matchWithId are required',
          );
          error.status = 400;
          throw error;
        }

        const {candidate, matchWith} = await loadProfiles(
          candidateId,
          matchWithId,
        );

        if (!candidate || !matchWith) {
          const error = new Error('Profiles not found');
          error.status = 404;
          throw error;
        }

        if (req.user.role !== 'admin' && !ensureAccess(req.user, candidate)) {
          const error = new Error('Not allowed to track this match');
          error.status = 403;
          throw error;
        }

        let match = await Match.findOne({
          candidate: candidate.id,
          matchWith: matchWith.id,
        });

        if (!match) {
          match = new Match({
            candidate: candidate.id,
            matchWith: matchWith.id,
            owner: candidate.assignedMatchmaker || req.user.id,
          });
        }

        if (req.body.offered === true) {
          match.offered = true;
          match.offeredAt = new Date();
        }

        if (Object.prototype.hasOwnProperty.call(req.body, 'meetingStatus')) {
          const isBusy = req.body.meetingStatus === 'busy';
          match.meetingStatus = isBusy ? 'busy' : 'available';
          match.meetingDate = isBusy ? req.body.meetingDate || '' : '';
          match.meetingTime = isBusy ? req.body.meetingTime || '' : '';
          match.meetingLocation = isBusy ? req.body.meetingLocation || '' : '';
          match.met = hasCompletedMeeting(match);
        }

        await match.save();

        res.json({match: serializeMatch(match)});
      } catch (error) {
        next(error);
      }
    },
  );
}

module.exports = trackingRoute;
