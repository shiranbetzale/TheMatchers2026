const {requireAuth} = require('../../middleware/auth');
const {rateLimit, ipKey, MINUTE} = require('../../services/rateLimit');
const {isDuplicateCandidate, validateProfilePayload} = require('./helpers');

// Lets the wizard warn while a matchmaker fills the form, before submit. It
// answers only whether the candidate exists, so no other matchmaker's data is
// revealed. Parent accounts cannot use it. The save-time check in createRoute
// applies the same rule to every save.
//
// Rate limits stop a matchmaker, or a stolen staff session, from walking
// through many name and phone pairs to learn which candidates exist.
const WINDOW_MS = 15 * MINUTE;

function duplicateCheckRoute(router) {
  router.get(
    '/duplicate-check',
    requireAuth(['admin', 'matchmaker']),
    rateLimit({
      name: 'duplicate-check-user',
      limit: 60,
      windowMs: WINDOW_MS,
      keys: req => (req.user ? `duplicate-check:user:${req.user.id}` : null),
    }),
    rateLimit({
      name: 'duplicate-check-ip',
      limit: 300,
      windowMs: WINDOW_MS,
      keys: ipKey('duplicate-check'),
    }),
    async (req, res, next) => {
      try {
        const fullName = String(req.query.fullName || '');
        const phone = String(req.query.phone || '');

        validateProfilePayload({fullName, phone});

        const exists = await isDuplicateCandidate({fullName, phone});
        res.json({exists});
      } catch (error) {
        next(error);
      }
    },
  );
}

module.exports = duplicateCheckRoute;
