# Secure storage, drafts, logging and retention

Scope: how the app keeps sessions and candidate drafts on the device, how the backend reports errors, what is written to logs, and how long each store is kept.

## 1. Session and API token storage

Password, Firebase OTP and voice verification use one verified session write. The app notifies login listeners after confirming the whole record. A missing token, unsupported role or missing account id invalidates the session.

- The signed-in session (API token, role, account id, phone, name, e-mail, commitment acceptance and expiry) is one JSON record in the platform secure store, through `react-native-keychain` 11.x.
  - iOS: Keychain, `WHEN_UNLOCKED_THIS_DEVICE_ONLY`.
  - Android: the library's Keystore-backed encryption, with the record kept in app-private storage.
- The record's service name includes the environment: `thematchers.qa.session` or `thematchers.prod.session`. QA and PROD credentials never share an entry.
- Nothing from the session is written to AsyncStorage. Earlier versions wrote a token and account details there in plaintext.
- **Migration.** On the first start of this version, the plaintext AsyncStorage keys (`authToken`, `sessionExpiresAt`, `sessionRole`, `sessionPhone`, `sessionName`, `sessionEmail`, `sessionUserId`, `candidateCommitmentAcceptedAt`) are moved into the secure record and deleted.
  - If the secure store refuses the write or does not return the same value on read-back, the plaintext keys are still deleted. The user then signs in again. The app never keeps a plaintext copy.
  - If the secure store cannot be read at all, the plaintext keys stay in place for the next start, and the session is treated as absent until then.
- **Reinstall.** Keychain items survive an uninstall on iOS, but AsyncStorage does not. A marker key (`secureStoreInstalled`) in AsyncStorage tells the app whether this is the same install. A secure session without the marker is removed.
- **Write confirmation.** Every write is read back before it is trusted.
  - A read that throws is a temporary failure (locked device, busy store). It proves nothing about the stored data. The write is refused, and the stored entry is left as it is.
  - A read that returns different data, or an entry that cannot be parsed, is confirmed corruption. A corrupt entry is removed at the next read.
  - A write that cannot be confirmed is rolled back. The previous session is written back when it is still valid (not expired). Otherwise the entry is removed. The save call throws, and the app shows the sign-in error. The unconfirmed session is never kept.
  - The app never falls back to plaintext storage. Nothing is written to AsyncStorage on a failed write.
- **Unconfirmed marker.** Before any secure write or removal, the key `secureSessionUnconfirmed` is set in AsyncStorage. It is cleared only after the change is confirmed. If the app stops in between, or a rollback or removal fails, the marker is still there at the next start. The stored entry is then removed before anything is read from it, so an unconfirmed session cannot be restored.
- **Sign-out** (`clearSession`) removes the secure record, any legacy keys, and every saved draft on the device. It never throws. The result says what could not be removed:
  - Memory is cleared first, so the app is signed out even when the secure entry cannot be deleted. The entry is then removed at the next start, and the session is not returned in the meantime.
  - Subscribers are notified in every case, including after a failed removal.
  - A failed draft cleanup does not stop the sign-out (see section 2).
- **Expiry.** A session lasts 7 days from sign-in. The app uses the `expiresAt` the server returns on sign-in, which is the same moment the token expires (`TOKEN_TTL_MS` in `backend/routes/auth/tokens.js`). Only if a response omits it does the app use its 7-day fallback (`SESSION_DURATION_MS` in `src/services/session.ts`). When the session ends by expiry or a 401, the credentials are removed but encrypted drafts are kept, so the same account can continue after signing in again. An explicit sign-out deletes the drafts.

## 2. Candidate drafts

- A draft is encrypted with XChaCha20-Poly1305 (`@noble/ciphers`), using a fresh random 192-bit nonce for every save.
- The 256-bit key is generated on the device the first time it is needed, and stored only in the secure store, under `thematchers.<env>.draftKey`. It is never hardcoded and never written to AsyncStorage. The draft itself is never stored in the keychain. Only the key is.
- Each ciphertext is bound to its associated data: the environment, a keyed owner label (HMAC of the account id), the profile scope and the save time. A ciphertext copied to another account, another environment or another profile does not decrypt. A changed save time does not decrypt either.
- Storage keys are `secureDraft:v1:<env>:<owner label>:<scope>`. They contain no account id and no phone number.
- **Scope.** A new candidate uses the scope `new`. A draft for an existing profile may use that profile's id.
- **Account isolation.** A draft is readable only while the session that created it is valid, for the same account id. A leftover ciphertext of another account does not decrypt, because its owner label and associated data differ.
- **Retention policy.** A draft expires **7 days after it was last saved** (`WIZARD_DRAFT_TTL_MS` in `src/services/wizardDraft.ts`). Expired drafts are deleted when any draft is read, and by a sweep over all accounts on the device. A draft is deleted after it is submitted, and on sign-out.
- **Failure behavior.** If the key cannot be created or read, a draft is not saved. The save call throws an error, and nothing is written in plaintext.
- **Failed sign-out cleanup.** If the drafts cannot all be deleted at sign-out, the key `candidateWizardDraftPurgePending` stays in AsyncStorage. While it is set, no draft is read or saved, for any account. Each draft access retries the deletion. Drafts are readable again only after the deletion succeeds.
- **Migration.** During session initialization, before the Wizard opens, a plaintext draft written by an earlier version (`candidateWizardDraft:<user id>`) is encrypted into the current account's draft and the plaintext key is deleted. Plaintext drafts of other accounts are deleted, not moved, because they cannot be attributed safely. If the account cannot be verified or encryption fails, the plaintext is discarded. A retry preserves any existing encrypted draft.

## 3. Backend error responses

- **Every** HTTP 500 goes through the central handler (`backend/middleware/errorHandler.js`). No route writes a 500 response itself. A route that needs a 500 with a safe code calls `next(publicServerError(code, message))`.
- Unexpected errors return only:
  `{error: "server_error", message: "An unexpected server error occurred. Please try again. Quote the request ID if you contact support.", requestId}`.
- A few routes return a fixed public code and message for a known failure. These are the only 500 codes the app handles:
  - `upload_failed` (profile image upload)
  - `contact_save_failed`, `contact_requests_failed`, `contact_request_update_failed` (contact requests)
  The code and the message are fixed text written by the route. No error detail, Firestore code or configuration name is included.
- Every response carries an `X-Request-Id` header with the same id as the `requestId` in the body. The server log line for the failure uses the same id, so a report can be traced.
- Client errors (4xx) keep their codes and messages (for example `image_not_owned`, `partner_sync_required`, `matchmaker_link_required`). Those messages are written by the server and contain no internal detail.
- A malformed JSON body returns `invalid_json`. The body is never echoed back.
- The frontend reads the `error` code and the HTTP status. For a 5xx, it never displays the server message: the registration screen and the candidate wizard show their own localized text instead.

## 4. Logging and redaction

Redaction is centralized in two modules that apply the same rules:

- `backend/services/logRedaction.js`, used by the request log store, the error handler, the server logs, and every route that logs.
- `src/services/logRedaction.ts`, used by `installConsoleRedaction()` in `src/services/logger.ts` (installed from `index.js`), by the crash reporting wrapper, and by analytics event parameters.

**What is removed.** Values under sensitive keys are replaced with `[REDACTED]` at any depth. The keys include passwords, tokens and authorization headers, OTP and verification codes, phone numbers, e-mail addresses, names, image URLs, request and response bodies, drafts, and the `config`, `headers`, `request` and `response` objects of HTTP errors.

**What is scrubbed in text.** JWTs become `[JWT]`, bearer credentials `Bearer [REDACTED]`, phone numbers `[PHONE]`, e-mail addresses `[EMAIL]`, signed or private storage URLs `[URL]`, and query parameters `token=`, `code=`, `password=` and `otp=` lose their values.

**Errors.** An error is logged as its name, code, HTTP status and scrubbed message. Stacks are kept on the server only, scrubbed, and cut to six frames. Request and response objects are never copied.

**Request logging.** The access line contains the method, the declared route template (or `[unmatched]`), the status, the duration and the request id. It never contains a body.

**Audit events.** The request log store keeps the HTTP method and declared route template, a status message, the request id and timing metadata, the user's role, and a pseudonym of the user id. The pseudonym is an HMAC keyed with `LOG_PSEUDONYM_SECRET` (falls back to `JWT_SECRET`). New records never store names or phone numbers. Records written by earlier versions may still hold them. The list endpoint (`GET /api/logs`) removes `userName` and `userPhone` from every record before it responds, and the log screen never reads or displays them. Login failures are logged with the role and the pseudonym, never with the phone number.

**Log screen.** The screen shows the localized role (admin, matchmaker, candidate, or unknown role) and the pseudonymous reference (`userRef`). A legacy record without a reference shows "user details not recorded". Search covers the action, the message, the status and the role and reference, never a name or phone number.

**Frontend.** The only account attribute is an approved role. Analytics accepts known screen names and two custom events. `login_success` allows only the methods `password`, `firebase` and `voice`. `candidate_saved` accepts only counts 1 and 2. Other parameters are dropped. The account id and phone number are not sent, because candidate ids contain a phone number. In production builds, `console.log`, `console.info` and `console.debug` output is dropped, and `console.warn` and `console.error` output is redacted.

**Development output.** `logDev` in the profile routes prints only when `NODE_ENV` is not `production`, and every argument is redacted.

## 5. Environment settings (to apply manually, not changed by this work)

| Setting | Where | Value |
| --- | --- | --- |
| `NODE_ENV` | Render, QA and PROD backend services | `production` |
| `LOG_PSEUDONYM_SECRET` | Render, QA and PROD backend services | A random value, different from `JWT_SECRET` (for example 32 random bytes, base64) |
| `CANDIDATE_CONSENT_MODE` | Render, PROD | `record` during rollout, then unset (enforce). See `docs/candidate-account-rollout.md` |

Nothing in this change modifies Firebase or Render settings. The values above have to be set by whoever manages those services.

## 6. Retention and deletion

| Data | Where it lives | Retention | Deletion |
| --- | --- | --- | --- |
| Request log entries (action, scrubbed message, status, role, pseudonym) | Firestore `logs` collection | The newest 500 entries. Older entries are pruned on each write. | Automatic. An administrator can delete entries in the Firebase console. |
| Server console output | Render service logs | As set by the Render plan | Per the Render plan settings |
| Crash reports and analytics | Firebase Crashlytics and Analytics | As set in the Firebase project settings | Per the Firebase project settings. Review the setting before the release. |
| Session | Device secure store | 7 days from sign-in, or until sign-out, or until reinstall | Automatic on expiry (drafts kept) and sign-out (drafts deleted) |
| Candidate draft | Device AsyncStorage, encrypted | 7 days from the last save | Automatic on expiry, submission and sign-out |
| Draft key | Device secure store | Until the secure store entry is deleted | Not removed on sign-out. iOS keychain items can survive an uninstall. The key holds no data by itself. |

**Deletion requests.** When a person asks for their data to be deleted, remove their profiles through the admin flow, and remove any log entries that carry their pseudonym (search the `logs` collection by `userRef`). Crash and analytics data is handled through Firebase.

## 7. Rollback

- Backend: redeploy the previous build. The error responses and log entries revert to the earlier format. New log entries written by this version keep the redacted fields, which older readers display as empty.
- App: the secure store is read by this version only. A rollback to an earlier build signs users in again, because the plaintext keys were deleted during migration.
- Log list: an earlier app build shows the role and the reference as empty for records written by this version. It does not show any personal data, because `userName` and `userPhone` are no longer returned.

## 8. Remaining risks

- The candidate registry (`src/services/candidateRegistry.ts`) keeps candidate names and phone numbers in plaintext AsyncStorage, to detect duplicates. It is not a draft and was not moved in this change.
- Redaction is pattern-based. A personal detail that is not under a sensitive key and does not match a pattern (for example a free-text note about a candidate) is not removed from a log message.
- The keychain read can fail while the device is locked in the background. The session is then not returned, and the stored entry is left in place. Once the store is readable again, the session is read normally.
- If the marker removal fails after a confirmed write or a confirmed removal, the next start discards the entry. The user then signs in again. This is the chosen trade-off: the app fails closed.
- Log records written before the pseudonym change can still hold a name and a phone number in Firestore. They are not returned by the API. They are removed by the 500-entry cap, or by deletion in the Firebase console.
- The draft key is kept after sign-out, so that a new session can read the next draft. It holds no data by itself.
- `LOG_PSEUDONYM_SECRET` falls back to `JWT_SECRET` if it is not set. Changing `JWT_SECRET` then changes the pseudonyms, which breaks the link between old and new audit entries.

## Session 7 hardening: rate limits, storage paths, push, environment

- **Rate limits.** Password login, candidate SMS send and verify are limited per phone number and per IP address (`backend/services/rateLimit.js`). Counters live in the Firestore collection `rateLimits`, so every backend instance shares them. If the counter store fails, the request is refused with 503 instead of being allowed through.
- **Public auth errors.** Every failed sign-in or verification returns the same `invalid_credentials` (401). Unknown matchmakers and phone mismatches are not revealed, and `send-code` answers the same way for every number. Infrastructure failures return 503 `temporarily_unavailable`.
- **Voice verification.** The `send-voice-code` and `verify-voice-code` endpoints are removed (404).
- **Initial admin bootstrap.** `POST /auth/register-admin` is disabled (404) unless `ADMIN_BOOTSTRAP_TOKEN` is set. It also needs the header `X-Admin-Bootstrap-Token`, and it runs at most once, guarded by the Firestore document `systemLocks/initial-admin`. The unauthenticated `POST /api/users/register-user` is removed.
- **Image storage paths.** New uploads go to `profile-images/o/<opaque id>/…`. The opaque id is an HMAC of the account id with `IMAGE_PATH_SECRET` (it falls back to `JWT_SECRET`), so no phone number or name appears in a path. Uploads have no download token. Reads use signed URLs that last 15 minutes, and they are issued only on authorized profile responses. Uploads are limited to 60 per hour and 300 per day per account. Images removed from a profile, or left behind when a profile is deleted, are deleted from storage.
- **Push notifications.** Notification text has no candidate names, times or places. Device tokens carry an `installId`, and a token already registered to another account on another install is refused with 409 `device_token_in_use`. On sign-out the app unregisters the token. If that fails offline, the removal is kept in the secure store and retried at the next start. Tokens not seen for 30 days are skipped when sending.
- **Environment variables to set on QA and PROD.** `ADMIN_BOOTSTRAP_TOKEN` (only while bootstrapping an admin, then remove it), `IMAGE_PATH_SECRET` (set it separately from `JWT_SECRET` to keep the two apart). Render and Firebase were not changed by this work.
- **Migration.** Existing image URLs and their download tokens are handled by the separate plan in `docs/image-storage-migration.md`. That plan has not been run.
