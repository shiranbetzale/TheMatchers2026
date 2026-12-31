const User = require('../../models/User');
const {signProfileImages} = require('../../services/profileImages');

// Builds the response shape for profiles. Callers must have checked that the
// requester may see these profiles. Only then are read links for their photos
// created: the links are short-lived and are never stored.
async function enrichProfilesWithMatcher(profiles, viewerRole) {
  const list = Array.isArray(profiles) ? profiles : [profiles];

  const matchmakerIds = Array.from(
    new Set(
      list
        .map(profile => String(profile?.assignedMatchmaker || '').trim())
        .filter(Boolean),
    ),
  );

  // Only the matchmakers these profiles name are read, one document each.
  // Reading the whole users collection on every profile request was costly.
  const usersById = new Map();

  if (matchmakerIds.length) {
    const users = await Promise.all(matchmakerIds.map(id => User.findById(id)));
    users.forEach(user => {
      if (user) {
        usersById.set(String(user.id), user);
      }
    });
  }

  return Promise.all(
    list.map(async profile => {
      const profileData =
        typeof profile.toJSON === 'function' ? profile.toJSON() : profile;
      const images = await signProfileImages(profileData.images);

      const result = {...profileData, images};
      const staff = viewerRole === 'admin' || viewerRole === 'matchmaker';
      if (!staff) {
        delete result.matcherPhone;
        delete result.matchmakerPhone;
      }

      if (!matchmakerIds.length) {
        return result;
      }

      const matchmaker = usersById.get(String(profileData.assignedMatchmaker || ''));

      return {
        ...result,
        matcherName: profileData.matcherName || matchmaker?.fullName || '',
        // The number is read from the assigned matchmaker's account, so a
        // changed number or assignment shows at once. The stored copy is used
        // only when that account has none.
        ...(staff ? {matcherPhone: matchmaker?.phone || profileData.matcherPhone || ''} : {}),
        matcherMail: profileData.matcherMail || matchmaker?.email || '',
      };
    }),
  );
}

module.exports = {enrichProfilesWithMatcher};
