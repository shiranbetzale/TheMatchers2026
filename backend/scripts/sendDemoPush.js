const DeviceToken = require('../models/DeviceToken');
const {sendPushNotification} = require('../services/pushNotifications');
const {
  loadScriptEnvironment,
  connectVerifiedDatabase,
  runScriptCli,
} = require('./lib/scriptEnv');

const allowedPlatforms = ['all', 'android', 'ios'];

// Run through `npm run push:demo:qa` or `npm run push:demo:prod` only.
async function sendDemoPush({
  platform = 'all',
  env = process.env,
  backendDir,
} = {}) {
  const appEnv = loadScriptEnvironment({env, backendDir});

  if (!allowedPlatforms.includes(platform)) {
    throw new Error('Platform must be one of: all, android, ios');
  }

  await connectVerifiedDatabase(appEnv);

  const query = platform === 'all' ? {} : {platform};
  const devices = await DeviceToken.find(query);

  const tokens = devices.map(device => device.token).filter(Boolean);

  if (!tokens.length) {
    console.log(`No ${platform} device tokens found in ${appEnv}`);
    return {appEnv, successCount: 0, failureCount: 0};
  }

  const response = await sendPushNotification({
    tokens,
    title: 'התראת בדיקה',
    body:
      platform === 'all'
        ? 'זוהי התראת demo לכל המכשירים'
        : `זוהי התראת demo ל-${platform}`,
    data: {
      type: 'demo',
      platform,
      sentAt: new Date().toISOString(),
    },
  });

  console.log(
    `Demo push sent in ${appEnv} to ${tokens.length} ${platform} token(s). success=${response.successCount}, failure=${response.failureCount}`,
  );

  if (response.failureCount > 0 && response.responses) {
    response.responses.forEach((result, index) => {
      if (!result.success) {
        // Token values are not logged, only the platform and the error.
        console.log('Push failure detail', {
          platform: devices[index]?.platform,
          code: result.error?.code,
          message: result.error?.message,
        });
      }
    });
  }

  return {
    appEnv,
    successCount: response.successCount,
    failureCount: response.failureCount,
  };
}

if (require.main === module) {
  runScriptCli(
    () => sendDemoPush({platform: process.argv[2] || 'all'}),
    'Failed to send demo push',
  );
}

module.exports = {sendDemoPush, allowedPlatforms};
