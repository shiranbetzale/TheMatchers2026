const crypto = require('crypto');
const {promisify} = require('util');

const pbkdf2 = promisify(crypto.pbkdf2);

// Stored format: pbkdf2-sha512$<iterations>$<salt hex>$<hash hex>
// Records written before this format are `<salt hex>:<hash hex>` with 10,000
// iterations. They still verify, and login rehashes them (needsRehash).
const FORMAT = 'pbkdf2-sha512';
const ITERATIONS = 210000;
const LEGACY_ITERATIONS = 10000;
const KEY_LENGTH = 64;
const SALT_BYTES = 16;

// Async, so a login does not block the event loop for the whole derivation.
async function hashPassword(password) {
  const salt = crypto.randomBytes(SALT_BYTES).toString('hex');
  const hash = (await pbkdf2(String(password), salt, ITERATIONS, KEY_LENGTH, 'sha512')).toString('hex');

  return `${FORMAT}$${ITERATIONS}$${salt}$${hash}`;
}

function parseStored(stored) {
  if (typeof stored !== 'string' || !stored) {
    return null;
  }

  if (stored.startsWith(`${FORMAT}$`)) {
    const [, iterations, salt, hash] = stored.split('$');
    const count = Number(iterations);

    if (!Number.isInteger(count) || count < 1 || !salt || !hash) {
      return null;
    }

    return {iterations: count, salt, hash};
  }

  const [salt, hash] = stored.split(':');

  if (!salt || !hash) {
    return null;
  }

  return {iterations: LEGACY_ITERATIONS, salt, hash, legacy: true};
}

// Returns {valid, needsRehash}. needsRehash is true only for a correct password
// stored with an older format or fewer iterations, so the caller can upgrade it.
async function verifyPassword(password, stored) {
  const parsed = parseStored(stored);

  if (!parsed) {
    return {valid: false, needsRehash: false};
  }

  const expected = Buffer.from(parsed.hash, 'hex');
  const actual = await pbkdf2(String(password), parsed.salt, parsed.iterations, expected.length || KEY_LENGTH, 'sha512');
  const valid = expected.length === actual.length && crypto.timingSafeEqual(expected, actual);

  return {
    valid,
    needsRehash: valid && (Boolean(parsed.legacy) || parsed.iterations < ITERATIONS),
  };
}

module.exports = {
  ITERATIONS,
  hashPassword,
  verifyPassword,
};
