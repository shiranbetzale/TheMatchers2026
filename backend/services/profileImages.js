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

// An account holder may reference only photos stored in its own folder, or photos
// already attached to the profile being edited. Anything else (another
// account's folder, an external URL, or a malformed value) is rejected before
// the profile is saved. Staff roles are not checked here.
function assertOwnedImageReferences({urls, ownerId, allowedUrls = []}) {
  if (urls === undefined || urls === null) {
    return [];
  }

  if (!Array.isArray(urls)) {
    throw imageOwnershipError();
  }

  const list = urls;
  const allowed = new Set(
    (Array.isArray(allowedUrls) ? allowedUrls : []).map(String),
  );
  const ownFolder = `${PROFILE_IMAGE_FOLDER}/${String(ownerId)}/`;

  for (const url of list) {
    if (typeof url !== 'string') {
      throw imageOwnershipError();
    }

    if (allowed.has(url)) {
      continue;
    }

    const path = storagePathFromUrl(url);

    if (!path || !path.startsWith(ownFolder) || path.includes('..')) {
      throw imageOwnershipError();
    }
  }

  return list;
}

function imageOwnershipError() {
  const error = new Error('An image does not belong to this account');
  error.status = 403;
  error.code = 'image_not_owned';
  return error;
}

module.exports = {
  PROFILE_IMAGE_FOLDER,
  storagePathFromUrl,
  deleteOrphanedProfileImages,
  assertOwnedImageReferences,
};
