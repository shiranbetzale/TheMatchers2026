const User = require('../../models/User');

async function enrichProfilesWithMatcher(profiles) {
  const list = Array.isArray(profiles) ? profiles : [profiles];

  const matchmakerIds = Array.from(
    new Set(
      list
        .map(profile => String(profile?.assignedMatchmaker || '').trim())
        .filter(Boolean),
    ),
  );

  if (!matchmakerIds.length) {
    return list.map(profile => {
      const profileData =
        typeof profile.toJSON === 'function' ? profile.toJSON() : profile;

      return {
        ...profileData,
        images: Array.isArray(profileData.images) ? profileData.images : [],
      };
    });
  }

  const users = await User.find({});
  const usersById = new Map(users.map(user => [String(user.id), user]));

  return list.map(profile => {
    const profileData =
      typeof profile.toJSON === 'function' ? profile.toJSON() : profile;

    const assignedId = String(profileData.assignedMatchmaker || '');
    const matchmaker = usersById.get(assignedId);

    return {
      ...profileData,
      matcherName: profileData.matcherName || matchmaker?.fullName || '',
      matcherPhone: profileData.matcherPhone || matchmaker?.phone || '',
      matcherMail: profileData.matcherMail || matchmaker?.email || '',
      images: profileData.images,
    };
  });
}

module.exports = {enrichProfilesWithMatcher};
