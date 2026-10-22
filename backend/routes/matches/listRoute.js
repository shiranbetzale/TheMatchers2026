const Match = require('../../models/Match');
const {requireAuth} = require('../../middleware/auth');
const {serializeMatch} = require('./helpers');

function listRoute(router) {
  router.get('/', requireAuth(['admin', 'matchmaker']), async (req, res, next) => {
    try {
      const query = {};
      if (req.user.role !== 'admin') {
        query.owner = req.user.id;
      }
      const matches = await Match.find(query)
        .populate('candidate')
        .populate('matchWith')
        .sort({ createdAt: -1 });
      res.json({matches: matches.map(serializeMatch)});
    } catch (error) {
      next(error);
    }
  });
}

module.exports = listRoute;
