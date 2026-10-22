const FirestoreQuery = require('./FirestoreQuery');
const {sanitizeData, normalizeValue, toMillis, createDuplicateError, isMatch} = require('./utils');

function createCrudStatics(options) {
  return {
    async _assertUnique(data, currentId) {
      const fields = options.uniqueFields || [];
      const cleanCurrentId = currentId ? String(currentId) : '';

      for (const field of fields) {
        if (!data[field]) {
          continue;
        }

        const snapshot = await this.collection
          .where(field, '==', data[field])
          .get();

        const duplicate = snapshot.docs.find(
          existing => String(existing.id) !== cleanCurrentId,
        );

        if (duplicate) {
          throw createDuplicateError(field);
        }
      }
    },

    _fromSnapshot(doc) {
      if (!doc.exists) {
        return null;
      }

      return new this({
        ...normalizeValue(doc.data()),
        _id: doc.id,
      });
    },

    async _saveDocument(document) {
      const now = new Date();
      const data = sanitizeData({...document});
      delete data.constructorModel;

      const id = data._id;
      delete data._id;

      await this._assertUnique(data, id);

      const ref = id ? this.collection.doc(id) : this.collection.doc();
      const nextData = {
        ...data,
        updatedAt: now,
        ...(id ? {} : {createdAt: data.createdAt || now}),
      };

      await ref.set(nextData, {merge: true});
      Object.assign(document, nextData, {_id: ref.id});
      return document;
    },

    async create(data) {
      const document = new this(data);
      return document.save();
    },

    find(query = {}) {
      return new FirestoreQuery(this, {query});
    },

    findOne(query = {}) {
      return new FirestoreQuery(this, {query, single: true});
    },

    findById(id) {
      return new FirestoreQuery(this, {id, single: true});
    },

    async findByIdAndDelete(id) {
      const document = await this.findById(id);
      if (!document) {
        return null;
      }
      await this.collection.doc(id).delete();
      return document;
    },

    async findOneAndUpdate(query, update = {}, updateOptions = {}) {
      const document = await this.findOne(query);
      if (!document) {
        if (!updateOptions.upsert) {
          return null;
        }
        return this.create({...query, ...update});
      }

      Object.assign(document, update);
      return document.save();
    },

    async deleteOne(query = {}) {
      const document = await this.findOne(query);
      if (!document) {
        return {deletedCount: 0};
      }
      await this.collection.doc(document.id).delete();
      return {deletedCount: 1};
    },

    async deleteMany(query = {}) {
      const documents = await this.find(query);
      await Promise.all(
        documents.map(document => this.collection.doc(document.id).delete()),
      );
      return {deletedCount: documents.length};
    },

    async countDocuments(query = {}) {
      const documents = await this.find(query);
      return documents.length;
    },

    async _findOne(query = {}, id) {
      if (id) {
        const snapshot = await this.collection.doc(String(id)).get();
        return this._fromSnapshot(snapshot);
      }

      const documents = await this._findMany(query);
      return documents[0] || null;
    },

    async _findMany(query = {}, sortSpec = null) {
      const snapshot = await this.collection.get();
      let documents = snapshot.docs
        .map(doc => this._fromSnapshot(doc))
        .filter(Boolean)
        .filter(document => isMatch(document, query));

      if (sortSpec) {
        const [[field, direction]] = Object.entries(sortSpec);
        documents = documents.sort((a, b) => {
          const aValue = field.toLowerCase().includes('at')
            ? toMillis(a[field])
            : a[field];
          const bValue = field.toLowerCase().includes('at')
            ? toMillis(b[field])
            : b[field];

          if (aValue === bValue) return 0;
          return (aValue > bValue ? 1 : -1) * Number(direction || 1);
        });
      }

      return documents;
    },
  };
}

module.exports = {createCrudStatics};
