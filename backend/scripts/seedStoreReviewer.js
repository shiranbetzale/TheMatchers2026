const User = require('../models/User');
const {
  loadScriptEnvironment,
  connectVerifiedDatabase,
  runScriptCli,
} = require('./lib/scriptEnv');

const normalizePhone = value => String(value || '').replace(/\D/g, '');

// The well-known QA review password is only a default for QA. Production must
// set STORE_REVIEW_PASSWORD explicitly.
const QA_DEFAULT_PASSWORD = '123456';

function readReviewerInput(env, appEnv) {
  let password = env.STORE_REVIEW_PASSWORD;

  if (!password && appEnv === 'qa') {
    password = QA_DEFAULT_PASSWORD;
  }

  return {
    fullName: env.STORE_REVIEW_FULL_NAME || 'Store Review User',
    phone: normalizePhone(env.STORE_REVIEW_PHONE || '0500000099'),
    email: (env.STORE_REVIEW_EMAIL || 'store-review@thematchers.app').toLowerCase(),
    password,
    role: env.STORE_REVIEW_ROLE || 'admin',
  };
}

// Run through `npm run seed:reviewer:qa` or `npm run seed:reviewer:prod` only.
async function seedStoreReviewer({env = process.env, backendDir} = {}) {
  const appEnv = loadScriptEnvironment({env, backendDir});
  const reviewer = readReviewerInput(env, appEnv);

  if (!reviewer.fullName || !reviewer.phone || !reviewer.email || !reviewer.password) {
    throw new Error(
      'STORE_REVIEW_FULL_NAME, STORE_REVIEW_PHONE, STORE_REVIEW_EMAIL and STORE_REVIEW_PASSWORD are required',
    );
  }

  if (!['admin', 'matchmaker'].includes(reviewer.role)) {
    throw new Error('STORE_REVIEW_ROLE must be admin or matchmaker');
  }

  await connectVerifiedDatabase(appEnv);

  const user = await User.findOne({
    $or: [{phone: reviewer.phone}, {email: reviewer.email}],
  }).select('+passwordHash');

  const reviewUser =
    user ||
    new User({
      fullName: reviewer.fullName,
      phone: reviewer.phone,
      email: reviewer.email,
    });

  reviewUser.fullName = reviewer.fullName;
  reviewUser.phone = reviewer.phone;
  reviewUser.email = reviewer.email;
  reviewUser.role = reviewer.role;
  reviewUser.isActive = true;
  reviewUser.setPassword(reviewer.password);

  await reviewUser.save();

  console.log(`Store review user is ready in ${appEnv}: ${reviewer.phone}`);

  return {appEnv};
}

if (require.main === module) {
  runScriptCli(() => seedStoreReviewer(), 'Failed to seed store review user');
}

module.exports = {seedStoreReviewer, readReviewerInput, QA_DEFAULT_PASSWORD};
