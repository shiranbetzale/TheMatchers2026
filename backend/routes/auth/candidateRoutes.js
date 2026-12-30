const {admin} = require('../../config/firebase');
const {normalizePhone, normalizeLocalPhone} = require('./phone');
const {findUserByPhone} = require('./userLookup');
const {requireFields} = require('./validation');
const {createCandidateToken, tokenExpiresAt} = require('./tokens');
const {issueRevocationCredential} = require('../../services/revocationCredentials');
const {publicHttpError, temporaryUnavailable} = require('../../middleware/errorHandler');
const {rateLimit, ipKey, phoneKey, HOUR, MINUTE} = require('../../services/rateLimit');

// Logs never include phone numbers, codes or tokens: only the outcome and a
// machine-readable reason, so support can diagnose failures safely.
function logAuthEvent(event, details = {}) {
  console.warn(`[candidate-auth] ${event}`, details);
}

// Every failed candidate verification gives this same answer, whether the
// SMS code, the Firebase token, the phone, or the matchmaker link was wrong.
// A caller cannot learn which part was wrong, or whether a phone is a matchmaker.
const invalidCandidateSession = () =>
  publicHttpError(401, 'invalid_credentials', 'The verification could not be completed');

const sendCodeLimits = [
  rateLimit({name: 'candidate-send-phone', limit: 5, windowMs: HOUR, keys: phoneKey('candidate-send', 'phone')}),
  rateLimit({name: 'candidate-send-ip', limit: 60, windowMs: HOUR, keys: ipKey('candidate-send')}),
];

const verifyLimits = [
  rateLimit({name: 'candidate-verify-phone', limit: 10, windowMs: 15 * MINUTE, keys: phoneKey('candidate-verify', 'phone')}),
  rateLimit({name: 'candidate-verify-ip', limit: 100, windowMs: 15 * MINUTE, keys: ipKey('candidate-verify')}),
];

// Returns the active matchmaker or null. A database failure is a temporary
// failure (503), never a "no matchmaker" answer.
async function findActiveMatchmaker(matchmakerPhone) {
  let matchmaker;

  try {
    matchmaker = await findUserByPhone(matchmakerPhone);
  } catch (error) {
    throw temporaryUnavailable(error);
  }

  if (
    !matchmaker ||
    matchmaker.isActive === false ||
    (matchmaker.role !== 'matchmaker' && matchmaker.role !== 'admin')
  ) {
    return null;
  }

  return matchmaker;
}

// The Firebase Admin SDK reports a bad or expired token with an auth/* code.
// Anything else is a failure of the service, not of the caller's credential.
const isInvalidFirebaseToken = error =>
  typeof error?.code === 'string' && error.code.startsWith('auth/');

async function buildCandidateSession(matchmaker, phone, matchmakerPhone) {
  const token = createCandidateToken(matchmaker, phone);
  const candidateId = `candidate-${String(phone).replace(/\D/g, '')}`;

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
    token,
    expiresAt: tokenExpiresAt(),
    revocationCredential: await issueRevocationCredential(token, candidateId),
    nextScreen: 'ChildrenScreen',
  };
}

function candidateRoutes(router) {
  // The SMS is sent by Firebase from the app. This endpoint answers the same
  // way for every phone, so it cannot be used to find out which numbers are
  // matchmakers. The rate limits above bound how many SMS one phone can receive.
  router.post('/candidate/send-code', ...sendCodeLimits, async (req, res, next) => {
    try {
      requireFields(['phone', 'matchmakerPhone'], req.body);
      normalizePhone(req.body.matchmakerPhone);

      res.json({
        ok: true,
        channel: 'firebase',
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/candidate/verify-firebase', ...verifyLimits, async (req, res, next) => {
    try {
      requireFields(['phone', 'matchmakerPhone', 'firebaseIdToken'], req.body);

      const phone = normalizeLocalPhone(req.body.phone);
      const matchmakerPhone = normalizePhone(req.body.matchmakerPhone);

      let decodedToken;

      try {
        decodedToken = await admin
          .auth()
          .verifyIdToken(String(req.body.firebaseIdToken));
      } catch (error) {
        if (!isInvalidFirebaseToken(error)) {
          throw temporaryUnavailable(error);
        }

        logAuthEvent('firebase-token-rejected', {code: error?.code || 'unknown'});
        throw invalidCandidateSession();
      }

      const verifiedPhone = normalizeLocalPhone(decodedToken.phone_number);

      if (!verifiedPhone || verifiedPhone !== phone) {
        logAuthEvent('firebase-phone-mismatch');
        throw invalidCandidateSession();
      }

      const matchmaker = await findActiveMatchmaker(matchmakerPhone);

      if (!matchmaker) {
        logAuthEvent('matchmaker-link-rejected');
        throw invalidCandidateSession();
      }

      res.json(await buildCandidateSession(matchmaker, phone, matchmakerPhone));
    } catch (error) {
      next(error);
    }
  });
}

module.exports = candidateRoutes;
