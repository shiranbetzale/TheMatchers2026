const express = require('express');
const jwt = require('jsonwebtoken');

function createTestApp(path, router) {
  const app = express();
  app.use(express.json());
  app.use(path, router);
  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    // Mirrors server.js and middleware/errorHandler.js: a specific client-error
    // code is returned as `error`. A 5xx returns only its fixed public code, or
    // the generic code, never the error message.
    if (status >= 500) {
      res.status(status).json({
        error: err.publicCode || 'server_error',
        message: err.publicMessage,
      });
      return;
    }
    const code = typeof err.code === 'string' ? err.code : null;
    res.status(status).json({
      error: code || err.message || 'request_failed',
      field: err.field,
    });
  });
  return app;
}

async function createAuthedUser(User, overrides = {}) {
  const user = new User({
    fullName: 'Test User',
    phone: '0500000000',
    email: 'test-user@example.com',
    role: 'admin',
    isActive: true,
    ...overrides,
  });

  if (typeof user.setPassword === 'function') {
    await user.setPassword('password123');
  }

  await user.save();

  const token = jwt.sign(
    {sub: user.id, role: user.role, phone: user.phone},
    process.env.JWT_SECRET,
    {expiresIn: '1h'},
  );

  return {user, token};
}

// A candidate account holder, signed in through a matchmaker exactly as the
// production candidate login issues the token.
async function createCandidateSession(User, {matchmaker, phone}) {
  const {createCandidateToken} = require('../routes/auth/tokens');
  const token = createCandidateToken(matchmaker.user, phone);
  return {
    user: {id: `candidate-${String(phone).replace(/\D/g, '')}`, phone},
    matchmaker,
    token,
  };
}

module.exports = {createTestApp, createAuthedUser, createCandidateSession};
