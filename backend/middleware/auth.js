const {createHash} = require('crypto');
let jwt;
try {
  jwt = require('jsonwebtoken');
} catch (err) {
  jwt = null;
}
const User = require('../models/User');
const {resolveCandidatePrincipal} = require('./candidatePrincipal');
const {temporaryUnavailable} = require('./errorHandler');
const sessionRevocation = require('../services/sessionRevocation');

// 401 means the credential itself is not valid (bad signature, expired, unknown
// or inactive account). A failure to read the account is a temporary problem,
// answered with 503: the client keeps its session and retries, and drafts stay.
const unauthorized = (res, message) => {
  res.locals.errorMessage = message;
  return res.status(401).json({error: 'unauthorized'});
};

// Runs a database read. Any failure of the read becomes a 503.
const readOrUnavailable = async read => {
  try {
    return await read();
  } catch (error) {
    throw temporaryUnavailable(error);
  }
};

function requireAuth(roles = []) {
  return async (req, res, next) => {
    try {
      if (!jwt) {
        return next(Object.assign(new Error('jsonwebtoken not installed'), {status: 500}));
      }
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
      if (!token) {
        return unauthorized(res, 'Missing bearer token');
      }

      let payload;
      try {
        payload = jwt.verify(token, process.env.JWT_SECRET);
      } catch (verifyErr) {
        return unauthorized(
          res,
          verifyErr.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token',
        );
      }

      // Staff credentials issued before jti was added remain valid until expiry.
      // Fingerprint the verified credential without storing the bearer token.
      if (typeof payload.jti === 'string' && payload.jti) {
        req.authSessionId = payload.jti;
      } else {
        req.authSessionId = `legacy-${createHash('sha256').update(token).digest('hex')}`;
        // Only for deleting registrations written by the previous server.
        if (Number.isInteger(payload.iat)) {
          req.legacySessionId = String(payload.iat);
        }
      }

      // An explicit sign-out ends one session. A storage failure is answered
      // with 503, so the client keeps its session and tries again later.
      const revoked = await readOrUnavailable(() =>
        sessionRevocation.isSessionRevoked(payload),
      );
      if (revoked) {
        return unauthorized(res, 'Session revoked');
      }
      req.session = {
        jti: String(payload.jti || ''),
        iat: Number(payload.iat || 0),
        exp: Number(payload.exp || 0),
      };

      // A candidate token (role "user" with a matchmakerPhone claim) is resolved
      // to a candidate account, not to the matchmaker named in `sub`.
      if (payload.role === 'user' && payload.matchmakerPhone) {
        // Only candidate tokens from the current verification flow are
        // accepted, and those always carry a jti. The holder of an older one
        // signs in again through Firebase phone verification.
        if (typeof payload.jti !== 'string' || !payload.jti) {
          return unauthorized(res, 'Candidate session is not valid');
        }

        const candidate = await readOrUnavailable(() => resolveCandidatePrincipal(payload));

        if (!candidate) {
          return unauthorized(res, 'Candidate session is not valid');
        }

        if (roles.length && !roles.includes(candidate.role)) {
          res.locals.errorMessage = 'Role "user" not permitted';
          return res.status(403).json({ error: 'forbidden' });
        }

        req.user = candidate;
        return next();
      }

      const user = await readOrUnavailable(() => User.findById(payload.sub));
      if (!user) {
        return unauthorized(res, 'User not found');
      }
      if (!user.isActive) {
        return unauthorized(res, 'User is inactive');
      }
      if (sessionRevocation.isBeforePasswordChange(user, payload)) {
        return unauthorized(res, 'Session predates a password change');
      }

      // A token with role "user" belongs to a plain user account. A candidate
      // token that lost its matchmakerPhone claim names a matchmaker in `sub`;
      // it must not be read as that matchmaker's own account.
      if (payload.role === 'user' && user.role !== 'user') {
        return unauthorized(res, 'Token role does not match account');
      }

      if (roles.length && !roles.includes(user.role)) {
        res.locals.errorMessage = `Role "${user.role}" not permitted`;
        return res.status(403).json({ error: 'forbidden' });
      }

      req.user = user;
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

module.exports = { requireAuth };
