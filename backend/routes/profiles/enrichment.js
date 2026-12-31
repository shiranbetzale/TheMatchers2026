const User = require('../../models/User');
const {signProfileImages} = require('../../services/profileImages');

// Builds the response shape for profiles. Callers must have checked that the
// requester may see these profiles. Only then are read links for their photos
// created: the links are short-lived and are never stored.
async function enrichProfilesWithMatcher(profiles) {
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

      if (!matchmakerIds.length) {
        return {...profileData, images};
      }

      const matchmaker = usersById.get(String(profileData.assignedMatchmaker || ''));

      return {
        ...profileData,
        matcherName: profileData.matcherName || matchmaker?.fullName || '',
        matcherPhone: profileData.matcherPhone || matchmaker?.phone || '',
        matcherMail: profileData.matcherMail || matchmaker?.email || '',
        images,
      };
    }),
  );
}

module.exports = {enrichProfilesWithMatcher};
