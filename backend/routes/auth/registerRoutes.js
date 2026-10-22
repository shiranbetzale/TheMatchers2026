const User = require('../../models/User');
const {requireAuth} = require('../../middleware/auth');
const {normalizePhone} = require('./phone');
const {normalizeEmail, findAllUsers, findUserByPhoneOrEmail} = require('./userLookup');
const {requireFields, validatePassword, createHttpError} = require('./validation');
const {hashPassword} = require('./passwordHash');
const {createToken, sanitizeUser} = require('./tokens');

function registerRoutes(router) {
  router.post('/register-admin', async (req, res, next) => {
    try {
      const users = await findAllUsers();
      const adminExists = users.some(user => user.role === 'admin');

      if (adminExists) {
        throw createHttpError('Admin already exists', 403);
      }

      requireFields(['fullName', 'phone', 'email', 'password'], req.body);

      const fullName = String(req.body.fullName).trim();
      const phone = normalizePhone(req.body.phone);
      const email = normalizeEmail(req.body.email);
      const password = String(req.body.password);

      validatePassword(password);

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

      user.passwordHash = hashPassword(password);

      await user.save();

      res.status(201).json({
        user: sanitizeUser(user),
        token: createToken(user),
      });
    } catch (error) {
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

        user.passwordHash = hashPassword(password);

        await user.save();

        res.status(201).json({
          user: sanitizeUser(user),
          token: createToken(user),
        });
      } catch (error) {
        next(error);
      }
    },
  );
}

module.exports = registerRoutes;
