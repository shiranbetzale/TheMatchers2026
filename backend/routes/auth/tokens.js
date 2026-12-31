const {randomUUID} = require('crypto');
const jwt = require('jsonwebtoken');

// One lifetime for every backend session token. The app uses the same value
// (returned as expiresAt on sign-in), so it never believes a session is valid
// after the server has stopped accepting it.
const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;
const TOKEN_TTL_MS = TOKEN_TTL_SECONDS * 1000;

const tokenExpiresAt = (now = Date.now()) => now + TOKEN_TTL_MS;

function createToken(user) {
  return jwt.sign(
    {
      sub: user.id || user._id,
      role: user.role,
      phone: user.phone,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: TOKEN_TTL_SECONDS,
      jwtid: randomUUID(),
    },
  );
}

function createCandidateToken(matchmaker, candidatePhone) {
  return jwt.sign(
    {
      sub: matchmaker.id || matchmaker._id,
      role: 'user',
      phone: candidatePhone,
      matchmakerPhone: matchmaker.phone,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: TOKEN_TTL_SECONDS,
      jwtid: randomUUID(),
    },
  );
}

function sanitizeUser(user) {
  return {
    id: user.id || user._id,
    fullName: user.fullName,
    phone: user.phone,
    email: user.email,
    role: user.role,
    gender: user.gender,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

module.exports = {
  TOKEN_TTL_MS,
  TOKEN_TTL_SECONDS,
  createToken,
  createCandidateToken,
  sanitizeUser,
  tokenExpiresAt,
};
