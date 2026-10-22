const {admin} = require('../../config/firebase');
const {normalizePhone, normalizeLocalPhone, toInternationalPhone} = require('./phone');
const {findUserByPhone} = require('./userLookup');
const {requireFields, createHttpError} = require('./validation');
const {createCandidateToken} = require('./tokens');
const {requestTwilioVerify} = require('./twilio');
const {isStoreReviewCandidateLogin} = require('./storeReview');

async function requireActiveMatchmaker(matchmakerPhone) {
  const matchmaker = await findUserByPhone(matchmakerPhone);

  if (
    !matchmaker ||
    matchmaker.isActive === false ||
    (matchmaker.role !== 'matchmaker' && matchmaker.role !== 'admin')
  ) {
    throw createHttpError('matchmaker not found', 404);
  }

  return matchmaker;
}

function buildCandidateSession(matchmaker, phone, matchmakerPhone) {
  return {
    user: {
      id: matchmaker.id || matchmaker._id,
      phone,
      role: 'user',
      matchmakerPhone,
    },
    token: createCandidateToken(matchmaker, phone),
    nextScreen: 'Wizard',
  };
}

function candidateRoutes(router) {
  router.post('/candidate/send-code', async (req, res, next) => {
    try {
      requireFields(['phone', 'matchmakerPhone'], req.body);

      const phone = normalizePhone(req.body.phone);
      const matchmakerPhone = normalizePhone(req.body.matchmakerPhone);
      const matchmaker = await findUserByPhone(matchmakerPhone);

      console.log('candidate login check', {
        phone,
        matchmakerPhone,
        matchmaker: matchmaker
          ? {
              id: matchmaker.id || matchmaker._id,
              phone: matchmaker.phone,
              role: matchmaker.role,
              isActive: matchmaker.isActive,
            }
          : null,
      });

      if (
        !matchmaker ||
        matchmaker.isActive === false ||
        (matchmaker.role !== 'matchmaker' && matchmaker.role !== 'admin')
      ) {
        throw createHttpError('matchmaker not found', 404);
      }

      res.json({
        ok: true,
        phone,
        matchmakerPhone,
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
        throw createHttpError('invalid firebase token', 401);
      }

      const verifiedPhone = normalizeLocalPhone(decodedToken.phone_number);

      if (!verifiedPhone || verifiedPhone !== phone) {
        throw createHttpError('phone mismatch', 401);
      }

      res.json(buildCandidateSession(matchmaker, phone, matchmakerPhone));
    } catch (error) {
      next(error);
    }
  });

  router.post('/candidate/verify-code', async (req, res, next) => {
    try {
      requireFields(['phone', 'matchmakerPhone', 'code'], req.body);

      const phone = normalizeLocalPhone(req.body.phone);
      const matchmakerPhone = normalizePhone(req.body.matchmakerPhone);
      const code = normalizePhone(req.body.code);
      const matchmaker = await requireActiveMatchmaker(matchmakerPhone);

      if (
        code !== matchmakerPhone &&
        !isStoreReviewCandidateLogin({phone, matchmakerPhone, code})
      ) {
        throw createHttpError('invalid candidate code', 401);
      }

      res.json(buildCandidateSession(matchmaker, phone, matchmakerPhone));
    } catch (error) {
      next(error);
    }
  });
}

module.exports = candidateRoutes;
