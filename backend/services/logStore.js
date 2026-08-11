const Log = require('../models/Log');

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

async function addLog({action, message, user, metadata}) {
  const log = await Log.create({
    action: action || 'api_request',
    message: message || '',
    userName: user?.fullName || user?.name || '',
    userPhone: user?.phone || '',
    metadata: metadata || {},
    seq: ++seqCounter,
  });

  pruneOldLogs().catch(err => {
    console.error('[logStore] Failed to prune old logs', err);
  });

  return log;
}

async function listLogs() {
  const logs = (await Log.find({})).sort(sortByRecency);
  return logs.slice(0, MAX_LOGS);
}

module.exports = {
  addLog,
  listLogs,
};
