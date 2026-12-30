const {createFakeFirestore} = require('./fakeFirestore');

const fakeFirestore = createFakeFirestore();

const fakeStorageDelete = jest.fn(async () => undefined);

const fakeBucketFile = jest.fn(path => ({
  save: jest.fn(async () => undefined),
  delete: fakeStorageDelete,
  getSignedUrl: jest.fn(async () => [`https://signed.example/${encodeURIComponent(path)}?sig=test`]),
}));

const fakeBucket = {
  name: 'fake-bucket',
  file: fakeBucketFile,
};

const fakeAdminAuth = {
  verifyIdToken: jest.fn(async () => {
    throw new Error('verifyIdToken is not mocked for this test');
  }),
};

// Require this module first (before requiring any route/model files) in a
// backend test file. It intercepts every call to getFirestore()/admin/
// getStorageBucket() with an in-memory fake so the real models
// (User/Profile/Match/Invitation/DeviceToken) and firestoreModel.js run
// unmodified against test data instead of a live Firebase project.
jest.mock('../config/firebase', () => ({
  getFirestore: () => fakeFirestore,
  getFirebaseApp: jest.fn(() => ({})),
  getStorageBucket: jest.fn(() => fakeBucket),
  admin: {auth: jest.fn(() => fakeAdminAuth)},
}));

module.exports = {
  fakeStorageDelete,
  fakeFirestore,
  fakeBucket,
  fakeBucketFile,
  fakeAdminAuth,
  resetFakeFirestore: () => fakeFirestore.reset(),
};
