const crypto = require('crypto');
const express = require('express');
const multer = require('multer');

const {requireAuth} = require('../middleware/auth');
const {getStorageBucket} = require('../config/firebase');
const Profile = require('../models/Profile');
const {canEditPersonalFields} = require('./profiles/helpers');
const {redactForLog, pseudonymizeUserId} = require('../services/logRedaction');
const {publicServerError} = require('../middleware/errorHandler');
const {rateLimit, HOUR} = require('../services/rateLimit');
const {uploadFolder, signImageRefs, REF_PREFIX} = require('../services/profileImages');

// Uploads per account. Each request carries up to two images, so these also
// bound the number of images one account can add.
const uploadLimits = [
  rateLimit({name: 'upload-hour', limit: 60, windowMs: HOUR, keys: req => (req.user ? `upload-hour:${req.user.id}` : null)}),
  rateLimit({name: 'upload-day', limit: 300, windowMs: 24 * HOUR, keys: req => (req.user ? `upload-day:${req.user.id}` : null)}),
];

const router = express.Router();

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_FILES = 2;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_BYTES,
    files: MAX_FILES,
  },
});

// Accepted image formats, detected from the file's leading bytes rather than
// the client-sent MIME type or file name. The stored extension and content type
// come from the detected format.
const IMAGE_TYPES = {
  jpeg: {mime: 'image/jpeg', extension: 'jpg'},
  png: {mime: 'image/png', extension: 'png'},
  webp: {mime: 'image/webp', extension: 'webp'},
  heic: {mime: 'image/heic', extension: 'heic'},
};

const HEIF_BRANDS = new Set(['heic', 'heix', 'heim', 'heis', 'mif1', 'msf1']);

function detectImageType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return IMAGE_TYPES.jpeg;
  }

  if (
    buffer.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    )
  ) {
    return IMAGE_TYPES.png;
  }

  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return IMAGE_TYPES.webp;
  }

  if (
    buffer.subarray(4, 8).toString('ascii') === 'ftyp' &&
    HEIF_BRANDS.has(buffer.subarray(8, 12).toString('ascii'))
  ) {
    return IMAGE_TYPES.heic;
  }

  return null;
}

const isStorageCredentialError = error => {
  const message = String(error?.message || '').toLowerCase();

  return (
    error?.code === 'invalid_firebase_service_account' ||
    message.includes('googleapis.com/oauth2') ||
    message.includes('application default credentials') ||
    message.includes('could not load the default credentials') ||
    message.includes('premature close')
  );
};

// Turns multer's errors into the same {error, message} shape as the other
// upload failures, so the app can show a specific message.
function handleMulterError(error, req, res, next) {
  if (!error) {
    return next();
  }

  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        error: 'file_too_large',
        message: `Each image must be ${MAX_FILE_BYTES / (1024 * 1024)} MB or smaller`,
      });
    }

    if (error.code === 'LIMIT_FILE_COUNT' || error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        error: 'too_many_files',
        message: `You can upload up to ${MAX_FILES} images at a time`,
      });
    }

    return res.status(400).json({
      error: 'invalid_upload',
      message: 'The image upload request is not valid',
    });
  }

  return next(error);
}

// A parent or matchmaker uploading photos for an existing profile must have
// access to that profile. Uploads for a profile that is being created have no
// profileId yet; they are stored under the uploader's own folder, and the
// create route records the uploader as the owner.
async function authorizeProfileUpload(req, res, next) {
  try {
    const profileId = String(req.query.profileId || '').trim();

    if (!profileId) {
      return next();
    }

    const profile = await Profile.findById(profileId);

    if (!profile) {
      return res.status(404).json({
        error: 'profile_not_found',
        message: 'The profile for these photos was not found',
      });
    }

    // Photos are personal details: the same rule as a profile edit.
    if (!canEditPersonalFields(req.user, profile)) {
      return res.status(403).json({
        error: 'profile_forbidden',
        message: 'You do not have permission to add photos to this profile',
      });
    }

    return next();
  } catch (error) {
    return next(error);
  }
}

router.post(
  '/profile-images',
  requireAuth(['admin', 'matchmaker', 'user']),
  ...uploadLimits,
  authorizeProfileUpload,
  (req, res, next) => upload.array('images', MAX_FILES)(req, res, error =>
    handleMulterError(error, req, res, next),
  ),
  async (req, res, next) => {
    try {
      const files = Array.isArray(req.files) ? req.files : [];

      if (!files.length) {
        return res.status(400).json({
          error: 'missing_files',
          message: 'No images were uploaded',
        });
      }

      const types = files.map(file => detectImageType(file.buffer));

      if (types.some(type => !type)) {
        return res.status(415).json({
          error: 'unsupported_file_type',
          message: 'Only JPEG, PNG, WebP or HEIC images can be uploaded',
        });
      }

      const bucket = getStorageBucket();
      console.log('[uploads] uploading profile images', {
        bucket: bucket.name,
        fileCount: files.length,
        userRef: pseudonymizeUserId(req.user.id),
      });
      // Objects are private: no download token is created. The path has an
      // opaque owner folder and a random name; it contains no phone number.
      const paths = files.map((_file, index) =>
        `${uploadFolder(req.user.id)}${Date.now()}-${crypto.randomUUID()}.${types[index].extension}`,
      );

      await Promise.all(
        files.map((file, index) =>
          bucket.file(paths[index]).save(file.buffer, {
            contentType: types[index].mime,
            resumable: false,
            metadata: {cacheControl: 'private, max-age=0, no-store'},
          }),
        ),
      );

      // The app keeps the references the server returns. Each one is signed
      // for a short time, like the links shown in profile responses.
      const urls = await signImageRefs(paths.map(path => `${REF_PREFIX}${path}`));

      return res.status(201).json({urls, refs: paths.map(path => `${REF_PREFIX}${path}`)});
    } catch (error) {
      const isCredentialError = isStorageCredentialError(error);

      console.error(
        '[uploads] profile image upload failed',
        redactForLog({
          name: error?.name,
          code: error?.code,
          status: error?.response?.status,
          message: error?.message,
          storageConfigured: !isCredentialError,
        }),
      );

      if (isCredentialError) {
        return res.status(503).json({
          error: 'storage_not_configured',
          message: 'Image storage is temporarily unavailable. Please try again later.',
        });
      }

      return next(
        publicServerError(
          'upload_failed',
          'The images could not be saved. Please try again.',
        ),
      );
    }
  },
);

module.exports = router;
