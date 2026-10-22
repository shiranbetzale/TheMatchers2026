const jwt = require('jsonwebtoken');

function createToken(user) {
  return jwt.sign(
    {
      sub: user.id || user._id,
      role: user.role,
      phone: user.phone,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: '7d',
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
      expiresIn: '7d',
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
  createToken,
  createCandidateToken,
  sanitizeUser,
};
