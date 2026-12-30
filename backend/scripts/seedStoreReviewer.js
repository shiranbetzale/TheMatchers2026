const User = require('../models/User');
const {
  loadScriptEnvironment,
  connectVerifiedDatabase,
  runScriptCli,
} = require('./lib/scriptEnv');

const normalizePhone = value => String(value || '').replace(/\D/g, '');

// The reviewer password is never stored in the repository. Every environment
// must provide STORE_REVIEW_PASSWORD (for example from a secure secret store).
function readReviewerInput(env) {
  const password = env.STORE_REVIEW_PASSWORD;

  return {
    fullName: env.STORE_REVIEW_FULL_NAME || 'Store Review User',
    phone: normalizePhone(env.STORE_REVIEW_PHONE || '0500000099'),
    email: (
      env.STORE_REVIEW_EMAIL || 'store-review@thematchers.app'
    ).toLowerCase(),
    password,
    // No default. The role is read as given and checked below.
    role: String(env.STORE_REVIEW_ROLE || '').trim(),
  };
}

// A matchmaker can see the entire QA dataset. Require an explicit assertion
// that it contains synthetic review data only. Never grant admin rights.
const REVIEWER_ROLE = 'user';

async function seedStoreReviewer({env = process.env, backendDir} = {}) {
  const appEnv = loadScriptEnvironment({env, backendDir});
  const reviewer = readReviewerInput(env);

  if (
    !reviewer.fullName ||
    !reviewer.phone ||
    !reviewer.email ||
    !reviewer.password
  ) {
    throw new Error(
      'STORE_REVIEW_FULL_NAME, STORE_REVIEW_PHONE, STORE_REVIEW_EMAIL and STORE_REVIEW_PASSWORD are required',
    );
  }

  if (appEnv !== 'qa') {
    throw new Error('Store review is QA only');
  }

  const isolatedStaff =
    reviewer.role === 'matchmaker' && env.STORE_REVIEW_ISOLATED_QA === 'true';
  if (reviewer.role !== REVIEWER_ROLE && !isolatedStaff) {
    throw new Error(
      `STORE_REVIEW_ROLE must be "${REVIEWER_ROLE}" or an isolated QA matchmaker. Staff roles can read real candidate data.`,
    );
  }

  await connectVerifiedDatabase(appEnv);

  const user = await User.findOne({
    $or: [{phone: reviewer.phone}, {email: reviewer.email}],
  }).select('+passwordHash');

  // Never turn a real account (including a former staff account) into a reviewer.
  if (
    user &&
    (user.storeReviewer !== true ||
      user.role !== reviewer.role ||
      user.phone !== reviewer.phone ||
      user.email !== reviewer.email)
  ) {
    throw new Error(
      'Store reviewer account collision. Use a dedicated phone and email.',
    );
  }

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
  reviewUser.storeReviewer = true;
  reviewUser.role = reviewer.role;
  reviewUser.isActive = true;
  await reviewUser.setPassword(reviewer.password);

  await reviewUser.save();

  console.log(`Store review user is ready in ${appEnv}`);

  return {appEnv};
}

if (require.main === module) {
  runScriptCli(() => seedStoreReviewer(), 'Failed to seed store review user');
}

module.exports = {seedStoreReviewer, readReviewerInput, REVIEWER_ROLE};
