const allowedRoles = ['admin', 'matchmaker', 'user'];

function normalizePhone(value) {
  return String(value || '').replace(/\D/g, '');
}

function normalizeEmail(value) {
  return String(value || '')
    .trim()
    .toLowerCase();
}

function normalizeGender(value) {
  const normalized = String(value || '')
    .trim()
    .toLowerCase();

  if (normalized === 'male' || normalized === 'זכר') {
    return 'male';
  }

  if (normalized === 'female' || normalized === 'נקבה') {
    return 'female';
  }

  return undefined;
}

function createHttpError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function handleDuplicateKey(error) {
  if (error?.code === 11000) {
    const fields = Object.keys(error.keyPattern || {});
    const field = fields[0] || 'field';
    const err = new Error(`${field} is already in use`);
    err.status = 409;
    return err;
  }

  return error;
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

function requireUserFields({fullName, phone, email, password}) {
  if (!fullName || !phone || !email || !password) {
    throw createHttpError(
      'fullName, phone, email, and password are required',
      400,
    );
  }
}

module.exports = {
  allowedRoles,
  normalizePhone,
  normalizeEmail,
  normalizeGender,
  createHttpError,
  handleDuplicateKey,
  sanitizeUser,
  requireUserFields,
};
