// Central redaction for everything the backend writes to logs or to the
// request log store. Two layers: keys that carry secrets or personal data are
// replaced wholesale, and strings are scrubbed for tokens, phone numbers,
// e-mail addresses and signed storage URLs. Use `redactForLog` on any value
// before it is logged, stored or echoed in a diagnostic.

const crypto = require('crypto');

const REDACTED = '[REDACTED]';
const MAX_DEPTH = 6;
const MAX_STRING_LENGTH = 500;

// Lower-cased key names whose values are never logged.
const SENSITIVE_KEYS = new Set([
  'password',
  'passwordhash',
  'newpassword',
  'token',
  'accesstoken',
  'idtoken',
  'firebaseidtoken',
  'authorization',
  'cookie',
  'jwt',
  'otp',
  'code',
  'verificationcode',
  'candidatecode',
  'phone',
  'phonenumber',
  'mobile',
  'userphone',
  'matcherphone',
  'email',
  'mail',
  'useremail',
  'matchermail',
  'fullname',
  'name',
  'username',
  'userid',
  'matchername',
  'partnername',
  'firstname',
  'lastname',
  'url',
  'urls',
  'images',
  'imageurls',
  'body',
  'requestbody',
  'responsebody',
]);

const PATTERNS = [
  // Signed or private storage URLs, and any URL carrying a token.
  [/https?:\/\/[^\s"'<>]*(?:token=|alt=media|firebasestorage)[^\s"'<>]*/gi, '[URL]'],
  // Query parameters that carry credentials.
  [/([?&](?:token|code|password|otp)=)[^&\s"'<>]+/gi, '$1[REDACTED]'],
  // Bearer credentials.
  [/Bearer\s+[^\s"'<>]+/gi, 'Bearer [REDACTED]'],
  // JSON Web Tokens.
  [/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[JWT]'],
  // E-mail addresses.
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[EMAIL]'],
  // Israeli mobile and international phone numbers, with or without a prefix.
  [/(?<!\d)(?:\+?972[- ]?|0)5\d(?:[- ]?\d){7}(?!\d)/g, '[PHONE]'],
];

const scrubString = value => {
  let result = String(value);

  for (const [pattern, replacement] of PATTERNS) {
    result = result.replace(pattern, replacement);
  }

  return result.length > MAX_STRING_LENGTH
    ? `${result.slice(0, MAX_STRING_LENGTH)}…`
    : result;
};

const isSensitiveKey = key => SENSITIVE_KEYS.has(String(key).toLowerCase());

const redactError = error => ({
  name: error.name,
  code: typeof error.code === 'string' ? error.code : undefined,
  status: Number.isInteger(error.status) ? error.status : undefined,
  message: scrubString(error.message || ''),
});

function redactForLog(value, depth = 0) {
  if (value === null || value === undefined) {
    return value;
  }

  if (depth > MAX_DEPTH) {
    return '[TRUNCATED]';
  }

  if (typeof value === 'string') {
    return scrubString(value);
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (value instanceof Error) {
    return redactError(value);
  }

  if (Array.isArray(value)) {
    return value.map(item => redactForLog(item, depth + 1));
  }

  if (typeof value === 'object') {
    const result = {};

    for (const [key, child] of Object.entries(value)) {
      result[key] = isSensitiveKey(key)
        ? REDACTED
        : redactForLog(child, depth + 1);
    }

    return result;
  }

  return REDACTED;
}

// A keyed pseudonym for a user id. Candidate ids contain a phone number, so a
// plain hash could be reversed by guessing numbers; the HMAC key never leaves
// the server. The same user always gets the same pseudonym, so an audit trail
// stays useful without storing the identity.
function pseudonymizeUserId(userId) {
  const id = String(userId || '');

  if (!id) {
    return '';
  }

  const secret = process.env.LOG_PSEUDONYM_SECRET || process.env.JWT_SECRET || '';

  return crypto
    .createHmac('sha256', secret)
    .update(id)
    .digest('hex')
    .slice(0, 16);
}

// Both pieces are route declarations. Never fall back to a request URL,
// including for unmatched paths and errors raised before routing.
function requestRoute(req) {
  const path = req.route?.path;
  if (typeof path !== 'string') {
    return '[unmatched]';
  }
  const prefix = req.logRoutePrefix || '';
  return prefix && path === '/' ? prefix : prefix + path;
}

module.exports = {
  requestRoute,
  REDACTED,
  pseudonymizeUserId,
  redactForLog,
  scrubString,
};
