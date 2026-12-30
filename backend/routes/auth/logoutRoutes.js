const {getFirestore} = require('../../config/firebase');
const {requireAuth} = require('../../middleware/auth');
const {revokeSession} = require('../../services/sessionRevocation');
const DeviceToken = require('../../models/DeviceToken');

// Timestamp-only registrations need the device endpoint's installation check.
// A session-wide logout must never select registrations by issue time alone.
async function removeSessionDeviceTokens(req) {
  const user = String(req.user.id);
  const sessionId = req.authSessionId;
  const records = await DeviceToken.find({user, sessionId});
  if (!records.length) {
    return 0;
  }

  const refs = records.map(record => DeviceToken.collection.doc(record.id));
  return getFirestore().runTransaction(async transaction => {
    // A sign-in may have replaced the registration since the initial query.
    const snapshots = await Promise.all(refs.map(ref => transaction.get(ref)));
    let removed = 0;
    snapshots.forEach((snapshot, index) => {
      const current = snapshot.exists && snapshot.data();
      if (current && current.user === user && current.sessionId === sessionId) {
        transaction.delete(refs[index]);
        removed += 1;
      }
    });
    return removed;
  });
}

// Ends the session that made the request and removes that session's push
// registrations, so a device whose sign-out call never arrived stops receiving
// notifications for the account. Other devices keep their own sessions.
function logoutRoutes(router) {
  router.post('/logout', requireAuth(), async (req, res, next) => {
    try {
      const revoked = await revokeSession(req.session, req.user.id);
      const deviceTokensRemoved = await removeSessionDeviceTokens(req);
      res.json({ok: true, revoked, deviceTokensRemoved});
    } catch (error) {
      next(error);
    }
  });
}

module.exports = logoutRoutes;
