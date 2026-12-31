const crypto = require('crypto');
const {redactForLog, requestRoute, scrubString} = require('../services/logRedaction');

const UNEXPECTED_MESSAGE =
  'An unexpected server error occurred. Please try again. Quote the request ID if you contact support.';

// Gives every request an id, returned in the X-Request-Id header, so a user
// report can be matched to the server log without exposing internal details.
function requestContext(req, res, next) {
  req.requestId = crypto.randomUUID();
  res.setHeader('X-Request-Id', req.requestId);
  next();
}

// Keeps the first frames of a stack, with personal data scrubbed. Server logs
// only; never sent to the client.
function summarizeStack(error) {
  return String(error?.stack || '')
    .split('\n')
    .slice(0, 6)
    .map(line => scrubString(line))
    .join('\n');
}

// A server error whose code and message the app may show. Only the fixed codes
// and messages written in the routes are used; everything else is hidden.
function publicServerError(code, message) {
  return Object.assign(new Error(message), {
    status: 500,
    publicCode: code,
    publicMessage: message,
  });
}

// A non-5xx-or-5xx error with a fixed public code and message, for example a
// 503 for a temporary infrastructure failure or a 429 for a rate limit.
function publicHttpError(status, code, message, extra = {}) {
  // publicCode/publicMessage are what a 5xx response shows; code is for 4xx.
  return Object.assign(new Error(message), {
    status,
    code,
    publicCode: code,
    publicMessage: message,
    ...extra,
  });
}

// A temporary failure of a dependency (database, storage, rate-limit store).
// The client is told to retry; no credential is treated as invalid.
function temporaryUnavailable(error) {
  const wrapped = publicHttpError(
    503,
    'temporarily_unavailable',
    'The service is temporarily unavailable. Please try again.',
  );
  wrapped.cause = error;
  return wrapped;
}

function describeFailure(error, status) {
  if (error?.type === 'entity.parse.failed') {
    return {
      status: 400,
      code: 'invalid_json',
      message: 'The request body is not valid JSON.',
    };
  }

  if (status >= 500) {
    return {
      status,
      code:
        typeof error?.publicCode === 'string' ? error.publicCode : 'server_error',
      message:
        typeof error?.publicMessage === 'string'
          ? error.publicMessage
          : UNEXPECTED_MESSAGE,
    };
  }

  return {
    status,
    // Client errors keep their own code (for example image_not_owned) and
    // their own message. Those messages are written by this server.
    code: typeof error?.code === 'string' ? error.code : 'request_failed',
    message: error?.message || 'The request could not be completed.',
  };
}

// The last error middleware. Returns a generic 500 body and logs the sanitized
// details, with the request id, so support can find the cause.
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const status = err?.status || (err?.code === 11000 ? 409 : 500);
  const failure = describeFailure(err, status);

  res.locals.errorMessage = scrubString(err?.message || 'Unexpected error');

  const logDetails = {
    requestId: req.requestId,
    method: req.method,
    path: requestRoute(req),
    status: failure.status,
    error: redactForLog(err),
  };

  if (failure.status >= 500) {
    console.error('[server] unexpected error', {
      ...logDetails,
      stack: summarizeStack(err),
    });
  } else {
    console.warn('[server] request rejected', logDetails);
  }

  res.status(failure.status).json({
    error: failure.code,
    message: failure.message,
    requestId: req.requestId,
  });
}

module.exports = {
  UNEXPECTED_MESSAGE,
  describeFailure,
  errorHandler,
  publicHttpError,
  publicServerError,
  requestContext,
  temporaryUnavailable,
};
