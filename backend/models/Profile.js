const {createFirestoreModel} = require('./firestoreModel');

module.exports = createFirestoreModel('profiles', {
  modelName: 'Profile',
  // Several candidate profiles may share one verified phone (an account holder registers
  // each child). Each profile is identified by its document id. Phone uniqueness
  // applies only to user accounts (models/User.js).
  uniqueFields: [],
  defaults: {
    // Account that manages this candidate (role "user"). Empty for matchmaker
    // profiles. Set by the server only, never by the client.
    ownerUserId: '',
    preferences: {},
    tags: [],
    status: 'active',
  },
});
