const User = require('../../models/User');
const {requireAuth} = require('../../middleware/auth');
const {sanitizeUser} = require('./helpers');

function listRoutes(router) {
  router.get('/all', requireAuth(['admin']), async (_req, res, next) => {
    try {
      const users = await User.find({});

      const sortedUsers = [...users].sort((a, b) => {
        const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;

        return bTime - aTime;
      });

      res.json({
        users: sortedUsers.map(sanitizeUser),
      });
    } catch (error) {
      next(error);
    }
  });

  router.get('/matchmakers', requireAuth(['admin', 'matchmaker']), async (_req, res, next) => {
    try {
      const users = await User.find({
        role: {$in: ['admin', 'matchmaker']},
        isActive: {$ne: false},
      });

      const sortedUsers = [...users].sort((a, b) =>
        String(a.fullName || '').localeCompare(String(b.fullName || ''), 'he'),
      );

      res.json({
        users: sortedUsers.map(sanitizeUser),
      });
    } catch (error) {
      next(error);
    }
  });
}

module.exports = listRoutes;
