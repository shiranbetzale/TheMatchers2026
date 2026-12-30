const Profile = require('../models/Profile');
const {getStorageBucket} = require('../config/firebase');

const PROFILE_IMAGE_FOLDER = 'profile-images';

// Firebase Storage download URLs look like
// https://firebasestorage.googleapis.com/v0/b/<bucket>/o/<encoded path>?alt=media&token=...
function storagePathFromUrl(url) {
  const match = /\/v0\/b\/[^/]+\/o\/([^?]+)/.exec(String(url || ''));

  if (!match) {
    return '';
  }

  try {
    return decodeURIComponent(match[1]);
  } catch (error) {
    return '';
  }
}

// Deletes images uploaded by `ownerId` for a profile whose creation failed.
// Only files in that owner's folder are considered, and any file still
// referenced by an existing profile is kept.
async function deleteOrphanedProfileImages(urls, ownerId) {
  const ownFolder = `${PROFILE_IMAGE_FOLDER}/${String(ownerId)}/`;
  const candidatePaths = (Array.isArray(urls) ? urls : [])
    .map(storagePathFromUrl)
    .filter(path => path.startsWith(ownFolder));

  if (!candidatePaths.length) {
    return {deleted: 0, kept: 0};
  }

  const profiles = await Profile.find({});
  const referencedPaths = new Set(
    profiles.flatMap(profile =>
      (Array.isArray(profile.images) ? profile.images : []).map(
        storagePathFromUrl,
      ),
    ),
  );
  const bucket = getStorageBucket();
  let deleted = 0;
  let kept = 0;

  for (const path of new Set(candidatePaths)) {
    if (referencedPaths.has(path)) {
      kept += 1;
      continue;
    }

    await bucket.file(path).delete({ignoreNotFound: true});
    deleted += 1;
  }

  return {deleted, kept};
}

module.exports = {
  PROFILE_IMAGE_FOLDER,
  storagePathFromUrl,
  deleteOrphanedProfileImages,
};
