# Profile image storage migration (plan only)

Status: **planned, not executed.** The new upload path is live in code. Existing
objects and their URLs are unchanged until the steps below are run in order, and
each step needs its own approval. Written for: the engineer who will run the
migration, and whoever approves it.

## What changed in the code

- New uploads are stored under `profile-images/o/<opaque id>/<timestamp>-<uuid>.<ext>`.
  The opaque id is an HMAC of the account id (`IMAGE_PATH_SECRET`, falling back to `JWT_SECRET`).
- New uploads get no Firebase download token.
- Profile responses return short-lived signed read URLs (15 minutes), built from
  canonical references of the form `profile-image:<path>`.
- Legacy URLs (Firebase download URLs with `alt=media&token=...` and
  `storage.googleapis.com` links) are still accepted on input and converted to
  references on save, so existing profiles keep working.

## Legacy objects

Old objects sit under `profile-images/<account id>/` and were uploaded with a
download token. They are still readable through the signed-URL path for their
owner, because `legacyFolder(ownerId)` remains a valid owner folder.

Problems this leaves:

1. The path contains the account id, which is the candidate's phone number.
2. A download token is a bearer secret. Anyone with the URL can read the image
   until the token is revoked.

## Steps (each needs approval; none is executed by this change)

1. **Inventory (read-only).** List every profile whose `images` contain a legacy
   URL, and every object under `profile-images/` that no profile references.
   Record counts only. Do not copy phone numbers into the report.
2. **Copy to opaque paths.** For each referenced legacy object, copy it to
   `uploadFolder(ownerId)`, verify the byte size and content type, and keep the
   source in place.
3. **Rewrite references.** Update each profile's `images` to the canonical
   `profile-image:` reference for the copied object. Use the `updatedAt`
   check (`_writeVersionedDocuments`), so a concurrent edit makes the rewrite
   stop and retry rather than overwrite it.
4. **Verify.** Load each migrated profile through the API and check that signed
   URLs return the image bytes.
5. **Delete unreferenced objects.** Delete legacy objects that no profile
   references any more, after the grace period agreed for rollback.
6. **Revoke legacy download tokens** only after step 4 passes for every profile
   and the rollback window has closed. Revoking means removing the token
   metadata from each legacy object (or deleting the object once copied). Do
   not revoke tokens before this point: that would break images that are still
   shown through old URLs in the app's cache.

## Rollback

- Until step 5, the legacy objects are still in place and the old references can
  be restored from the profile's previous `images` value.
- After step 5, restore from the copies made in step 2 only.

## Guardrails

- Run against QA first, then PROD, with the same script (one codebase).
- No phone numbers or names in logs or reports; use ids and counts.
- Do not change Firebase or Render configuration as part of the migration.
