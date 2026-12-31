const Profile = require('../models/Profile');
const {getFirestore} = require('../config/firebase');

// Records that a notification was sent. The profile the caller holds may be
// stale by now, so it is never saved. The stored profile is read again in a
// transaction, and only the marker fields are written, and only while the
// stored state is still the one that was notified. updatedAt is left alone:
// a marker is not an edit, and must not conflict with one.
async function setProfileMarker(profileId, stillApplies, fields) {
  const db = getFirestore();
  const ref = Profile.collection.doc(String(profileId));

  return db.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);

    if (!snapshot.exists || !stillApplies(Profile._fromSnapshot(snapshot))) {
      return false;
    }

    transaction.update(ref, fields);
    return true;
  });
}

module.exports = {setProfileMarker};
