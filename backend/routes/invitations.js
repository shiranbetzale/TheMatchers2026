const express = require('express');
const crypto = require('crypto');
const Invitation = require('../models/Invitation');
const Profile = require('../models/Profile');
const { requireAuth } = require('../middleware/auth');
const { getFirestore } = require('../config/firebase');
const { toMillis } = require('../models/firestoreModel/utils');
const { rateLimit, MINUTE } = require('../services/rateLimit');
const {
  assertNoDuplicateCandidate,
  lockCandidate,
} = require('./profiles/helpers');

const router = express.Router();

// 128 random bits. Codes issued before this change were 8 hex characters and
// stay valid until they expire or are claimed.
const CODE_BYTES = 16;
const MIN_CODE_LENGTH = 8;
const MAX_CODE_LENGTH = 64;
const MIN_EXPIRY_HOURS = 1;
const MAX_EXPIRY_HOURS = 168;
const DEFAULT_EXPIRY_HOURS = 48;
// A claim in progress holds the code for this long. A claim that crashed
// before it finished releases the code after the lease ends.
const CLAIM_LEASE_MS = 2 * MINUTE;

const INVITATIONS = 'invitations';

function generateCode() {
  return crypto.randomBytes(CODE_BYTES).toString('hex');
}

function invalidCode() {
  const error = new Error('Invalid or used code');
  error.status = 400;
  error.code = 'invalid_invitation';
  return error;
}

// Counts claims per client address and per code. The code is hashed inside the
// limiter, so the counter never stores it.
const claimLimits = rateLimit({
  name: 'invitation-claim',
  limit: 10,
  windowMs: 15 * MINUTE,
  keys: req => [
    req.ip ? `invitation-claim:ip:${req.ip}` : null,
    typeof req.body?.code === 'string' && req.body.code.trim()
      ? `invitation-claim:code:${req.body.code.trim()}`
      : null,
  ],
});

// Reserves a pending (or lease-expired) invitation for one claim. Runs as a
// Firestore transaction, so two claims for the same code cannot both reserve it.
async function reserveInvitation(code, now = Date.now()) {
  const db = getFirestore();
  const collection = db.collection(INVITATIONS);

  return db.runTransaction(async transaction => {
    const snapshot = await transaction.get(
      collection.where('code', '==', code).limit(1),
    );
    const doc = snapshot.docs[0];
    if (!doc) {
      return null;
    }

    const data = doc.data();
    const leaseEnded = data.status === 'claiming' && toMillis(data.claimLeaseUntil) <= now;
    const available = data.status === 'pending' || leaseEnded;

    if (!available || !(toMillis(data.expiresAt) > now)) {
      return null;
    }

    const claimToken = crypto.randomUUID();
    transaction.update(collection.doc(doc.id), {
      status: 'claiming',
      claimToken,
      claimLeaseUntil: new Date(now + CLAIM_LEASE_MS),
    });

    return {
      invitationId: doc.id,
      assignedMatchmaker: data.assignedMatchmaker,
      claimToken,
    };
  });
}

// Marks the reserved invitation as claimed, only while this claim still holds
// it. Returns false when the lease was taken over.
async function completeInvitation(reservation, profileId) {
  const db = getFirestore();
  const ref = db.collection(INVITATIONS).doc(reservation.invitationId);

  return db.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);
    if (!snapshot.exists || snapshot.data().claimToken !== reservation.claimToken) {
      return false;
    }

    transaction.update(ref, {
      status: 'claimed',
      claimedByProfile: profileId,
      claimToken: null,
      claimLeaseUntil: null,
      claimedAt: new Date(),
    });
    return true;
  });
}

// Returns the reservation to pending after a failed claim, if it still holds it.
async function releaseInvitation(reservation) {
  const db = getFirestore();
  const ref = db.collection(INVITATIONS).doc(reservation.invitationId);

  await db.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);
    if (!snapshot.exists || snapshot.data().claimToken !== reservation.claimToken) {
      return;
    }

    transaction.update(ref, {
      status: 'pending',
      claimToken: null,
      claimLeaseUntil: null,
    });
  });
}

// יצירת קוד הזמנה למשודך חדש
router.post('/', requireAuth(['admin', 'matchmaker']), async (req, res, next) => {
  try {
    const assignedMatchmaker = req.user.id;
    const requested = Number(req.body?.expiresInHours ?? DEFAULT_EXPIRY_HOURS);
    const hours = Number.isFinite(requested)
      ? Math.min(MAX_EXPIRY_HOURS, Math.max(MIN_EXPIRY_HOURS, requested))
      : DEFAULT_EXPIRY_HOURS;
    const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);

    const invitation = await Invitation.create({
      code: generateCode(),
      assignedMatchmaker,
      expiresAt,
    });

    res.status(201).json({ invitation });
  } catch (error) {
    next(error);
  }
});

// מימוש קוד הזמנה: יצירת פרופיל משודך חדש
router.post('/claim', claimLimits, async (req, res, next) => {
  let reservation = null;
  try {
    const { code, fullName, phone, email, gender, city, age } = req.body || {};
    if (!code || !fullName || !phone) {
      const error = new Error('code, fullName, phone are required');
      error.status = 400;
      throw error;
    }

    const cleanCode = String(code).trim();
    if (cleanCode.length < MIN_CODE_LENGTH || cleanCode.length > MAX_CODE_LENGTH) {
      throw invalidCode();
    }

    reservation = await reserveInvitation(cleanCode);
    if (!reservation) {
      throw invalidCode();
    }

    let profile;
    let releaseCandidate = null;
    try {
      // The same candidate may not be added twice, through a code either.
      // A refused claim gives the code back (released below).
      releaseCandidate = await lockCandidate({fullName, phone});
      await assertNoDuplicateCandidate({fullName, phone});

      profile = await Profile.create({
        fullName,
        phone,
        email,
        gender,
        city,
        age,
        assignedMatchmaker: reservation.assignedMatchmaker,
      });
    } catch (error) {
      await releaseInvitation(reservation).catch(() => undefined);
      throw error;
    } finally {
      await releaseCandidate?.();
    }

    const completed = await completeInvitation(reservation, profile.id);
    if (!completed) {
      // The lease expired during the claim and another claim took the code.
      // The profile was created, so it is kept and the caller is told so.
      const error = new Error('The invitation was claimed by another request');
      error.status = 409;
      error.code = 'invitation_conflict';
      throw error;
    }

    res.status(201).json({ profile });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
