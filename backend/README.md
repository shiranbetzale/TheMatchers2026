Minimal Node backend for TheMatchers project.

Endpoints:
- GET /health -> returns JSON { status: 'ok', timestamp }
- POST /api/notifications/device-token -> stores the current user's FCM token

Environments:
- The server requires `APP_ENV=qa` or `APP_ENV=prod`. Any other value, including `local` or unset, refuses to start, so local runs never reach production.
- Settings load from `backend/.env.qa` or `backend/.env.prod` (gitignored). Variables already set in the process environment (e.g. on Render) take precedence.
- Startup validates the Firebase config before accepting requests: `FIREBASE_PROJECT_ID` must match `APP_ENV`, `FIREBASE_STORAGE_BUCKET` must belong to that project, and the service account must belong to it too. Any mismatch or missing value exits with an error.

Run locally (from the repo root):

```bash
npm run server:qa     # APP_ENV=qa, reads backend/.env.qa
npm run server:prod   # APP_ENV=prod, reads backend/.env.prod
```

Seed and maintenance scripts:
- Every script requires `APP_ENV=qa` or `APP_ENV=prod` and loads only `backend/.env.<APP_ENV>`. The shared `backend/.env` is never read.
- Each script validates the Firebase project, bucket and service account (same rules as the server) before any database access.
- Scripts: `seed:admin:<env>`, `seed:reviewer:qa`, `push:demo:<env>`. Example: `npm run seed:admin:qa`.
- Production runs (`APP_ENV=prod`) are blocked unless the command also sets `CONFIRM_PROD_SEED=thematchers-39ff5`, for example `CONFIRM_PROD_SEED=thematchers-39ff5 npm run seed:admin:prod`. The variable must come from the command line, not from a file.
- Store review seeding is restricted to QA. Follow the [isolated review setup](../docs/store-readiness.md#reviewer-notes) for staff credentials and candidate verification.
- Scripts print messages and results only. They never print passwords, service account values or device tokens.

Push notifications:
- Add Firebase service account credentials through `FIREBASE_SERVICE_ACCOUNT_JSON` or `GOOGLE_APPLICATION_CREDENTIALS`.
- Image uploads use the same Firebase service account credentials and `FIREBASE_STORAGE_BUCKET`.
- On Render, prefer `FIREBASE_SERVICE_ACCOUNT_JSON_BASE64` because raw JSON environment values are easy to break with quoting/newlines.
- Add the app Firebase config files locally:
  - Android: `android/app/src/<flavor>/google-services.json` (`qa` or `prod`)
  - iOS: `ios/GoogleService-Info.plist`, then run `pod install` in `ios/`
- The server sends pushes when a profile is created and when a match status changes to `engaged` or `married`.

Voice verification for kosher phones:
- Create a Twilio Verify Service with Voice enabled.
- Configure `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_VERIFY_SERVICE_SID` on the backend.
- Keep these values on the server only. The app calls the backend to start and verify the call.
