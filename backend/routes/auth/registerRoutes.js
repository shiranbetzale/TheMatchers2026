const crypto = require('crypto');

const User = require('../../models/User');
const {requireAuth} = require('../../middleware/auth');
const {getFirestore} = require('../../config/firebase');
const {normalizePhone} = require('./phone');
const {normalizeEmail, findAllUsers, findUserByPhoneOrEmail} = require('./userLookup');
const {requireFields, validatePassword, createHttpError} = require('./validation');
const {hashPassword} = require('./passwordHash');
const {createToken, sanitizeUser, tokenExpiresAt} = require('./tokens');
const {issueRevocationCredential} = require('../../services/revocationCredentials');
const {publicHttpError} = require('../../middleware/errorHandler');

// The first administrator is created by someone who holds the bootstrap token
// (ADMIN_BOOTSTRAP_TOKEN, set in the server environment). Without that setting
// the endpoint does not exist. Once an admin exists it refuses every request.
const BOOTSTRAP_LOCK_COLLECTION = 'systemLocks';
const BOOTSTRAP_LOCK_ID = 'initial-admin';
const BOOTSTRAP_HEADER = 'x-admin-bootstrap-token';

const digest = value => crypto.createHash('sha256').update(String(value)).digest();

function bootstrapAuthorized(req) {
  const expected = process.env.ADMIN_BOOTSTRAP_TOKEN;
  const provided = req.get(BOOTSTRAP_HEADER);

  if (!expected || !provided) {
    return false;
  }

  return crypto.timingSafeEqual(digest(provided), digest(expected));
}

// Atomic: the lock document can be created once. A concurrent second request
// gets ALREADY_EXISTS and is refused, even if both saw "no admin yet".
async function acquireBootstrapLock() {
  try {
    await getFirestore()
      .collection(BOOTSTRAP_LOCK_COLLECTION)
      .doc(BOOTSTRAP_LOCK_ID)
      .create({createdAt: new Date()});
    return true;
  } catch (error) {
    if (error?.code === 6 || error?.code === 'already-exists') {
      return false;
    }
    throw error;
  }
}

async function releaseBootstrapLock() {
  await getFirestore()
    .collection(BOOTSTRAP_LOCK_COLLECTION)
    .doc(BOOTSTRAP_LOCK_ID)
    .delete();
}

function registerRoutes(router) {
  router.post('/register-admin', async (req, res, next) => {
    let lockAcquired = false;

    try {
      if (!process.env.ADMIN_BOOTSTRAP_TOKEN) {
        return res.status(404).json({error: 'not_found', message: 'Not found'});
      }

      if (!bootstrapAuthorized(req)) {
        throw publicHttpError(403, 'bootstrap_forbidden', 'Administrator bootstrap is not allowed');
      }

      const users = await findAllUsers();
      const adminExists = users.some(user => user.role === 'admin');

      if (adminExists) {
        throw publicHttpError(403, 'admin_exists', 'Administrator already exists');
      }

      requireFields(['fullName', 'phone', 'email', 'password'], req.body);

      const fullName = String(req.body.fullName).trim();
      const phone = normalizePhone(req.body.phone);
      const email = normalizeEmail(req.body.email);
      const password = String(req.body.password);

      validatePassword(password);

      lockAcquired = await acquireBootstrapLock();

      if (!lockAcquired) {
        throw publicHttpError(403, 'admin_exists', 'Administrator already exists');
      }

      const existingUser = await findUserByPhoneOrEmail(phone, email);

      if (existingUser) {
        throw createHttpError('Phone or email already in use', 409);
      }

      const user = new User({
        fullName,
        phone,
        email,
        role: 'admin',
        isActive: true,
      });

      user.passwordHash = await hashPassword(password);

      await user.save();

      const token = createToken(user);
      res.status(201).json({
        user: sanitizeUser(user),
        token,
        expiresAt: tokenExpiresAt(),
        revocationCredential: await issueRevocationCredential(token, user.id || user._id),
      });
    } catch (error) {
      if (lockAcquired) {
        // The admin was not created, so the next attempt may proceed.
        await releaseBootstrapLock().catch(() => undefined);
      }
      next(error);
    }
  });

  router.post(
    '/register-matchmaker',
    requireAuth(['admin']),
    async (req, res, next) => {
      try {
        requireFields(['fullName', 'phone', 'email', 'password'], req.body);

        const fullName = String(req.body.fullName).trim();
        const phone = normalizePhone(req.body.phone);
        const email = normalizeEmail(req.body.email);
        const password = String(req.body.password);
        const gender = req.body.gender || undefined;

        validatePassword(password);

        const existingUser = await findUserByPhoneOrEmail(phone, email);

        if (existingUser) {
          throw createHttpError('Phone or email already in use', 409);
        }

        const user = new User({
          fullName,
          phone,
          email,
          gender,
          role: 'matchmaker',
          isActive: true,
        });

        user.passwordHash = await hashPassword(password);

        await user.save();

        const token = createToken(user);
        res.status(201).json({
          user: sanitizeUser(user),
          token,
          expiresAt: tokenExpiresAt(),
          revocationCredential: await issueRevocationCredential(token, user.id || user._id),
        });
      } catch (error) {
        next(error);
      }
    },
  );
}

module.exports = registerRoutes;
