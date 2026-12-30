let jwt;
try {
  jwt = require('jsonwebtoken');
} catch (err) {
  jwt = null;
}
const User = require('../models/User');
const {resolveCandidatePrincipal} = require('./candidatePrincipal');

function requireAuth(roles = []) {
  return async (req, res, next) => {
    try {
      if (!jwt) {
        return res.status(500).json({ error: 'server_error', message: 'jsonwebtoken not installed' });
      }
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
      if (!token) {
        res.locals.errorMessage = 'Missing bearer token';
        return res.status(401).json({ error: 'unauthorized' });
      }

      let payload;
      try {
        payload = jwt.verify(token, process.env.JWT_SECRET);
      } catch (verifyErr) {
        res.locals.errorMessage =
          verifyErr.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token';
        return res.status(401).json({ error: 'unauthorized' });
      }

      // A candidate token (role "user" with a matchmakerPhone claim) is resolved
      // to a candidate account, not to the matchmaker named in `sub`.
      if (payload.role === 'user' && payload.matchmakerPhone) {
        const candidate = await resolveCandidatePrincipal(payload);

        if (!candidate) {
          res.locals.errorMessage = 'Candidate session is not valid';
          return res.status(401).json({ error: 'unauthorized' });
        }

        if (roles.length && !roles.includes(candidate.role)) {
          res.locals.errorMessage = 'Role "user" not permitted';
          return res.status(403).json({ error: 'forbidden' });
        }

        req.user = candidate;
        return next();
      }

      const user = await User.findById(payload.sub);
      if (!user) {
        res.locals.errorMessage = 'User not found';
        return res.status(401).json({ error: 'unauthorized' });
      }
      if (!user.isActive) {
        res.locals.errorMessage = 'User is inactive';
        return res.status(401).json({ error: 'unauthorized' });
      }

      if (roles.length && !roles.includes(user.role)) {
        res.locals.errorMessage = `Role "${user.role}" not permitted`;
        return res.status(403).json({ error: 'forbidden' });
      }

      req.user = user;
      return next();
    } catch (err) {
      res.locals.errorMessage = err.message || 'Unexpected auth error';
      return res.status(401).json({ error: 'unauthorized' });
    }
  };
}

module.exports = { requireAuth };
