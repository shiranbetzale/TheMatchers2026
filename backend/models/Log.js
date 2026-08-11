const {createFirestoreModel} = require('./firestoreModel');

module.exports = createFirestoreModel('logs', {
  modelName: 'Log',
});
