class FirestoreQuery {
  constructor(model, {query = {}, id, single = false} = {}) {
    this.model = model;
    this.query = query;
    this.id = id;
    this.single = single;
    this.sortSpec = null;
    this.selectSpec = null;
    this.populateSpecs = [];
  }

  sort(spec) {
    this.sortSpec = spec;
    return this;
  }

  select(spec) {
    this.selectSpec = spec;
    return this;
  }

  populate(spec) {
    this.populateSpecs.push(spec);
    return this;
  }

  async exec() {
    const result = this.single
      ? await this.model._findOne(this.query, this.id)
      : await this.model._findMany(this.query, this.sortSpec);

    const populated = await this.model._populate(result, this.populateSpecs);
    return this.model._applySelect(populated, this.selectSpec);
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }

  catch(reject) {
    return this.exec().catch(reject);
  }
}

module.exports = FirestoreQuery;
