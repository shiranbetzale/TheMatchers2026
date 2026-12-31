const {createFirestoreModel} = require('./firestoreModel');
const {hashPassword} = require('../routes/auth/passwordHash');

const User = createFirestoreModel('users', {
  modelName: 'User',
  uniqueFields: ['phone', 'email'],
  defaults: {
    role: 'matchmaker',
    isActive: true,
  },
});

// The single password hashing implementation lives in routes/auth/passwordHash.js.
// Callers must await setPassword.
User.prototype.setPassword = async function setPassword(password) {
  this.passwordHash = await hashPassword(password);
};

module.exports = User;
