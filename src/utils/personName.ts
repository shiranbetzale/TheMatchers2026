// First and last name are entered separately. `fullName` stays the stored name
// that display, search, sorting and matching read. An existing full name is
// never split: only what the user types becomes a first or last name.
export const normalizeName = (value: unknown) =>
  String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ');

// Empty until both parts are filled.
export const composeFullName = (firstName: unknown, lastName: unknown) => {
  const first = normalizeName(firstName);
  const last = normalizeName(lastName);

  return first && last ? `${first} ${last}` : '';
};

// A card saved before the two fields existed has only a full name. A single
// word becomes the first name. More words are not split.
// `legacyNamePrefill` remembers what the two fields started with.
export const getLegacyNameValues = (profile: {
  fullName?: unknown;
  firstName?: unknown;
  lastName?: unknown;
}): Record<string, string> => {
  const fullName = normalizeName(profile.fullName);

  if (
    !fullName ||
    normalizeName(profile.firstName) ||
    normalizeName(profile.lastName)
  ) {
    return {};
  }

  const firstName = fullName.includes(' ') ? '' : fullName;

  return {
    firstName,
    legacyNamePrefill: firstName,
    // Shown read-only, so the saved name does not look lost.
    ...(firstName ? {} : {savedFullName: fullName, hasSavedFullName: 'true'}),
  };
};

// While the name fields of such a card are as loaded, they are not required, so
// other fields can be edited without inventing a last name.
export const isLegacyNameUntouched = (values: Record<string, string>) =>
  values.legacyNamePrefill !== undefined &&
  normalizeName(values.firstName) === values.legacyNamePrefill &&
  !normalizeName(values.lastName);

// Without both parts the payload keeps the existing full name and sends no parts.
export const applyNameToPayload = (
  payload: Record<string, unknown>,
  values: Record<string, string>,
) => {
  const fullName = composeFullName(values.firstName, values.lastName);

  delete payload.legacyNamePrefill;
  delete payload.savedFullName;
  delete payload.hasSavedFullName;

  if (!fullName) {
    delete payload.firstName;
    delete payload.lastName;
    return;
  }

  payload.firstName = normalizeName(values.firstName);
  payload.lastName = normalizeName(values.lastName);
  payload.fullName = fullName;
};
