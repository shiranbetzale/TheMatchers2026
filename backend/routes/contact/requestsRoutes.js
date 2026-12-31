const {getFirestore} = require('../../config/firebase');
const {requireAuth} = require('../../middleware/auth');
const {normalizeContactRequest} = require('./helpers');
const {redactForLog} = require('../../services/logRedaction');
const {publicServerError} = require('../../middleware/errorHandler');

function requestsRoutes(router) {
  router.get('/requests', requireAuth(['admin']), async (_req, res, next) => {
    try {
      const snapshot = await getFirestore()
        .collection('contactRequests')
        .orderBy('createdAt', 'desc')
        .limit(200)
        .get();

      res.json({
        requests: snapshot.docs.map(normalizeContactRequest),
      });
    } catch (err) {
      console.error('[contact] requests list failed', redactForLog(err));

      next(publicServerError('contact_requests_failed', 'Failed to load contact requests'));
    }
  });

  router.patch('/requests/:id', requireAuth(['admin']), async (req, res, next) => {
    try {
      const action = String(req.body?.action || '').trim();

      if (action !== 'read' && action !== 'handled') {
        return res.status(400).json({
          error: 'invalid_action',
          message: 'action must be read or handled',
        });
      }

      const docRef = getFirestore().collection('contactRequests').doc(req.params.id);
      const snapshot = await docRef.get();

      if (!snapshot.exists) {
        return res.status(404).json({
          error: 'contact_request_not_found',
          message: 'Contact request not found',
        });
      }

      const now = new Date();
      const update =
        action === 'handled'
          ? {
              status: 'handled',
              readAt: snapshot.data()?.readAt || now,
              handledAt: now,
              updatedAt: now,
            }
          : {
              status:
                snapshot.data()?.status === 'handled' ? 'handled' : 'read',
              readAt: snapshot.data()?.readAt || now,
              updatedAt: now,
            };

      await docRef.update(update);

      const updatedSnapshot = await docRef.get();

      res.json({
        request: normalizeContactRequest(updatedSnapshot),
      });
    } catch (err) {
      console.error('[contact] request update failed', redactForLog(err));

      next(
        publicServerError('contact_request_update_failed', 'Failed to update contact request'),
      );
    }
  });
}

module.exports = requestsRoutes;
