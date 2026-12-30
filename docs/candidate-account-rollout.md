# Candidate account rollout

This change makes the matchmaker the only source of truth for who a candidate account belongs to. Candidate sessions are resolved on the server from the verified token, and every profile write derives its matchmaker fields from that session.

## What changes for the server

- `backend/middleware/candidatePrincipal.js` resolves a candidate token (`role: 'user'` with `matchmakerPhone`) to a principal. The matchmaker is re-verified on every request: it must exist, be active, and match the token phone. A failed check returns 401.
- `POST /api/profiles` for a candidate principal sets `assignedMatchmaker`, `matcherName`, `matcherPhone`, `matcherMail` and `ownerUserId` from the session. Client values for these fields are ignored.
- A user without a matchmaker link (a DB user account with no `matchmakerId`) gets 403 `matchmaker_link_required` on create.
- Profile updates use an allowlist (`backend/routes/profiles/fields.js`). Protected fields (ownership, matcher fields, timestamps, consent, meeting reminder state, password hash) cannot be written through the body.
- All profile writes go through `ProfileWriteSet` and commit in one Firestore batch. Saves use `batch.update`, so a missing document fails the whole batch. Nothing is created silently.
- Partner synchronization (`partnerSync.js`) only changes the partner when both profiles are manageable by the caller. If the partner cannot be resolved, the write returns 409 `partner_sync_required` and nothing is saved.

## Consent mode: `CANDIDATE_CONSENT_MODE`

Profile create requires `candidatePermissionConfirmed` in enforce mode. Old app versions do not send it.

| Value | Behavior | Use |
| --- | --- | --- |
| `record` | Missing consent is accepted. The profile stores `candidatePermissionConfirmedAt: null`. | During rollout, while old app versions are still in use. |
| `enforce` (default) | Missing consent returns 400 `candidate_permission_required`. | After the new app version is installed by most users. |

## Compatibility table

| Client | Create profile | Update profile | Candidate login |
| --- | --- | --- | --- |
| New app (sends consent, no matcher fields) | Works | Works | Works |
| Old app sending consent-free body | Works in `record`, 400 in `enforce` | Works (matcher fields ignored) | Works |
| Old app sending matcher fields | Matcher fields ignored, derived from session | Works | Works |
| Old session token without `matchmakerPhone` claim | 403 `matchmaker_link_required` or 401 | 401 or 403 | Must log in again |
| DB user account without matchmaker link | 403 `matchmaker_link_required` | Only own profiles, no matcher fields | Password login |

Old app versions that receive 401 or `matchmaker_link_required` should clear the session and show Login. The new app does this already (`useWizardSubmit.ts`).

## Rollout phases

1. **Backfill and report.** Run `backend/scripts/legacyProfileOwnershipReport.js` (read-only) to list profiles without an owner. Decide the owner for each legacy profile before the switch. See "Legacy profiles" below.
2. **Deploy backend with `CANDIDATE_CONSENT_MODE=record`.** Old app versions keep working. New app versions can send consent.
3. **Ship the app update** through the stores. Wait until adoption is high enough.
4. **Switch to `CANDIDATE_CONSENT_MODE=enforce`** (or unset the variable). Old app versions that do not send consent now get 400 on create. Tell support before this step.

## Legacy profiles

Profiles created by a candidate before this change were saved with the matchmaker's identity and `ownerUserId: ''`. Candidate principals only list profiles where `ownerUserId` equals `candidate-<digits>`, so these profiles are not visible to candidate sessions until they are backfilled.

A phone match is not enough to assign ownership, because one phone can hold several candidates. Backfill needs a human decision or an explicit mapping per profile. Do not run an automatic backfill.

## Open decision: DB account holders without a matchmaker link

Admin-created `role: user` accounts that log in with a password have no matchmaker link. They can no longer create candidate profiles. Owner assignment (`PUT /:id/owner`) still uses DB user ids, not candidate ids. Product needs to decide whether these accounts get a matchmaker link or are retired.

## Rollback

- Backend: redeploy the previous backend build. Profiles written with the new ownership fields stay valid, because the old code reads the same fields.
- Consent: set `CANDIDATE_CONSENT_MODE=record` to accept old clients again without a code change.
- Sessions: tokens are not changed by this rollout. Rolling back does not require users to log in again.
- Data: no migration runs automatically. Any backfill must be recorded so it can be reversed by restoring `ownerUserId` to `''` for the affected profile ids.

## Verification

- `npx jest backend`: 28 suites, 297 tests.
- Regression coverage: `profiles.integrity.test.js` (atomic batch, partner refusals, consent modes, session checks), `profiles.accountOwnership.test.js`, `profiles.ownership.test.js`, `profiles.sharedPhone.test.js`, `profiles.test.js`.
