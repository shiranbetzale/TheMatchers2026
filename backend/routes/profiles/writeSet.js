const Profile = require('../../models/Profile');
const {toMillis} = require('../../models/firestoreModel/utils');

// Fields the server manages itself. They are never copied from a diff.
const NEVER_PATCHED = new Set(['_id', 'id', 'constructorModel', 'createdAt', 'updatedAt']);

// Collects every profile change a single request makes, so the request commits
// them together: the edited profile and its partner are both changed, or
// neither is.
//
// Each document is remembered as it was when this request loaded it. At commit:
// - the write is conditional on the stored version (updatedAt) being the one
//   that was loaded. A change made meanwhile by another request is refused
//   with 409 profile_changed, and nothing is overwritten.
// - only the fields this request changed are written, so fields changed by
//   someone else are not overwritten by a stale copy.
class ProfileWriteSet {
  constructor() {
    this.docs = new Map();
    this.baselines = new Map();
    this.removed = new Set();
  }

  register(profile) {
    if (!profile) {
      return null;
    }

    const key = String(profile.id);

    if (!this.docs.has(key)) {
      this.docs.set(key, profile);
      this.baselines.set(key, captureBaseline(profile));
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

  // The profile with the access fields it had when this request loaded it.
  // Permissions are decided on these: a request that changes them must not lose,
  // or gain, access halfway through.
  asStored(profile) {
    const fields = this.baselines.get(String(profile.id))?.fields;

    if (!fields) {
      return profile;
    }

    return {
      id: profile.id,
      ownerUserId: fields.ownerUserId,
      assignedMatchmaker: fields.assignedMatchmaker,
      collaborationMatchmaker: fields.collaborationMatchmaker,
      relationshipStatus: profile.relationshipStatus,
      status: profile.status,
      partnerProfileId: profile.partnerProfileId,
      meetingStatus: profile.meetingStatus,
      meetingDate: profile.meetingDate,
      meetingTime: profile.meetingTime,
    };
  }

  remove(profile) {
    this.register(profile);
    this.removed.add(String(profile.id));
    this.docs.delete(String(profile.id));
  }

  // `stages` are extra writes committed in the same transaction. A stage is
  // `async transaction => apply` (see Profile._writeVersionedDocuments).
  async commit({stages = []} = {}) {
    const patches = [];

    for (const [key, document] of this.docs) {
      const baseline = this.baselines.get(key);
      const changes = changedFields(document, baseline);

      if (Object.keys(changes).length) {
        patches.push({id: key, expectedUpdatedAt: baseline.updatedAt, changes});
      }
    }

    const removes = [...this.removed].map(id => ({
      id,
      expectedUpdatedAt: this.baselines.get(id)?.updatedAt ?? null,
    }));

    if (patches.length === 0 && removes.length === 0 && stages.length === 0) {
      return;
    }

    await Profile._writeVersionedDocuments({patches, removes, stages});
  }
}

function captureBaseline(profile) {
  const raw = typeof profile.toJSON === 'function' ? profile.toJSON() : {...profile};
  return {
    updatedAt: toMillis(raw.updatedAt),
    fields: JSON.parse(JSON.stringify(raw)),
  };
}

// The fields this request changed, with their current values. A field that was
// cleared (set to undefined) is written as null.
function changedFields(document, baseline) {
  const current = typeof document.toJSON === 'function' ? document.toJSON() : {...document};
  const serialized = JSON.parse(JSON.stringify(current));
  const keys = new Set([...Object.keys(serialized), ...Object.keys(baseline.fields)]);
  const changes = {};

  for (const key of keys) {
    if (NEVER_PATCHED.has(key)) {
      continue;
    }

    if (JSON.stringify(serialized[key]) !== JSON.stringify(baseline.fields[key])) {
      changes[key] = current[key] === undefined ? null : current[key];
    }
  }

  return changes;
}

module.exports = {ProfileWriteSet, changedFields};
