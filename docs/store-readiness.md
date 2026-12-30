# Store readiness checklist

This document tracks the remaining work before submitting TheMatchers to Google Play and the Apple App Store.

## Build readiness

- [x] Android debug build passes locally.
- [x] Android New Architecture is disabled for stable native builds.
- [x] iOS New Architecture flag is aligned with Android.
- [ ] Android release bundle builds successfully with a real upload keystore.
- [ ] iOS archive builds successfully with App Store distribution signing.
- [ ] TestFlight build is installed and smoke-tested on a real iPhone.
- [ ] Google Play internal testing build is installed and smoke-tested on a real Android device.

## Android release signing

Do not use the debug keystore for Google Play release builds.

Required local or CI properties:

```properties
THEMATCHERS_UPLOAD_STORE_FILE=/absolute/path/to/upload-keystore.jks
THEMATCHERS_UPLOAD_STORE_PASSWORD=...
THEMATCHERS_UPLOAD_KEY_ALIAS=...
THEMATCHERS_UPLOAD_KEY_PASSWORD=...
```

Build command:

```bash
cd android
./gradlew bundleRelease
```

## iOS/App Store privacy

- [ ] App Store Connect privacy answers match the real data collected by the app and Firebase SDKs.
- [ ] Public Privacy Policy URL is available.
- [ ] Account deletion/support flow is documented and reachable.
- [ ] Push notification usage is explained in review notes.
- [ ] Camera and photo library usage strings are clear and accurate.
- [ ] Location permission is not declared unless the app really requests device location.

Expected data disclosures based on current implementation:

- Contact info: name, phone number, email address.
- User content: profile details, preferences, uploaded photos/images.
- Identifiers: internal user/profile IDs, Firebase installation/device identifiers.
- Usage data: screen views and app events through Firebase Analytics.
- Diagnostics: crash logs and diagnostics through Firebase Crashlytics.
- Notifications: FCM/APNs token for push notifications.

## Google Play Data safety

- [ ] Data Safety form matches the app and Firebase SDK behavior.
- [ ] Privacy Policy URL is entered in Play Console.
- [ ] App access instructions include admin/matchmaker test credentials for review.
- [ ] Closed/internal testing completed before production rollout.

Expected Play Data Safety categories:

- Personal info: name, email, phone number.
- Photos and videos: user profile images.
- App activity: app interactions and screen analytics.
- App info and performance: crash logs and diagnostics.
- Device or other IDs: Firebase/device identifiers used for notifications, analytics, and diagnostics.

## Reviewer notes

Provide reviewer credentials and explain the roles:

- Store review matchmaker/admin: phone `0500000099`, password from the secure store (`STORE_REVIEW_PASSWORD`). Enter the password in the App Store Connect review notes at submission time; do not write it in this repository.
- Store review candidate: phone `0500000099`, matchmaker phone `0500000099`. The candidate signs in through Firebase phone auth, so the number must be registered as a Firebase test phone number in the production project (Authentication > Sign-in method > Phone > phone numbers for testing) with a fixed code. Enter that code in the App Store Connect review notes. Without this registration, reviewers cannot complete the candidate login.
- Admin: can manage users, cards, logs, statistics, contact requests.
- Matchmaker: can manage assigned cards and matches.
- Candidate/user: can complete a profile flow after phone verification.

Create or refresh the store review account with:

```bash
npm run seed:reviewer:qa
```

Review accounts are created only in QA. Every environment requires `STORE_REVIEW_PASSWORD` set explicitly, and production also requires the `CONFIRM_PROD_SEED` authorization (see backend/README.md).

Include backend/API status notes and clarify that the app is a private matchmaking management platform.

## Final smoke test before submission

- [ ] Fresh install.
- [ ] Login as admin.
- [ ] Login as matchmaker.
- [ ] Candidate phone flow.
- [ ] Create card.
- [ ] Edit card.
- [ ] Upload/select image.
- [ ] View all cards.
- [ ] View my cards.
- [ ] Create/inspect matches.
- [ ] Set meeting.
- [ ] Archive as engaged/married.
- [ ] Restore from archive.
- [ ] Contact request.
- [ ] Logs screen.
- [ ] Statistics screen.
- [ ] Push notification flow.
- [ ] App restart/session restore.
- [ ] Offline/backend error handling.
