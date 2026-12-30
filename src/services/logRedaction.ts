// Redaction for anything the app writes to the console, crash reports or
// analytics. Secrets and personal details are removed before they leave the
// device. Mirrors backend/services/logRedaction.js.

export const REDACTED = '[REDACTED]';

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
  'headers',
  'config',
  'request',
  'response',
  'draft',
  'values',
]);

// Order matters: URLs and credentials are replaced before generic patterns.
const PATTERNS: Array<[RegExp, string]> = [
  [/https?:\/\/[^\s"'<>]*(?:token=|alt=media|firebasestorage)[^\s"'<>]*/gi, '[URL]'],
  [/([?&](?:token|code|password|otp)=)[^&\s"'<>]+/gi, '$1[REDACTED]'],
  [/Bearer\s+[^\s"'<>]+/gi, 'Bearer [REDACTED]'],
  [/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[JWT]'],
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[EMAIL]'],
  // Phone numbers, with or without a country prefix. The leading group keeps
  // the character before the number, since lookbehind is not used here.
  [/(^|\D)(?:\+?972[- ]?|0)5\d(?:[- ]?\d){7}(?!\d)/g, '$1[PHONE]'],
];

export const scrubString = (value: string): string => {
  let result = value;

  for (const [pattern, replacement] of PATTERNS) {
    result = result.replace(pattern, replacement);
  }

  return result.length > MAX_STRING_LENGTH
    ? `${result.slice(0, MAX_STRING_LENGTH)}…`
    : result;
};

const isSensitiveKey = (key: string) => SENSITIVE_KEYS.has(key.toLowerCase());

// Errors are reduced to their name, code, HTTP status and scrubbed message. A
// request or response object is never copied: it carries headers and bodies.
export const redactError = (error: Error) => {
  const withResponse = error as Error & {
    code?: unknown;
    response?: {status?: unknown};
  };
  const status = withResponse.response?.status;

  return {
    name: error.name,
    code: typeof withResponse.code === 'string' ? withResponse.code : undefined,
    status: typeof status === 'number' ? status : undefined,
    message: scrubString(error.message || ''),
  };
};

export const redactForLog = (value: unknown, depth = 0): unknown => {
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

  if (value instanceof Error) {
    return redactError(value);
  }

  if (Array.isArray(value)) {
    return value.map(item => redactForLog(item, depth + 1));
  }

  if (typeof value === 'object') {
    const result: Record<string, unknown> = {};

    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      result[key] = isSensitiveKey(key) ? REDACTED : redactForLog(child, depth + 1);
    }

    return result;
  }

  return REDACTED;
};
