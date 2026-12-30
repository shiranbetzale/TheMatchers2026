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

      await user.setPassword(password);

      await user.save();

      res.status(201).json({
        user: sanitizeUser(user),
      });
    } catch (error) {
      next(handleDuplicateKey(error));
    }
  });

  // Account holders (role "user") are not created here. They are created only
  // through the verified candidate sign-in. The unauthenticated register-user
  // route was removed: it allowed anyone to create accounts.
}

module.exports = registerRoutes;
