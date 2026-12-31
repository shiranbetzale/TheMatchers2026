// A request that carried the session token was refused with 401: the session
// was ended on the server (sign-out elsewhere, a password change, or expiry).
// session.ts registers the handler. It lives in its own module, so api.ts and
// session.ts do not import each other.
let handler: (() => void) | null = null;

export const setUnauthorizedHandler = (next: (() => void) | null) => {
  handler = next;
};

export const notifyUnauthorized = () => {
  handler?.();
};
