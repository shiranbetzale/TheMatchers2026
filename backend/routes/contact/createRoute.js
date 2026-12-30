const {getFirestore} = require('../../config/firebase');
const {notifyContactRequestCreated} = require('../../services/pushNotifications');
const {emailRegex} = require('./helpers');
const {redactForLog} = require('../../services/logRedaction');
const {publicServerError} = require('../../middleware/errorHandler');
const {rateLimit, ipKey, HOUR} = require('../../services/rateLimit');

// Public form: a few submissions per address per hour, and bounded field sizes.
const contactLimits = [
  rateLimit({name: 'contact-ip', limit: 5, windowMs: HOUR, keys: ipKey('contact')}),
];
const MAX_LENGTH = {name: 200, email: 320, phone: 40, message: 4000};

function createRoute(router) {
  router.post('/', ...contactLimits, async (req, res, next) => {
    try {
      const {name, email, phone = '', message} = req.body || {};

      const cleanName = String(name || '').trim();
      const cleanEmail = String(email || '').trim();
      const cleanPhone = String(phone || '').trim();
      const cleanMessage = String(message || '').trim();

      const missingField = [
        ['name', cleanName],
        ['email', cleanEmail],
        ['message', cleanMessage],
      ].find(([, value]) => !value)?.[0];

      if (missingField) {
        return res.status(400).json({
          error: 'missing_field',
          field: missingField,
          message: `Missing required field: ${missingField}`,
        });
      }

      const tooLong = [
        ['name', cleanName],
        ['email', cleanEmail],
        ['phone', cleanPhone],
        ['message', cleanMessage],
      ].find(([field, value]) => value.length > MAX_LENGTH[field])?.[0];

      if (tooLong) {
        return res.status(400).json({
          error: 'field_too_long',
          field: tooLong,
          message: `Field too long: ${tooLong}`,
        });
      }

      if (!emailRegex.test(cleanEmail)) {
        return res.status(400).json({
          error: 'invalid_email',
          field: 'email',
          message: 'Invalid email format',
        });
      }

      const db = getFirestore();

      const docRef = await db.collection('contactRequests').add({
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        message: cleanMessage,
        status: 'new',
        emailSent: false,
        emailSkipped: true,
        emailError: '',
        deliveryMode: 'in_app_requests',
        source: 'thematchers-app',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      notifyContactRequestCreated({
        id: docRef.id,
        name: cleanName,
      }).catch(error => {
        console.warn('Failed to send contact-request push notification', redactForLog(error));
      });

      return res.json({
        ok: true,
        id: docRef.id,
        saved: true,
        message: 'Contact request saved successfully',
      });
    } catch (err) {
      console.error('[contact] save failed', redactForLog(err));

      return next(
        publicServerError('contact_save_failed', 'Failed to save contact request'),
      );
    }
  });
}

module.exports = createRoute;
