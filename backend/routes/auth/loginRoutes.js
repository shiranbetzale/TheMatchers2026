const {normalizePhone} = require('./phone');
const {findUserByPhone} = require('./userLookup');
const {requireFields, createHttpError} = require('./validation');
const {verifyPassword} = require('./passwordHash');
const {createToken, sanitizeUser} = require('./tokens');

function loginRoutes(router) {
  router.post('/login', async (req, res, next) => {
    try {
      requireFields(['phone', 'password'], req.body);

      const phone = normalizePhone(req.body.phone);
      const password = String(req.body.password);

      const user = await findUserByPhone(phone);

      if (!user) {
        if (__dirname) {
          console.warn('Login failed: user not found', {phone});
        }
        throw createHttpError('invalid credentials', 401);
      }

      if (!user.passwordHash) {
        console.warn('Login failed: user has no password hash', {
          phone,
          userId: user.id || user._id,
          role: user.role,
        });
        throw createHttpError('invalid credentials', 401);
      }

      if (!verifyPassword(password, user.passwordHash)) {
        console.warn('Login failed: password mismatch', {
          phone,
          userId: user.id || user._id,
          role: user.role,
        });
        throw createHttpError('invalid credentials', 401);
      }

      if (user.isActive === false) {
        throw createHttpError('user is inactive', 403);
      }

      res.json({
        user: sanitizeUser(user),
        token: createToken(user),
      });
    } catch (error) {
      next(error);
    }
  });
}

module.exports = loginRoutes;
