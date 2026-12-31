# Release verification: Render, Firebase rules and legacy ownership

Written for: whoever releases `qa` to production.

None of these settings live in the repository. Check them in the consoles before the merge, and record the result on the pull request. Do not paste secret values anywhere.

## 1. Render

Do this for both services (`thematchers-backend` and `thematchers-backend-qa`).

| Where | What to check | Expected |
| --- | --- | --- |
| Events | Commit of the latest successful deploy | Production: record it before the release |
| Settings → Build & Deploy → Branch | Which branch deploys | `main` for production, `qa` for QA |
| Settings → Build & Deploy → Auto-Deploy | Whether a merge deploys by itself | If on, merging is deploying. Turn it off to separate the two |
| Settings → Build & Deploy → Build Command | Package manager | `pnpm install --frozen-lockfile`. With `npm`, the server resolves from `package-lock.json` instead |
| Environment | `APP_ENV` | `prod` on production, `qa` on QA. The server does not start without it |
| Environment | `FIREBASE_PROJECT_ID` | `thematchers-39ff5` (prod), `thematchers-qa` (QA) |
| Environment | `FIREBASE_STORAGE_BUCKET` | A bucket of the same project |
| Environment | `FIREBASE_SERVICE_ACCOUNT_JSON_BASE64` | Set, for the same project |
| Environment | `JWT_SECRET` | Random, at least 32 characters, different between QA and production. The server refuses to start otherwise |
| Environment | `IMAGE_PATH_SECRET` | Required. Random, at least 32 characters, different from `JWT_SECRET`. Set it before deploying this release. Saved profile photos do not depend on its value |
| Environment | `CANDIDATE_CONSENT_MODE` | `record` while older app versions are in use (see `candidate-account-rollout.md`) |
| Environment | `ADMIN_BOOTSTRAP_TOKEN` | Not set |
| Settings → Health Check Path | | `/health` |

After a deploy, from any machine:

```sh
curl -sD - -o /dev/null https://thematchers-backend.onrender.com/health
```

A current build answers `200` with an `x-request-id` header. The header shows that the request-context code is running. It does not identify the commit: use the Events page for that.

## 2. Firestore rules

The app never reads Firestore directly. It uses Firebase only for phone sign-in and push messages, and the server uses the Admin SDK, which rules do not restrict. So no client needs access.

Firebase console → project `thematchers-39ff5` → Firestore Database → Rules. Expected:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

Verify in **Rules Playground**: a `get` on `/profiles/test` and on `/users/test`, once unauthenticated and once authenticated, must all be denied. Repeat for `thematchers-qa`.

## 3. Storage rules

Firebase console → Storage → Rules. Expected:

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}
```

The server's signed links keep working with these rules. So do older Firebase download links that carry a token; those are handled by `image-storage-migration.md`.

If either rule set differs, publishing the version above changes production. Get approval first, and keep a copy of the previous rules.

## 4. Firebase Authentication

Authentication → Sign-in method: only **Phone** enabled. Settings → SMS region policy: only the regions you serve.

## 5. Legacy candidate ownership

The report only reads. It needs `backend/.env.prod` (not committed). The variable below is required by every script that targets production.

```sh
APP_ENV=prod CONFIRM_PROD_SEED=thematchers-39ff5 \
  node backend/scripts/legacyProfileOwnershipReport.js > ~/legacy-ownership.json
```

The output contains candidate names. Keep it outside the repository and delete it after use.

Read `unownedCount`. Profiles that matchmakers created are unowned by design. Only those that a candidate entered need a decision.

Limit: `PUT /api/profiles/:id/owner` accepts only database accounts with role `user`. It cannot assign a profile to a phone-verified candidate (`candidate-<phone>`). Those candidates will not see cards entered before this release; their matchmaker still manages them.
