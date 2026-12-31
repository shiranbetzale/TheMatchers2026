// First and last name sit beside fullName, which stays the name everything else
// reads. Older app versions send only fullName, and an existing fullName is never
// split.

const normalizeName = value =>
  typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';

const composeFullName = (firstName, lastName) =>
  `${normalizeName(firstName)} ${normalizeName(lastName)}`.trim();

const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

function invalidName(field) {
  const error = new Error('First name and last name are both required');
  error.status = 400;
  error.field = field;
  return error;
}

// Changes `updates` in place. `stored` is the profile being edited, if any.
function applyNameParts(updates, stored) {
  for (const key of ['firstName', 'lastName']) {
    if (has(updates, key) && typeof updates[key] !== 'string') {
      throw invalidName('fullName');
    }
  }

  const firstName = normalizeName(updates.firstName);
  const lastName = normalizeName(updates.lastName);

  if (firstName || lastName) {
    if (!firstName || !lastName) {
      throw invalidName('fullName');
    }

    const fullName = composeFullName(firstName, lastName);
    const storedName = stored?.fullName || stored?.name;

    updates.firstName = firstName;
    updates.lastName = lastName;

    if (storedName && normalizeName(storedName) === fullName) {
      // Same name: the stored spelling stays untouched.
      delete updates.fullName;
    } else {
      updates.fullName = fullName;
    }
    return;
  }

  delete updates.firstName;
  delete updates.lastName;

  // An older app renamed the candidate: the stored parts no longer match.
  const hasStoredParts = Boolean(stored?.firstName || stored?.lastName);

  if (
    hasStoredParts &&
    has(updates, 'fullName') &&
    normalizeName(updates.fullName) !==
      composeFullName(stored.firstName, stored.lastName)
  ) {
    updates.firstName = '';
    updates.lastName = '';
  }
}

module.exports = {applyNameParts, composeFullName, normalizeName};
