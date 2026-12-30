const crypto = require('crypto');

const Profile = require('../models/Profile');
const {getStorageBucket} = require('../config/firebase');
const {temporaryUnavailable, publicHttpError} = require('../middleware/errorHandler');

const PROFILE_IMAGE_FOLDER = 'profile-images';
// Profile.images stores references of this form. A reference names the object
// in private storage; it is not a URL and never grants access by itself.
const REF_PREFIX = 'profile-image:';
// Read links are short-lived. A response that shows photos signs them again.
const SIGNED_URL_TTL_MS = 15 * 60 * 1000;
const MAX_IMAGES_PER_PROFILE = 10;

// Storage paths contain an opaque owner folder, never a phone number or the
// account id. The folder is a keyed HMAC, so it cannot be recomputed without
// the server secret.
const IMAGE_SECRET_ENV = 'IMAGE_PATH_SECRET';

const imageSecret = () => process.env[IMAGE_SECRET_ENV] || process.env.JWT_SECRET || '';

function opaqueOwnerFolder(ownerId) {
  const digest = crypto
    .createHmac('sha256', imageSecret())
    .update(`image-owner|${String(ownerId)}`)
    .digest('hex')
    .slice(0, 32);

  return `${PROFILE_IMAGE_FOLDER}/o/${digest}/`;
}

// The folder an upload by this account is written to.
const uploadFolder = ownerId => opaqueOwnerFolder(ownerId);

// Folder used before this change. It contains the account id, which is a phone
// number for candidate accounts. Existing objects there are kept as they are
// until the migration in docs/image-storage-migration.md is run.
const legacyFolder = ownerId => `${PROFILE_IMAGE_FOLDER}/${String(ownerId)}/`;

const isSafePath = path =>
  typeof path === 'string' &&
  path.startsWith(`${PROFILE_IMAGE_FOLDER}/`) &&
  !path.includes('..') &&
  !path.includes('\\') &&
  path.length < 512;

// Accepts a reference, a Firebase download URL (legacy), or a signed Google
// Storage URL, and returns the object path. Returns '' for anything else.
function storagePathFromUrl(value) {
  const text = String(value || '');

  if (text.startsWith(REF_PREFIX)) {
    const path = text.slice(REF_PREFIX.length);
    return isSafePath(path) ? path : '';
  }

  const firebase = /\/v0\/b\/[^/]+\/o\/([^?]+)/.exec(text);
  const signed = /^https:\/\/storage\.googleapis\.com\/[^/]+\/([^?]+)/.exec(text);
  const match = firebase || signed;

  if (!match) {
    return '';
  }

  try {
    const path = decodeURIComponent(match[1]);
    return isSafePath(path) ? path : '';
  } catch (error) {
    return '';
  }
}

// Canonical stored form of a value sent by a client, or '' when it is not a
// storage object of this app.
const toImageRef = value => {
  const path = storagePathFromUrl(value);
  return path ? `${REF_PREFIX}${path}` : '';
};

const refsOf = profile => {
  const images = Array.isArray(profile?.images) ? profile.images : [];
  return images.map(toImageRef).filter(Boolean);
};

function imageOwnershipError() {
  return publicHttpError(403, 'image_not_owned', 'An image does not belong to this account');
}

// Checks the images a request attaches to a profile, and returns their
// canonical references. An image is accepted when it is already on the profile
// being saved, or when it was uploaded by the same account. Anything else
// (another account's upload, an external URL, a malformed value) is refused.
function assertOwnedImageReferences({urls, ownerId, allowedUrls = []}) {
  if (urls === undefined || urls === null) {
    return [];
  }

  if (!Array.isArray(urls)) {
    throw imageOwnershipError();
  }

  if (urls.length > MAX_IMAGES_PER_PROFILE) {
    throw publicHttpError(400, 'too_many_images', `A profile can have up to ${MAX_IMAGES_PER_PROFILE} images`);
  }

  const allowed = new Set(
    (Array.isArray(allowedUrls) ? allowedUrls : []).map(toImageRef).filter(Boolean),
  );
  const ownFolders = [uploadFolder(ownerId), legacyFolder(ownerId)];

  return urls.map(url => {
    const ref = toImageRef(url);

    if (!ref) {
      throw imageOwnershipError();
    }

    const path = ref.slice(REF_PREFIX.length);

    if (!allowed.has(ref) && !ownFolders.some(folder => path.startsWith(folder))) {
      throw imageOwnershipError();
    }

    return ref;
  });
}

// Read links for the photos of profiles the caller is allowed to see. Call
// this only on responses built after the access check.
async function signImageRefs(refs) {
  const bucket = getStorageBucket();
  const expires = Date.now() + SIGNED_URL_TTL_MS;

  try {
    return await Promise.all(
      refs.map(async ref => {
        const [url] = await bucket
          .file(ref.slice(REF_PREFIX.length))
          .getSignedUrl({version: 'v4', action: 'read', expires});
        return url;
      }),
    );
  } catch (error) {
    throw temporaryUnavailable(error);
  }
}

async function signProfileImages(images) {
  const refs = (Array.isArray(images) ? images : []).map(toImageRef).filter(Boolean);
  return signImageRefs(refs);
}

// Deletes the objects among `refs` that no stored profile references any more.
// Run after the profile change that dropped them has been committed.
async function deleteUnreferencedImages(refs, {exceptProfileId = null} = {}) {
  const candidates = [...new Set((refs || []).map(toImageRef).filter(Boolean))];

  if (!candidates.length) {
    return {deleted: 0, kept: 0};
  }

  const profiles = await Profile.find({});
  const referenced = new Set();

  profiles.forEach(profile => {
    if (exceptProfileId && String(profile.id) === String(exceptProfileId)) {
      return;
    }
    refsOf(profile).forEach(ref => referenced.add(ref));
  });

  const bucket = getStorageBucket();
  let deleted = 0;
  let kept = 0;

  for (const ref of candidates) {
    if (referenced.has(ref)) {
      kept += 1;
      continue;
    }

    await bucket.file(ref.slice(REF_PREFIX.length)).delete({ignoreNotFound: true});
    deleted += 1;
  }

  return {deleted, kept};
}

// Deletes images uploaded by `ownerId` for a profile whose creation failed.
// Only the owner's own folders are considered, and a file that a stored profile
// still references is kept.
async function deleteOrphanedProfileImages(urls, ownerId) {
  const own = [uploadFolder(ownerId), legacyFolder(ownerId)];
  const refs = (Array.isArray(urls) ? urls : [])
    .map(toImageRef)
    .filter(ref => own.some(folder => ref.slice(REF_PREFIX.length).startsWith(folder)));

  return deleteUnreferencedImages(refs);
}

module.exports = {
  MAX_IMAGES_PER_PROFILE,
  PROFILE_IMAGE_FOLDER,
  REF_PREFIX,
  SIGNED_URL_TTL_MS,
  assertOwnedImageReferences,
  deleteOrphanedProfileImages,
  deleteUnreferencedImages,
  legacyFolder,
  opaqueOwnerFolder,
  refsOf,
  signImageRefs,
  signProfileImages,
  storagePathFromUrl,
  toImageRef,
  uploadFolder,
};
