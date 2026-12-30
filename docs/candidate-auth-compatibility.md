# Candidate authentication: changes and compatibility

Written for: engineers and release managers deciding how to ship the backend and app together.

## What changed

- `POST /auth/candidate/verify-code` is removed. It used to accept the matchmaker phone, or a store-review code, as the candidate's verification code. It now returns `404`.
- Client-side bypasses are removed: the E2E candidate and the store-review candidate. Candidate SMS always goes through Firebase phone auth. The backend accepts a candidate session only after `POST /auth/candidate/verify-firebase` confirms that the Firebase ID token's phone number matches the candidate phone.
- The app no longer offers voice verification. The backend routes `POST /auth/candidate/send-voice-code` and `POST /auth/candidate/verify-voice-code` still exist. They check codes through Twilio Verify and return `503` when Twilio is not configured.
- `POST /auth/candidate/send-code` is now only a precheck: it validates the active matchmaker and no longer echoes `phone` or `matchmakerPhone`.
- Authentication logs no longer contain phone numbers, codes or matchmaker details. They record only an event name and a reason.
- iOS: `FIREBASE_AUTH_URL_SCHEME` is added to the URL types in `Info.plist`. Firebase phone auth needs it to receive the reCAPTCHA callback. The values are derived from each configuration's `GOOGLE_APP_ID` in `GoogleService-Info.plist`:
  - QA: `app-1-233516654668-ios-65ac91d282ff881e8e14e9`
  - Production: `app-1-1008658155257-ios-04c12294077154805e8428`

## Compatibility with app versions already in use

| App build | Expected behaviour after this change |
| --- | --- |
| Candidate login, Firebase SMS succeeds | Works. It uses `verify-firebase`, which is unchanged. |
| Candidate login, Firebase SMS fails, fallback to `verify-code` | Fails. The endpoint returns `404`. |
| Store-review candidate login (`0500000099`) | Stops working until that number is registered as a Firebase test phone number in production. |
| E2E builds that use the former fixed test code | Fail. New E2E runs need `E2E_CANDIDATE_TEST_CODE`. |
| Voice verification in older builds | Keeps working while the Twilio environment variables are set. |
| Matchmaker login | Unchanged. |

Expected results above are from reading the code. They have not been verified on devices.

## Rollout notes

- Deploy the backend first. The removed endpoint is not reachable from the new app, and older builds fail only on the fallback path.
- Before submitting to App Store review, register the store-review candidate number as a Firebase test phone number in the production project (see `docs/store-readiness.md`).
- Run the E2E candidate flow against the QA Firebase project with a test number and `E2E_CANDIDATE_TEST_CODE` set (see `docs/e2e-testing.md`).
