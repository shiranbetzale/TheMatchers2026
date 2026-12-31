const path = require('path');
const APP_ENV = process.env.APP_ENV;

if (APP_ENV !== 'qa' && APP_ENV !== 'prod') {
  throw new Error(`APP_ENV must be "qa" or "prod" (got "${APP_ENV || ''}").`);
}

// Variables already set (e.g. by Render) are never overridden by the file.
require('dotenv').config({
  path: path.join(__dirname, `.env.${APP_ENV}`),
  override: false,
});
const cors = require('cors');
const express = require('express');
const http = require('http');
let morgan;
try {
  morgan = require('morgan');
} catch (err) {
  morgan = null;
}
const {getFirebaseApp} = require('./config/firebase');
const {assertSecureEnvironment} = require('./config/environment');
const {connectToDatabase} = require('./config/db');
const usersRouter = require('./routes/users');
const authRouter = require('./routes/auth');
const invitationsRouter = require('./routes/invitations');
const profilesRouter = require('./routes/profiles');
const matchesRouter = require('./routes/matches');
const contactRouter = require('./routes/contact');
const logsRouter = require('./routes/logs');
const statsRouter = require('./routes/stats');
const notificationsRouter = require('./routes/notifications');
const uploadsRouter = require('./routes/uploads');
const {requestRoute, redactForLog} = require('./services/logRedaction');
const {addLog} = require('./services/logStore');
const {errorHandler, requestContext} = require('./middleware/errorHandler');
const {startMeetingReminderScheduler} = require('./services/meetingReminders');

const app = express();
const PORT = process.env.PORT || 4000;

// Render terminates TLS in front of the app: one proxy hop. req.ip is then the
// client address from X-Forwarded-For, which the rate limits depend on. Without
// this, every client would count against the proxy's single address.
app.set('trust proxy', 1);

const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

app.use(
  cors(
    allowedOrigins.length > 0
      ? {origin: allowedOrigins}
      : undefined,
  ),
);
app.use(requestContext);
app.use(express.json());
if (morgan) {
  // The access line carries the path only, never the query string, and the
  // request id that the error response also returns.
  app.use(
    morgan((tokens, req, res) =>
      [
        tokens.method(req, res),
        requestRoute(req),
        tokens.status(req, res),
        `${tokens['response-time'](req, res)} ms`,
        `rid=${req.requestId || '-'}`,
      ].join(' '),
    ),
  );
}

app.use((req, res, next) => {
  const startedAt = Date.now();
  res.on('finish', () => {
    if (req.path === '/health' || req.path.startsWith('/api/logs')) {
      return;
    }

    if (req.method !== 'GET' || res.statusCode >= 400) {
      addLog({
        action: `${req.method} ${requestRoute(req)}`,
        message: `Status ${res.statusCode}`,
        user: req.user,
        metadata: {
          statusCode: res.statusCode,
          durationMs: Date.now() - startedAt,
          requestId: req.requestId,
        },
      }).catch(err => {
        console.error('[server] Failed to write request log', redactForLog(err));
      });
    }
  });

  next();
});

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: Date.now(),
  });
});

// Express restores baseUrl when a router exits. Keep the static mount
// declaration available to the finish callback, including for errors.
function mountRouter(prefix, router) {
  app.use(prefix, (req, _res, next) => {
    req.logRoutePrefix = prefix;
    next();
  }, router);
}

mountRouter('/auth', authRouter);
mountRouter('/api/invitations', invitationsRouter);
mountRouter('/api/profiles', profilesRouter);
mountRouter('/api/matches', matchesRouter);
mountRouter('/api/users', usersRouter);
mountRouter('/api/contact', contactRouter);
mountRouter('/api/logs', logsRouter);
mountRouter('/api/stats', statsRouter);
mountRouter('/api/notifications', notificationsRouter);
mountRouter('/api/uploads', uploadsRouter);

app.use((req, res) => {
  res.status(404).json({
    error: 'not_found',
    path: req.originalUrl,
  });
});

// Unexpected errors return a generic message and a request id. Details go to
// the server log only (see middleware/errorHandler.js).
app.use(errorHandler);

async function start(port = PORT) {
  // Refuse weak or missing secrets before anything else runs.
  assertSecureEnvironment(process.env);

  // Validate Firebase config and credentials before accepting requests or
  // starting background schedulers. Any misconfiguration throws here.
  getFirebaseApp();
  await connectToDatabase();

  // Schedulers must not run (or the server must not start) with a broken setup.
  startMeetingReminderScheduler();

  const server = http.createServer(app);

  return new Promise((resolve, reject) => {
    server.on('error', reject);

    server.listen(port, '0.0.0.0', () => {
      console.log(`Backend server listening on port ${port}`);
      resolve(server);
    });
  });
}

if (require.main === module) {
  start().catch(err => {
    console.error('Failed to start backend server', err);
    process.exit(1);
  });
}

module.exports = {
  app,
  start,
};