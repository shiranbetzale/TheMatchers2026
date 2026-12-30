const {Buffer} = require('buffer');
const {createHttpError} = require('./validation');

function getTwilioVerifyConfig() {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const serviceSid = process.env.TWILIO_VERIFY_SERVICE_SID;

  if (!accountSid || !authToken || !serviceSid) {
    throw createHttpError('voice verification is not configured', 503);
  }

  return {accountSid, authToken, serviceSid};
}

async function requestTwilioVerify(path, params) {
  const {accountSid, authToken, serviceSid} = getTwilioVerifyConfig();
  const response = await fetch(
    `https://verify.twilio.com/v2/Services/${serviceSid}/${path}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(
          `${accountSid}:${authToken}`,
        ).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams(params),
    },
  );
  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    console.error('Twilio Verify request failed', {
      status: response.status,
      code: typeof result.code === 'number' ? result.code : undefined,
    });
    throw createHttpError('voice verification failed', 502);
  }

  return result;
}

module.exports = {
  getTwilioVerifyConfig,
  requestTwilioVerify,
};
