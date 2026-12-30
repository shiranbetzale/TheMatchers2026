const Log = require('../models/Log');
const {pseudonymizeUserId, redactForLog, scrubString} = require('./logRedaction');

const MAX_LOGS = 500;
let seqCounter = 0;

const sortByRecency = (a, b) => {
  const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  return diff !== 0 ? diff : (b.seq || 0) - (a.seq || 0);
};

async function pruneOldLogs() {
  const logs = (await Log.find({})).sort(sortByRecency);
  const overflow = logs.slice(MAX_LOGS);
  await Promise.all(overflow.map(log => Log.findByIdAndDelete(log.id)));
}

// Stores only what an audit needs: the action, a redacted message and status
// metadata, plus the user's role and a keyed pseudonym. Names and phone numbers
// are never stored. userName and userPhone stay empty so older readers keep
// working. See docs/security-logging-and-storage.md for retention.
async function addLog({action, message, user, metadata}) {
  const log = await Log.create({
    action: scrubString(action || 'api_request'),
    message: scrubString(message || ''),
    userName: '',
    userPhone: '',
    userRole: user?.role || '',
    userRef: pseudonymizeUserId(user?.id),
    metadata: redactForLog(metadata || {}),
    seq: ++seqCounter,
  });

  pruneOldLogs().catch(err => {
    console.error('[logStore] Failed to prune old logs', {
      message: scrubString(err?.message || ''),
    });
  });

  return log;
}

// Records written before pseudonyms carry a name and a phone number. Those
// fields are removed from every record on the way out, so the list endpoint
// never returns personal data, whatever the stored record holds.
const LEGACY_PERSONAL_FIELDS = ['userName', 'userPhone'];

function toPublicLog(log) {
  const record = typeof log.toJSON === 'function' ? log.toJSON() : {...log};

  LEGACY_PERSONAL_FIELDS.forEach(field => {
    delete record[field];
  });

  // `id` is a getter on the model, so it is copied explicitly.
  return {...record, id: log.id};
}

async function listLogs() {
  const logs = (await Log.find({})).sort(sortByRecency);
  return logs.slice(0, MAX_LOGS).map(toPublicLog);
}

module.exports = {
  addLog,
  listLogs,
};
