const User = require('../../models/User');
const DeviceToken = require('../../models/DeviceToken');
const {nowSeconds} = require('../../services/sessionRevocation');
const {requireAuth} = require('../../middleware/auth');
const {
  allowedRoles,
  normalizePhone,
  normalizeEmail,
  normalizeGender,
  createHttpError,
  handleDuplicateKey,
  sanitizeUser,
} = require('./helpers');

function updateRoute(router) {
  router.put('/update/:id', requireAuth(['admin']), async (req, res, next) => {
    try {
      const {id} = req.params;
      const {fullName, phone, email, password, role, gender, isActive} = req.body;

      const user = await User.findById(id);

      if (!user) {
        throw createHttpError('User not found', 404);
      }

      if (fullName) {
        user.fullName = String(fullName).trim();
      }

      if (phone) {
        user.phone = normalizePhone(phone);
      }

      if (email) {
        user.email = normalizeEmail(email);
      }

      if (role) {
        if (!allowedRoles.includes(role)) {
          throw createHttpError('Invalid role', 400);
        }

        user.role = role;
      }

      if (Object.prototype.hasOwnProperty.call(req.body, 'gender')) {
        const normalizedGender = normalizeGender(gender);

        if (normalizedGender) {
          user.gender = normalizedGender;
        }
      }

      if (Object.prototype.hasOwnProperty.call(req.body, 'isActive')) {
        user.isActive = Boolean(isActive);
      }

      if (password) {
        await user.setPassword(password);
        // Every session issued before this change stops being accepted.
        user.sessionsValidAfter = nowSeconds();
      }

      await user.save();

      // A deactivated account, or one whose password changed, receives no push
      // on any device. The devices register again after the next sign-in.
      if (user.isActive === false || password) {
        await DeviceToken.deleteMany({user: String(id)});
      }

      res.json({
        user: sanitizeUser(user),
      });
    } catch (error) {
      next(handleDuplicateKey(error));
    }
  });
}

module.exports = updateRoute;
