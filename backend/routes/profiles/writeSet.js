const Profile = require('../../models/Profile');

// Collects every profile change a single request makes, so the request commits
// them in one batch: the edited profile and its partner are both changed, or
// neither is. Each document id maps to exactly one in-memory instance, and a
// profile marked for removal is never saved.
class ProfileWriteSet {
  constructor() {
    this.docs = new Map();
    this.removed = new Set();
  }

  register(profile) {
    if (!profile) {
      return null;
    }

    const key = String(profile.id);

    if (!this.docs.has(key)) {
      this.docs.set(key, profile);
    }

    return this.docs.get(key);
  }

  async load(id) {
    if (!id) {
      return null;
    }

    const key = String(id);

    if (this.docs.has(key)) {
      return this.docs.get(key);
    }

    return this.register(await Profile.findById(key));
  }

  remove(profile) {
    this.register(profile);
    this.removed.add(String(profile.id));
    this.docs.delete(String(profile.id));
  }

  async commit() {
    const saves = [...this.docs.values()];
    const removes = [...this.removed];

    if (saves.length === 0 && removes.length === 0) {
      return;
    }

    await Profile._writeDocuments({saves, removes});
  }
}

module.exports = {ProfileWriteSet};
