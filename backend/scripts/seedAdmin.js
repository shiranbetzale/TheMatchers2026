const User = require('../models/User');
const {
  loadScriptEnvironment,
  connectVerifiedDatabase,
  runScriptCli,
} = require('./lib/scriptEnv');

const normalizePhone = value => String(value || '').replace(/\D/g, '');

function readAdminInput(env) {
  return {
    fullName: env.ADMIN_FULL_NAME,
    phone: normalizePhone(env.ADMIN_PHONE),
    email: env.ADMIN_EMAIL,
    password: env.ADMIN_PASSWORD,
  };
}

// Run through `npm run seed:admin:qa` or `npm run seed:admin:prod` only.
async function seedAdmin({env = process.env, backendDir} = {}) {
  const appEnv = loadScriptEnvironment({env, backendDir});
  const admin = readAdminInput(env);

  if (!admin.fullName || !admin.phone || !admin.email || !admin.password) {
    throw new Error(
      'ADMIN_FULL_NAME, ADMIN_PHONE, ADMIN_EMAIL and ADMIN_PASSWORD are required',
    );
  }

  await connectVerifiedDatabase(appEnv);

  const user = await User.findOne({
    $or: [{phone: admin.phone}, {email: admin.email.toLowerCase()}],
  }).select('+passwordHash');

  const adminUser =
    user ||
    new User({
      fullName: admin.fullName,
      phone: admin.phone,
      email: admin.email,
    });

  adminUser.fullName = admin.fullName;
  adminUser.phone = admin.phone;
  adminUser.email = admin.email;
  adminUser.role = 'admin';
  adminUser.isActive = true;
  await adminUser.setPassword(admin.password);

  await adminUser.save();

  console.log(`Admin user is ready in ${appEnv}: ${admin.phone}`);

  return {appEnv};
}

if (require.main === module) {
  runScriptCli(() => seedAdmin(), 'Failed to seed admin user');
}

module.exports = {seedAdmin, readAdminInput, normalizePhone};
