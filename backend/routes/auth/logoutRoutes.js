const {getFirestore} = require('../../config/firebase');
const {requireAuth} = require('../../middleware/auth');
const {revokeSession} = require('../../services/sessionRevocation');
const DeviceToken = require('../../models/DeviceToken');
const {
  isWellFormed,
  redeemRevocationCredential,
} = require('../../services/revocationCredentials');
const {rateLimit, ipKey, MINUTE} = require('../../services/rateLimit');
const {publicHttpError, temporaryUnavailable} = require('../../middleware/errorHandler');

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

  revokeWithCredentialRoute(router);
}

// Ends one session with its revocation-only credential, for a sign-out that
// happened offline. Deliberately not behind requireAuth: the credential is the
// only thing it checks. A storage failure answers 503, and the credential is
// kept on the device for the next attempt. The credential is never written to
// the response or to the error log.
function revokeWithCredentialRoute(router) {
  router.post(
    '/revoke-session',
    rateLimit({name: 'revoke-session', limit: 30, windowMs: 15 * MINUTE, keys: ipKey('revoke-session')}),
    async (req, res, next) => {
      const secret = req.body?.revocationCredential;

      if (!isWellFormed(secret)) {
        return next(publicHttpError(400, 'invalid_request', 'The request is incomplete.'));
      }

      try {
        const result = await redeemRevocationCredential(secret);

        if (result.status !== 'revoked') {
          // Used, expired or unknown: nothing is left to end. The client treats this as done.
          return res.status(401).json({error: 'unauthorized'});
        }

        return res.json({ok: true, revoked: true, deviceTokensRemoved: result.deviceTokensRemoved});
      } catch (error) {
        return next(temporaryUnavailable(error));
      }
    },
  );
}

module.exports = logoutRoutes;
