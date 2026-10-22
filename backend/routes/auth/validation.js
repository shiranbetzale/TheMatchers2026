function createHttpError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function requireFields(fields, body) {
  const missingField = fields.find(field => !String(body[field] || '').trim());

  if (missingField) {
    throw createHttpError(`${fields.join(', ')} are required`, 400);
  }
}

function validatePassword(password) {
  if (String(password || '').length < 6) {
    throw createHttpError('Password must contain at least 6 characters', 400);
  }
}

module.exports = {
  createHttpError,
  requireFields,
  validatePassword,
};
