const User = require('../../models/User');
const DeviceToken = require('../../models/DeviceToken');
const {requireAuth} = require('../../middleware/auth');
const {createHttpError} = require('./helpers');

function deleteRoute(router) {
  router.delete('/delete/:id', requireAuth(['admin']), async (req, res, next) => {
    try {
      const {id} = req.params;
      const deleted = await User.findByIdAndDelete(id);

      if (!deleted) {
        throw createHttpError('User not found', 404);
      }

      // The account's push registrations go with it. Its sessions already stop
      // working, because requireAuth finds no user for them.
      await DeviceToken.deleteMany({user: String(id)});

      res.json({
        message: 'User deleted',
        id,
      });
    } catch (error) {
      next(error);
    }
  });
}

module.exports = deleteRoute;
