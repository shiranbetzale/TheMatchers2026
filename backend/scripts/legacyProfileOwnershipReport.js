const User = require('../models/User');
const Profile = require('../models/Profile');
const {
  loadScriptEnvironment,
  connectVerifiedDatabase,
  runScriptCli,
} = require('./lib/scriptEnv');

const normalizePhone = value => String(value || '').replace(/\D/g, '');

// Lists profiles that have no ownerUserId (created before parent ownership
// existed). This report only reads data. It never assigns an owner: a phone
// match is shown as a hint for a person to check, not as proof of ownership.
// Assign ownership with PUT /api/profiles/:id/owner, as an admin, after review.
function buildLegacyOwnershipReport({profiles = [], parents = []}) {
  const parentsByPhone = new Map();

  parents
    .filter(parent => parent.role === 'user' && parent.isActive !== false)
    .forEach(parent => {
      const phone = normalizePhone(parent.phone);

      if (!phone) {
        return;
      }

      parentsByPhone.set(phone, [
        ...(parentsByPhone.get(phone) || []),
        String(parent.id),
      ]);
    });

  const unowned = profiles
    .filter(profile => !profile.ownerUserId)
    .map(profile => ({
      profileId: String(profile.id),
      fullName: profile.fullName || profile.name || '',
      status: profile.status || '',
      phoneMatchesParentAccounts:
        parentsByPhone.get(normalizePhone(profile.phone)) || [],
    }));

  return {
    unownedCount: unowned.length,
    unowned,
  };
}

async function legacyProfileOwnershipReport({env = process.env, backendDir} = {}) {
  const appEnv = loadScriptEnvironment({env, backendDir});

  await connectVerifiedDatabase(appEnv);

  const [profiles, parents] = await Promise.all([
    Profile.find({}),
    User.find({role: 'user'}),
  ]);
  const report = buildLegacyOwnershipReport({profiles, parents});

  console.log(JSON.stringify({appEnv, ...report}, null, 2));

  return {appEnv, ...report};
}

if (require.main === module) {
  runScriptCli(
    () => legacyProfileOwnershipReport(),
    'Failed to build the legacy ownership report',
  );
}

module.exports = {buildLegacyOwnershipReport, legacyProfileOwnershipReport};
