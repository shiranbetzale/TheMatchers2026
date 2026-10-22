function toMillis(value) {
  if (!value) return 0;
  if (value instanceof Date) return value.getTime();
  if (typeof value.toDate === 'function') return value.toDate().getTime();
  return new Date(value).getTime();
}

function normalizeValue(value) {
  if (value === undefined) {
    return undefined;
  }

  if (value instanceof Date) {
    return value;
  }

  if (value && typeof value.toDate === 'function') {
    return value.toDate();
  }

  if (Array.isArray(value)) {
    return value.map(normalizeValue).filter(item => item !== undefined);
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .map(([key, nextValue]) => [key, normalizeValue(nextValue)])
        .filter(([, nextValue]) => nextValue !== undefined),
    );
  }

  return value;
}

function sanitizeData(data) {
  return Object.fromEntries(
    Object.entries(data)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => [key, normalizeValue(value)]),
  );
}

function createDuplicateError(field) {
  const error = new Error(`${field} is already in use`);
  error.code = 11000;
  error.keyPattern = {[field]: 1};
  return error;
}

function isMatch(data, query = {}) {
  return Object.entries(query).every(([key, expected]) => {
    if (key === '$or' && Array.isArray(expected)) {
      return expected.some(nextQuery => isMatch(data, nextQuery));
    }

    const actual = data[key];

    if (expected && typeof expected === 'object' && !Array.isArray(expected)) {
      if ('$in' in expected) {
        return expected.$in.map(String).includes(String(actual));
      }

      if ('$ne' in expected) {
        return String(actual) !== String(expected.$ne);
      }
    }

    return String(actual) === String(expected);
  });
}

module.exports = {
  toMillis,
  normalizeValue,
  sanitizeData,
  createDuplicateError,
  isMatch,
};
