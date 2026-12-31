const crypto = require('crypto');

const {getFirestore} = require('../config/firebase');
const {publicHttpError, temporaryUnavailable} = require('../middleware/errorHandler');

// Fixed-window counters kept in Firestore, so every backend instance shares
// the same counts. Each counter is one document, named by a hash of the limit
// name and the key. The key may contain a phone number or an IP address, so
// only the hash is stored.
const COLLECTION = 'rateLimits';

const counterId = (name, key) =>
  crypto.createHash('sha256').update(`${name}|${key}`).digest('hex');

// Counts one attempt. Returns {allowed, retryAfterSec}. Runs in a transaction,
// so concurrent requests on another instance cannot both take the last slot.
async function consume({name, key, limit, windowMs, now = Date.now()}) {
  const db = getFirestore();
  const ref = db.collection(COLLECTION).doc(counterId(name, key));

  return db.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);
    const current = snapshot.exists ? snapshot.data() : null;
    const expired = !current || now - Number(current.windowStart) >= windowMs;
    const windowStart = expired ? now : Number(current.windowStart);
    const count = expired ? 0 : Number(current.count);

    if (count >= limit) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((windowStart + windowMs - now) / 1000)),
      };
    }

    transaction.set(ref, {count: count + 1, windowStart});
    return {allowed: true, retryAfterSec: 0};
  });
}

// Express middleware. `keys(req)` returns the keys to count for this request
// (for example the client IP and a normalized phone number). Every key must
// be under its limit. A store failure answers 503 and does not let the
// request through.
function rateLimit({name, limit, windowMs, keys}) {
  return async (req, res, next) => {
    try {
      const keyResult = keys(req);
      const keyList = (Array.isArray(keyResult) ? keyResult : [keyResult]).filter(Boolean);

      for (const key of keyList) {
        const result = await consume({name, key, limit, windowMs});

        if (!result.allowed) {
          res.set('Retry-After', String(result.retryAfterSec));
          return next(
            publicHttpError(
              429,
              'rate_limited',
              'Too many attempts. Please wait a while and try again.',
            ),
          );
        }
      }

      return next();
    } catch (error) {
      return next(temporaryUnavailable(error));
    }
  };
}

const ipKey = prefix => req => (req.ip ? `${prefix}:ip:${req.ip}` : null);

const phoneKey = (prefix, field = 'phone') => req => {
  const digits = String(req.body?.[field] || '').replace(/\D/g, '');
  return digits ? `${prefix}:phone:${digits}` : null;
};

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

module.exports = {
  COLLECTION,
  HOUR,
  MINUTE,
  consume,
  ipKey,
  phoneKey,
  rateLimit,
};
