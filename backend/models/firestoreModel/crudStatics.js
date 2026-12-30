const {getFirestore} = require('../../config/firebase');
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

    // Updates existing documents and deletes others in ONE Firestore batch, so
    // either every change is applied or none is. `batch.update` fails for a
    // missing document, which fails the whole batch. Documents are never
    // created here: only `create()` creates them.
    async _writeDocuments({saves = [], removes = []} = {}) {
      const now = new Date();
      const batch = getFirestore().batch();
      const written = saves.map(document => {
        const data = sanitizeData({...document});
        delete data.constructorModel;

        const id = data._id;
        delete data._id;

        if (!id) {
          throw new Error('_writeDocuments only updates existing documents');
        }

        const nextData = {...data, updatedAt: now};
        batch.update(this.collection.doc(String(id)), nextData);
        return {document, nextData, id: String(id)};
      });

      removes.forEach(id => {
        batch.delete(this.collection.doc(String(id)));
      });

      await batch.commit();

      written.forEach(({document, nextData, id}) => {
        Object.assign(document, nextData, {_id: id});
      });
      return saves;
    },

    // Conditional, field-level write for a request that loaded its documents.
    // Inside one transaction every document is read and its updatedAt compared
    // with the version the request loaded. Only when all of them match are the
    // changes written. A mismatch is refused (409 profile_changed) and nothing
    // is written. Only the listed fields are written, never the whole document.
    // `stages` are extra writes that must commit with these documents. Each one
    // is `async transaction => apply`: it reads inside the transaction, and
    // apply() writes after every read is done.
    async _writeVersionedDocuments({patches = [], removes = [], stages = []} = {}) {
      const now = new Date();
      const db = getFirestore();

      const conflict = () =>
        Object.assign(
          new Error('The record was changed by someone else. Reload and try again.'),
          {
            status: 409,
            code: 'profile_changed',
            publicCode: 'profile_changed',
            publicMessage: 'The record was changed by someone else. Reload and try again.',
          },
        );

      await db.runTransaction(async transaction => {
        const targets = [
          ...patches.map(patch => ({...patch, kind: 'patch'})),
          ...removes.map(remove => ({...remove, kind: 'remove'})),
        ];
        const snapshots = [];

        for (const target of targets) {
          const ref = this.collection.doc(String(target.id));
          const snapshot = await transaction.get(ref);

          if (!snapshot.exists) {
            throw conflict();
          }

          if (toMillis(snapshot.data()?.updatedAt) !== toMillis(target.expectedUpdatedAt)) {
            throw conflict();
          }

          snapshots.push({ref, target});
        }

        const applyStages = [];
        for (const stage of stages) {
          applyStages.push(await stage(transaction));
        }

        snapshots.forEach(({ref, target}) => {
          if (target.kind === 'patch') {
            transaction.update(ref, {...sanitizeData(target.changes), updatedAt: now});
          } else {
            transaction.delete(ref);
          }
        });
        applyStages.forEach(apply => apply());
      });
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
