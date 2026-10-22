const {sanitizeData} = require('./utils');

class FirestoreDocument {
  constructor(data = {}, modelClass) {
    Object.assign(this, sanitizeData(data));
    this.constructorModel = modelClass || this.constructor;
  }

  get id() {
    return this._id;
  }

  toJSON() {
    const data = {...this};
    delete data.constructorModel;
    delete data.passwordHash;
    return data;
  }

  toObject() {
    return this.toJSON();
  }

  async save() {
    return this.constructorModel._saveDocument(this);
  }
}

module.exports = FirestoreDocument;
