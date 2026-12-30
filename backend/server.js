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
const {addLog} = require('./services/logStore');
const {startMeetingReminderScheduler} = require('./services/meetingReminders');

const app = express();
const PORT = process.env.PORT || 4000;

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
app.use(express.json());
if (morgan) {
  app.use(morgan('dev'));
}

app.use((req, res, next) => {
  const startedAt = Date.now();
  const originalJson = res.json.bind(res);

  res.json = body => {
    if (res.statusCode >= 400 && body && typeof body === 'object') {
      res.locals.errorMessage =
        res.locals.errorMessage || body.message || body.error;
    }

    return originalJson(body);
  };

  res.on('finish', () => {
    if (req.path === '/health' || req.path.startsWith('/api/logs')) {
      return;
    }

    if (req.method !== 'GET' || res.statusCode >= 400) {
      const errorMessage = res.locals.errorMessage;

      addLog({
        action: `${req.method} ${req.originalUrl}`,
        message: errorMessage
          ? `Status ${res.statusCode} · ${errorMessage}`
          : `Status ${res.statusCode}`,
        user: req.user,
        metadata: {
          statusCode: res.statusCode,
          durationMs: Date.now() - startedAt,
          errorMessage: errorMessage || undefined,
        },
      }).catch(err => {
        console.error('[server] Failed to write request log', err);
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

app.use('/auth', authRouter);
app.use('/api/invitations', invitationsRouter);
app.use('/api/profiles', profilesRouter);
app.use('/api/matches', matchesRouter);
app.use('/api/users', usersRouter);
app.use('/api/contact', contactRouter);
app.use('/api/logs', logsRouter);
app.use('/api/stats', statsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/uploads', uploadsRouter);

app.use((req, res) => {
  res.status(404).json({
    error: 'not_found',
    path: req.originalUrl,
  });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.status || (err.code === 11000 ? 409 : 500);

  res.locals.errorMessage = err.message || 'Unexpected error';

  // Client errors (4xx) may carry a specific code, such as image_not_owned,
  // which the app maps to its own message. Server errors keep the generic code.
  const errorCode =
    status < 500 && typeof err.code === 'string' ? err.code : 'server_error';

  res.status(status).json({
    error: errorCode,
    message: err.message || 'Unexpected error',
  });
});

async function start(port = PORT) {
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