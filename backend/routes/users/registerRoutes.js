const User = require('../../models/User');
const {requireAuth} = require('../../middleware/auth');
const {
  normalizePhone,
  normalizeEmail,
  normalizeGender,
  handleDuplicateKey,
  sanitizeUser,
  requireUserFields,
} = require('./helpers');

function registerRoutes(router) {
  router.post('/register', requireAuth(['admin']), async (req, res, next) => {
    try {
      const {fullName, phone, email, password, gender} = req.body;

      requireUserFields({fullName, phone, email, password});

      const user = new User({
        fullName: String(fullName).trim(),
        phone: normalizePhone(phone),
        email: normalizeEmail(email),
        gender: normalizeGender(gender),
        role: 'matchmaker',
        isActive: true,
      });

      user.setPassword(password);

      await user.save();

      res.status(201).json({
        user: sanitizeUser(user),
      });
    } catch (error) {
      next(handleDuplicateKey(error));
    }
  });

  router.post('/register-user', async (req, res, next) => {
    try {
      const {fullName, phone, email, password, gender} = req.body;

      requireUserFields({fullName, phone, email, password});

      const user = new User({
        fullName: String(fullName).trim(),
        phone: normalizePhone(phone),
        email: normalizeEmail(email),
        gender: normalizeGender(gender),
        role: 'user',
        isActive: true,
      });

      user.setPassword(password);

      await user.save();

      res.status(201).json({
        user: sanitizeUser(user),
      });
    } catch (error) {
      next(handleDuplicateKey(error));
    }
  });
}

module.exports = registerRoutes;
