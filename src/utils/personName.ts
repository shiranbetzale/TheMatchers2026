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

// Without both parts the payload keeps the existing full name and sends no parts.
export const applyNameToPayload = (
  payload: Record<string, unknown>,
  values: Record<string, string>,
) => {
  const fullName = composeFullName(values.firstName, values.lastName);

  if (!fullName) {
    delete payload.firstName;
    delete payload.lastName;
    return;
  }

  payload.firstName = normalizeName(values.firstName);
  payload.lastName = normalizeName(values.lastName);
  payload.fullName = fullName;
};
