const {rateLimit} = require('../services/rateLimit');
const crypto = require('crypto');
const express = require('express');
const {getFirestore} = require('../config/firebase');
const DeviceToken = require('../models/DeviceToken');
const {requireAuth} = require('../middleware/auth');
const {processMeetingReminders} = require('../services/meetingReminders');
const {sendPushNotification} = require('../services/pushNotifications');
const {redactForLog} = require('../services/logRedaction');

const router = express.Router();

function createHttpError(message, status, code) {
  const error = new Error(message);
  error.status = status;
  if (code) {
    error.code = code;
  }
  return error;
}

// installId identifies the app installation on the device. It is random, kept
// on the device only, and sent with every token call. A push token can be
// moved to another account only by the installation that holds it. So an
// account that learns a token cannot take it over, while the same device can
// still switch accounts after sign-out.
//
// Each registration also records the verified session that made it.
// A sign-out removes a registration only if it was made by that same session,
// so a delayed sign-out from an older session cannot remove a newer one.
//
// Every token has one document, with an id derived from the token. Writes and
// deletes run in Firestore transactions, so concurrent calls cannot create a
// second record. Records written by older code (random ids) are found by query
// and folded into that document, see the migration notes in
// docs/meeting-pair-migration.md for the same pattern.

const TOKEN_MAX_LENGTH = 4096;
const INSTALL_ID_PATTERN = /^[A-Za-z0-9_-]{8,128}$/;
const PLATFORM_MAX_LENGTH = 32;

function parseToken(value) {
  if (typeof value !== 'string') {
    throw createHttpError('token must be a string', 400, 'invalid_token');
  }

  const token = value.trim();
  if (
    !token ||
    token.length > TOKEN_MAX_LENGTH ||
    /[\s\u0000-\u001f]/.test(token)
  ) {
    throw createHttpError('token is not valid', 400, 'invalid_token');
  }

  return token;
}

// An empty installId is allowed: older app versions do not send one. Any other
// value must look like an installId, so a bad value is refused, not stored.
function parseInstallId(value) {
  if (value === undefined || value === null) {
    return '';
  }

  if (typeof value !== 'string') {
    throw createHttpError(
      'installId must be a string',
      400,
      'invalid_install_id',
    );
  }

  const installId = value.trim();
  if (installId && !INSTALL_ID_PATTERN.test(installId)) {
    throw createHttpError('installId is not valid', 400, 'invalid_install_id');
  }

  return installId;
}

function parsePlatform(value) {
  const platform = typeof value === 'string' ? value.trim() : '';
  return (platform || 'unknown').slice(0, PLATFORM_MAX_LENGTH);
}

function deviceDocRef(token) {
  const id = `device_${crypto.createHash('sha256').update(token).digest('hex')}`;
  return getFirestore().collection(DeviceToken.collectionName).doc(id);
}

async function legacyRefsFor(token) {
  const records = await DeviceToken.find({token});
  return records.map(record =>
    getFirestore().collection(DeviceToken.collectionName).doc(record.id),
  );
}

router.post('/device-token', requireAuth(), async (req, res, next) => {
  try {
    const token = parseToken(req.body?.token);
    const installId = parseInstallId(req.body?.installId);
    const platform = parsePlatform(req.body?.platform);
    const userId = String(req.user.id);

    const ref = deviceDocRef(token);
    const legacyRefs = (await legacyRefsFor(token)).filter(
      item => item.id !== ref.id,
    );

    await getFirestore().runTransaction(async transaction => {
      const snapshots = await Promise.all(
        [ref, ...legacyRefs].map(item => transaction.get(item)),
      );
      const [current, ...legacy] = snapshots;
      const existingLegacy = legacyRefs.filter(
        (_, index) => legacy[index].exists,
      );
      const holderSnapshot = current.exists
        ? current
        : legacy.find(snapshot => snapshot.exists);
      const holder = holderSnapshot ? holderSnapshot.data() : null;
      const sameAccountHolder =
        Boolean(holder) && String(holder.user || '') === userId;

      if (holder) {
        // A token held by another account can move only from the installation
        // that holds it. A record without an installId (older app) can move.
        if (
          !sameAccountHolder &&
          holder.installId &&
          holder.installId !== installId
        ) {
          throw createHttpError(
            'This device is registered to another account',
            409,
            'device_token_in_use',
          );
        }
      }

      // Reinstalling can reset local storage while retaining the push token.
      // The owning account can replace its installation ID. Legacy clients
      // cannot clear it, and still need that ID to unregister a protected token.
      const storedInstallId = sameAccountHolder
        ? String(holder.installId || '')
        : '';
      const now = new Date();
      transaction.set(ref, {
        token,
        user: userId,
        installId: installId || storedInstallId,
        platform,
        sessionId: req.authSessionId,
        // When the session that registered this device ends. After that the
        // device receives no push for the account.
        sessionExpiresAt: req.session?.exp ? req.session.exp * 1000 : null,
        lastSeenAt: now,
        createdAt: holder?.createdAt || now,
        updatedAt: now,
      });

      for (const legacyRef of existingLegacy) {
        transaction.delete(legacyRef);
      }
    });

    res.json({ok: true});
  } catch (error) {
    console.error('[notifications] device-token failed', redactForLog(error));
    next(error);
  }
});

// Removes the registration of this account on this installation, made by this
// session. A token that belongs to another account, another installation, or
// a newer session is not touched. A malformed request removes nothing.
router.delete('/device-token', requireAuth(), async (req, res, next) => {
  try {
    const rawToken =
      typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    if (!rawToken) {
      return res.json({ok: true});
    }

    let installId;
    try {
      installId = parseInstallId(req.body?.installId);
    } catch {
      return res.json({ok: true});
    }

    const userId = String(req.user.id);
    const refs = [deviceDocRef(rawToken), ...(await legacyRefsFor(rawToken))];

    await getFirestore().runTransaction(async transaction => {
      const snapshots = await Promise.all(
        refs.map(item => transaction.get(item)),
      );
      const removable = refs.filter((_, index) => {
        const snapshot = snapshots[index];
        if (!snapshot.exists) {
          return false;
        }
        const record = snapshot.data();
        return (
          String(record.user || '') === userId &&
          (!record.installId || record.installId === installId) &&
          (!record.sessionId ||
            record.sessionId === req.authSessionId ||
            record.sessionId === req.legacySessionId)
        );
      });

      for (const ref of removable) {
        transaction.delete(ref);
      }
    });

    res.json({ok: true});
  } catch (error) {
    next(error);
  }
});

// A test push sends to every device of the caller. Limited per account.
const testPushLimit = rateLimit({
  name: 'notification-test',
  limit: 5,
  windowMs: 60 * 60 * 1000,
  keys: req => (req.user ? `notification-test:${req.user.id}` : null),
});

router.post('/test', requireAuth(), testPushLimit, async (req, res, next) => {
  try {
    const userTokens = (await DeviceToken.find({user: String(req.user.id)}))
      .map(item => String(item.token || '').trim())
      .filter(Boolean);

    if (!userTokens.length) {
      return res.status(404).json({
        ok: false,
        message: 'No device token found for current user',
      });
    }

    const response = await sendPushNotification({
      tokens: userTokens,
      title: 'התראת בדיקה',
      body: 'אם קיבלת את זה, נוטיפיקציות עובדות במכשיר הזה',
      data: {
        type: 'test_push',
        sentAt: new Date().toISOString(),
      },
    });

    res.json({
      ok: response.successCount > 0,
      tokenCount: userTokens.length,
      successCount: response.successCount,
      failureCount: response.failureCount,
    });
  } catch (error) {
    next(error);
  }
});

router.post(
  '/meeting-reminders/run',
  requireAuth(['admin']),
  async (_req, res, next) => {
    try {
      await processMeetingReminders();
      res.json({ok: true});
    } catch (error) {
      next(error);
    }
  },
);

module.exports = router;
