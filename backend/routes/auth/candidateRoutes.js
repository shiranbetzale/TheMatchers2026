const {admin} = require('../../config/firebase');
const {normalizePhone, normalizeLocalPhone, toInternationalPhone} = require('./phone');
const {findUserByPhone} = require('./userLookup');
const {requireFields, createHttpError} = require('./validation');
const {createCandidateToken} = require('./tokens');
const {requestTwilioVerify} = require('./twilio');

// Logs never include phone numbers, codes or tokens: only the outcome and a
// machine-readable reason, so support can diagnose failures safely.
function logAuthEvent(event, details = {}) {
  console.warn(`[candidate-auth] ${event}`, details);
}

async function requireActiveMatchmaker(matchmakerPhone) {
  const matchmaker = await findUserByPhone(matchmakerPhone);

  if (
    !matchmaker ||
    matchmaker.isActive === false ||
    (matchmaker.role !== 'matchmaker' && matchmaker.role !== 'admin')
  ) {
    logAuthEvent('matchmaker-not-found');
    throw createHttpError('matchmaker not found', 404);
  }

  return matchmaker;
}

function buildCandidateSession(matchmaker, phone, matchmakerPhone) {
  return {
    user: {
      // The candidate account, as the auth middleware resolves it. The
      // matchmaker is named separately so a candidate session never reads as
      // the matchmaker's own account.
      id: `candidate-${String(phone).replace(/\D/g, '')}`,
      phone,
      role: 'user',
      matchmakerPhone,
      matchmakerId: String(matchmaker.id || matchmaker._id),
    },
    token: createCandidateToken(matchmaker, phone),
    nextScreen: 'ChildrenScreen',
  };
}

function candidateRoutes(router) {
  // Precheck for the Firebase SMS flow: the client sends the SMS only after
  // the matchmaker has been validated here.
  router.post('/candidate/send-code', async (req, res, next) => {
    try {
      requireFields(['phone', 'matchmakerPhone'], req.body);

      const matchmakerPhone = normalizePhone(req.body.matchmakerPhone);

      await requireActiveMatchmaker(matchmakerPhone);

      res.json({
        ok: true,
        channel: 'firebase',
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/candidate/send-voice-code', async (req, res, next) => {
    try {
      requireFields(['phone', 'matchmakerPhone'], req.body);

      const phone = normalizeLocalPhone(req.body.phone);
      const matchmakerPhone = normalizePhone(req.body.matchmakerPhone);

      await requireActiveMatchmaker(matchmakerPhone);

      await requestTwilioVerify('Verifications', {
        To: toInternationalPhone(phone),
        Channel: 'call',
      });

      res.json({ok: true, channel: 'call'});
    } catch (error) {
      next(error);
    }
  });

  router.post('/candidate/verify-voice-code', async (req, res, next) => {
    try {
      requireFields(['phone', 'matchmakerPhone', 'code'], req.body);

      const phone = normalizeLocalPhone(req.body.phone);
      const matchmakerPhone = normalizePhone(req.body.matchmakerPhone);
      const matchmaker = await requireActiveMatchmaker(matchmakerPhone);

      const verification = await requestTwilioVerify('VerificationCheck', {
        To: toInternationalPhone(phone),
        Code: String(req.body.code).replace(/\D/g, ''),
      });

      if (verification.status !== 'approved') {
        logAuthEvent('voice-code-rejected', {status: verification.status});
        throw createHttpError('invalid candidate code', 401);
      }

      res.json(buildCandidateSession(matchmaker, phone, matchmakerPhone));
    } catch (error) {
      next(error);
    }
  });

  router.post('/candidate/verify-firebase', async (req, res, next) => {
    try {
      requireFields(['phone', 'matchmakerPhone', 'firebaseIdToken'], req.body);

      const phone = normalizeLocalPhone(req.body.phone);
      const matchmakerPhone = normalizePhone(req.body.matchmakerPhone);
      const matchmaker = await requireActiveMatchmaker(matchmakerPhone);

      let decodedToken;

      try {
        decodedToken = await admin
          .auth()
          .verifyIdToken(String(req.body.firebaseIdToken));
      } catch (error) {
        logAuthEvent('firebase-token-rejected', {code: error?.code || 'unknown'});
        throw createHttpError('invalid firebase token', 401);
      }

      const verifiedPhone = normalizeLocalPhone(decodedToken.phone_number);

      if (!verifiedPhone || verifiedPhone !== phone) {
        logAuthEvent('firebase-phone-mismatch');
        throw createHttpError('phone mismatch', 401);
      }

      res.json(buildCandidateSession(matchmaker, phone, matchmakerPhone));
    } catch (error) {
      next(error);
    }
  });
}

module.exports = candidateRoutes;
