const express = require('express');
const jwt = require('jsonwebtoken');

function createTestApp(path, router) {
  const app = express();
  app.use(express.json());
  app.use(path, router);
  app.use((err, _req, res, _next) => {
    res.status(err.status || 500).json({
      error: err.message || 'server_error',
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
    user.setPassword('password123');
  }

  await user.save();

  const token = jwt.sign(
    {sub: user.id, role: user.role, phone: user.phone},
    process.env.JWT_SECRET,
    {expiresIn: '1h'},
  );

  return {user, token};
}

module.exports = {createTestApp, createAuthedUser};
