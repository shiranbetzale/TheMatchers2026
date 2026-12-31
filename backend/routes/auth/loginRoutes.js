const {normalizePhone} = require('./phone');
const {findUserByPhone} = require('./userLookup');
const {requireFields} = require('./validation');
const {hashPassword, verifyPassword} = require('./passwordHash');
const {createToken, sanitizeUser, tokenExpiresAt} = require('./tokens');
const {issueRevocationCredential} = require('../../services/revocationCredentials');
const {pseudonymizeUserId} = require('../../services/logRedaction');
const {temporaryUnavailable, publicHttpError} = require('../../middleware/errorHandler');
const {rateLimit, ipKey, phoneKey, MINUTE} = require('../../services/rateLimit');

// Every failure gives this same answer, so a caller cannot tell an unknown
// phone, a wrong password, or an inactive account apart.
const invalidCredentials = () =>
  publicHttpError(401, 'invalid_credentials', 'Invalid phone number or password');

const loginLimits = [
  rateLimit({name: 'login-phone', limit: 10, windowMs: 15 * MINUTE, keys: phoneKey('login')}),
  rateLimit({name: 'login-ip', limit: 100, windowMs: 15 * MINUTE, keys: ipKey('login')}),
];

// Hashed once, and checked when the account is unknown, so an unknown phone
// takes as long to answer as a known one.
let dummyHashPromise = null;
const dummyHash = () => {
  if (!dummyHashPromise) {
    dummyHashPromise = hashPassword('not-a-real-password');
  }
  return dummyHashPromise;
};

async function lookupUser(phone) {
  try {
    return await findUserByPhone(phone);
  } catch (error) {
    throw temporaryUnavailable(error);
  }
}

function loginRoutes(router) {
  router.post('/login', ...loginLimits, async (req, res, next) => {
    try {
      requireFields(['phone', 'password'], req.body);

      const phone = normalizePhone(req.body.phone);
      const password = String(req.body.password);

      const user = await lookupUser(phone);
      const hasHash = Boolean(user && user.passwordHash);
      const check = await verifyPassword(password, hasHash ? user.passwordHash : await dummyHash());

      if (!user || !hasHash || !check.valid) {
        if (user) {
          console.warn('Login failed', {
            userRef: pseudonymizeUserId(user.id || user._id),
            role: user.role,
          });
        }
        throw invalidCredentials();
      }

      if (user.isActive === false) {
        throw invalidCredentials();
      }

      if (check.needsRehash) {
        // Upgrades the stored hash after a successful sign-in. A failure here
        // does not block the sign-in; the next login retries the upgrade.
        try {
          user.passwordHash = await hashPassword(password);
          await user.save();
        } catch (error) {
          console.warn('Password rehash deferred', {
            userRef: pseudonymizeUserId(user.id || user._id),
          });
        }
      }

      const token = createToken(user);
      res.json({
        user: sanitizeUser(user),
        token,
        expiresAt: tokenExpiresAt(),
        revocationCredential: await issueRevocationCredential(token, user.id || user._id),
      });
    } catch (error) {
      next(error);
    }
  });
}

module.exports = loginRoutes;
