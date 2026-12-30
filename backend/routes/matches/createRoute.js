const Match = require('../../models/Match');
const {createPairMatch} = require('../../services/meetingPairs');
const {requireAuth} = require('../../middleware/auth');
const {loadProfiles, ensureAccess} = require('./helpers');

function createRoute(router) {
  router.post('/', requireAuth(['admin', 'matchmaker']), async (req, res, next) => {
    try {
      const { candidateId, matchWithId, notes } = req.body;
      if (!candidateId || !matchWithId) {
        const error = new Error('candidateId and matchWithId are required');
        error.status = 400;
        throw error;
      }

      const { candidate, matchWith } = await loadProfiles(candidateId, matchWithId);
      if (!candidate || !matchWith) {
        const error = new Error('Profiles not found');
        error.status = 404;
        throw error;
      }

      if (req.user.role !== 'admin' && !ensureAccess(req.user, candidate)) {
        const error = new Error('Not allowed to match this candidate');
        error.status = 403;
        throw error;
      }

      // One record per pair: refused with 409 when the pair already has one.
      const matchId = await createPairMatch({
        candidateId: candidate.id,
        matchWithId: matchWith.id,
        owner: req.user.id,
        notes,
      });
      const match = await Match.findById(matchId);

      res.status(201).json({ match });
    } catch (error) {
      next(error);
    }
  });
}

module.exports = createRoute;
