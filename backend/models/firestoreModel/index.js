const {getFirestore} = require('../../config/firebase');
const FirestoreDocument = require('./FirestoreDocument');
const MODEL_REGISTRY = require('./modelRegistry');
const {createCrudStatics} = require('./crudStatics');
const {populateResult} = require('./populate');
const {applySelect} = require('./select');

function createFirestoreModel(collectionName, options = {}) {
  class Model extends FirestoreDocument {
    constructor(data = {}) {
      super({...options.defaults, ...data}, Model);
    }

    static get collectionName() {
      return collectionName;
    }

    static get collection() {
      return getFirestore().collection(collectionName);
    }

    static _populate(result, populateSpecs = []) {
      return populateResult(result, populateSpecs);
    }

    static _applySelect(result, selectSpec) {
      return applySelect(result, selectSpec);
    }
  }

  Object.assign(Model, createCrudStatics(options));

  MODEL_REGISTRY[options.modelName || collectionName] = Model;
  return Model;
}

module.exports = {
  createFirestoreModel,
};
