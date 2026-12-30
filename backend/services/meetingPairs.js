const {getFirestore} = require('../config/firebase');
const Match = require('../models/Match');
const {normalizeValue, sanitizeData} = require('../models/firestoreModel/utils');
const {hasCompletedMeeting} = require('../routes/matches/helpers');

// The one authoritative record of a candidate pair's meeting lives in `matches`.
// Every meeting write, from either entry point, goes through stagePairMatch and
// applyMeetingChange, inside a Firestore transaction.
//
// A pair has exactly one record. Its document id is derived from the two
// candidate ids, sorted, so the order a pair is named in never matters. Two
// concurrent requests for the same pair therefore operate on one record, and
// never create a second one.
//
// Rules, enforced inside the transaction so a rejected request writes nothing:
// - A meeting is active while it is busy and has not yet started. (A finished
//   meeting is not active, so a new one may be scheduled after it.)
// - Scheduling while another meeting is active, with different details, is
//   refused with 409 `active_meeting_exists`. It is never a silent overwrite.
// - Only an explicit `reschedule: true` replaces an active meeting. The original
//   scheduledBy is kept; the reschedule is recorded in rescheduledBy/At.
// - Saving the same details again changes nothing, and keeps reminders and
//   scheduledBy. Cancelling (available) is always allowed.
//
// Records written before this rule have random ids. findPairMatchId returns
// them, so they keep being updated instead of being duplicated. The migration
// plan is in docs/meeting-pair-migration.md.

const ACTIVE_MEETING_CODE = 'active_meeting_exists';
const PAIR_EXISTS_CODE = 'match_exists';

function pairExistsError() {
  return Object.assign(
    new Error('A match record already exists for this pair.'),
    {status: 409, code: PAIR_EXISTS_CODE},
  );
}

function pairDocId(candidateId, matchWithId) {
  const [first, second] = [String(candidateId), String(matchWithId)].sort();
  return `pair__${first}__${second}`;
}

// Id of the record that already exists for this pair, in either order, or null.
// Read outside the transaction: the transaction re-reads the record it writes.
async function findPairMatchId(candidateId, matchWithId) {
  const candidate = String(candidateId);
  const matchWith = String(matchWithId);

  const forward = await Match.findOne({candidate, matchWith});
  if (forward) {
    return forward.id;
  }

  const reverse = await Match.findOne({candidate: matchWith, matchWith: candidate});
  return reverse ? reverse.id : null;
}

// The meeting fields a meeting write sets. Anything other than a busy meeting
// clears the date, time, and location.
function meetingFieldsFor({status, date, time, location}) {
  const isBusy = status === 'busy';

  return {
    meetingStatus: isBusy ? 'busy' : 'available',
    meetingDate: isBusy ? date || '' : '',
    meetingTime: isBusy ? time || '' : '',
    meetingLocation: isBusy ? location || '' : '',
  };
}

function activeMeetingError() {
  return Object.assign(
    new Error(
      'An active meeting already exists for this pair. Reschedule it explicitly to change it.',
    ),
    {status: 409, code: ACTIVE_MEETING_CODE},
  );
}

function isActiveMeeting(record) {
  return (
    String(record?.meetingStatus || '') === 'busy' && !hasCompletedMeeting(record)
  );
}

function isSameMeeting(record, fields) {
  return (
    String(record?.meetingDate || '') === fields.meetingDate &&
    String(record?.meetingTime || '') === fields.meetingTime &&
    String(record?.meetingLocation || '') === fields.meetingLocation
  );
}

// Applies one requested meeting state to `record` (a copy of the stored data),
// or throws 409 when it would replace an active meeting without `reschedule`.
// Returns the record.
function applyMeetingChange(record, requested, {actorId, reschedule = false}) {
  const fields = meetingFieldsFor(requested);
  const isBusy = fields.meetingStatus === 'busy';
  const wasActive = isActiveMeeting(record);

  if (isBusy && wasActive && !isSameMeeting(record, fields)) {
    if (!reschedule) {
      throw activeMeetingError();
    }
    record.rescheduledBy = String(actorId || '');
    record.rescheduledAt = new Date();
  } else if (isBusy && !wasActive) {
    record.scheduledBy = String(actorId || '');
  }

  Object.assign(record, fields);
  record.met = hasCompletedMeeting(record);
  return record;
}

// Reads the pair's record inside `transaction`, applies `mutate` to a copy of
// it, and returns { previous, id, apply }. The caller must call apply() after
// every read in the transaction is done, because Firestore requires reads
// before writes. A new record starts from the defaults below.
async function stagePairMatch(
  transaction,
  {candidateId, matchWithId, owner, existingId, mutate},
) {
  const id = existingId || pairDocId(candidateId, matchWithId);
  const ref = getFirestore().collection(Match.collectionName).doc(id);
  const snapshot = await transaction.get(ref);
  const now = new Date();

  const previous = snapshot.exists ? normalizeValue(snapshot.data()) : null;
  const current = previous
    ? {...previous}
    : {
        candidate: String(candidateId),
        matchWith: String(matchWithId),
        owner: String(owner || ''),
        status: 'new',
        notified: false,
        createdAt: now,
      };

  const next = mutate({...current}) || current;
  next.updatedAt = now;

  return {
    id,
    previous,
    apply: () => transaction.set(ref, sanitizeData(next)),
  };
}

// Runs one pair write as its own transaction. Returns { id, previous }.
async function savePairMatch(args) {
  return getFirestore().runTransaction(async transaction => {
    const staged = await stagePairMatch(transaction, args);
    staged.apply();
    return {id: staged.id, previous: staged.previous};
  });
}

// Creates the pair's record. Refused with 409 `match_exists` when the pair
// already has one, in either order, including a record written before the
// deterministic ids. The check and the write share one transaction, so two
// concurrent creates for the same pair cannot both succeed.
async function createPairMatch({candidateId, matchWithId, owner, notes}) {
  const existingId = await findPairMatchId(candidateId, matchWithId);
  if (existingId) {
    throw pairExistsError();
  }

  return getFirestore().runTransaction(async transaction => {
    const staged = await stagePairMatch(transaction, {
      candidateId,
      matchWithId,
      owner,
      existingId: null,
      mutate: record => {
        if (notes !== undefined) {
          record.notes = notes;
        }
        return record;
      },
    });

    if (staged.previous) {
      throw pairExistsError();
    }

    staged.apply();
    return staged.id;
  });
}

module.exports = {
  ACTIVE_MEETING_CODE,
  PAIR_EXISTS_CODE,
  pairDocId,
  findPairMatchId,
  meetingFieldsFor,
  isActiveMeeting,
  applyMeetingChange,
  stagePairMatch,
  savePairMatch,
  createPairMatch,
};
