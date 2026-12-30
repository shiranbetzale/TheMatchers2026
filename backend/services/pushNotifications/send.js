const admin = require('firebase-admin');
const {getFirebaseApp} = require('../../config/firebase');
const DeviceToken = require('../../models/DeviceToken');
const {getMatchmakerTokens} = require('./tokens');
const {scrubString} = require('../logRedaction');

async function sendPushNotification({title, body, data = {}, tokens}) {
  const app = getFirebaseApp();

  if (!app) {
    console.warn('Firebase push is not configured; notification skipped');
    return {successCount: 0, failureCount: 0};
  }

  const targetTokens = Array.from(
    new Set(
      (tokens || (await getMatchmakerTokens()))
        .map(token => String(token || '').trim())
        .filter(Boolean),
    ),
  );

  if (!targetTokens.length) {
    console.warn('Push notification skipped: no device tokens found', {
      type: data.type,
    });
    return {successCount: 0, failureCount: 0};
  }

  console.log('Sending push notification', {
    type: data.type,
    tokens: targetTokens.length,
    title,
  });

  // Data-only message (no top-level `notification` block) on purpose: when a
  // message carries both `notification` and `data`, iOS auto-displays the
  // system alert *and* the app's own onMessage handler displays a second,
  // notifee-rendered one, producing a duplicate banner. Sending data-only
  // and letting the client (foreground listener / background handler) build
  // and display a single notifee notification avoids that.
  const messaging = admin.messaging(app);
  const response = await messaging.sendEachForMulticast({
    tokens: targetTokens,
    android: {
      priority: 'high',
    },
    apns: {
      headers: {
        'apns-priority': '10',
      },
      payload: {
        aps: {
          'content-available': 1,
        },
      },
    },
    data: Object.fromEntries(
      Object.entries({...data, title, body}).map(([key, value]) => [
        key,
        String(value ?? ''),
      ]),
    ),
  });

  const invalidTokens = response.responses
    .map((result, index) => ({result, token: targetTokens[index]}))
    .filter(({result}) => {
      const code = result.error?.code;
      return (
        code === 'messaging/invalid-registration-token' ||
        code === 'messaging/registration-token-not-registered'
      );
    })
    .map(({token}) => token);

  if (invalidTokens.length) {
    await DeviceToken.deleteMany({token: {$in: invalidTokens}});
  }

  console.log('Push notification result', {
    type: data.type,
    successCount: response.successCount,
    failureCount: response.failureCount,
  });

  if (response.failureCount > 0) {
    console.warn(
      'Push notification failures',
      response.responses
        .map((result, index) => ({
          index,
          code: result.error?.code,
          message: scrubString(result.error?.message || ''),
        }))
        .filter(item => item.code || item.message),
    );
  }

  return response;
}

module.exports = {sendPushNotification};
