const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {addLog, listLogs} = require('./logStore');

beforeEach(() => {
  resetFakeFirestore();
});

describe('logStore', () => {
  test('addLog records action, message and role, but no name or phone', async () => {
    await addLog({
      action: 'POST /api/profiles',
      message: 'Status 201',
      user: {id: 'candidate-0501234567', fullName: 'שדכנית', phone: '0500000001', role: 'user'},
      metadata: {statusCode: 201},
    });

    const [log] = await listLogs();
    expect(log).toMatchObject({
      action: 'POST /api/profiles',
      message: 'Status 201',
      userRole: 'user',
      metadata: {statusCode: 201},
    });
    expect(log).not.toHaveProperty('userName');
    expect(log).not.toHaveProperty('userPhone');
    expect(log.userRef).toMatch(/^[0-9a-f]{16}$/);
    expect(JSON.stringify(log)).not.toMatch(/0501234567|0500000001|שדכנית/);
    expect(log.id).toBeTruthy();
    expect(log.createdAt).toBeTruthy();
  });

  test('messages and metadata are redacted before they are stored', async () => {
    await addLog({
      action: 'GET /api/x?token=abc123',
      message: 'failed for 0501234567 with Bearer eyJhbGciOi.eyJzdWIi.sig',
      metadata: {password: 'secret-pass', email: 'dana@example.test', note: 'ok'},
    });

    const [log] = await listLogs();
    const stored = JSON.stringify(log);
    expect(stored).not.toMatch(/0501234567|eyJhbGciOi|secret-pass|dana@example\.test|abc123/);
    expect(log.metadata).toEqual({password: '[REDACTED]', email: '[REDACTED]', note: 'ok'});
  });

  test('listing never returns the name or phone of a legacy record', async () => {
    const {createFirestoreModel} = require('../models/firestoreModel');
    const LegacyLog = createFirestoreModel('logs', {modelName: 'Log'});
    await LegacyLog.create({
      action: 'legacy_action',
      message: 'old entry',
      userName: 'Dana Cohen',
      userPhone: '0501234567',
      createdAt: new Date().toISOString(),
      seq: 1,
    });

    const [log] = await listLogs();
    expect(log.action).toBe('legacy_action');
    expect(JSON.stringify(log)).not.toMatch(/Dana Cohen|0501234567|userName|userPhone/);
  });

  test('newest logs are listed first', async () => {
    await addLog({action: 'first'});
    await addLog({action: 'second'});

    const logs = await listLogs();
    expect(logs[0].action).toBe('second');
    expect(logs[1].action).toBe('first');
  });

  test('caps stored logs at 500 entries', async () => {
    for (let i = 0; i < 510; i += 1) {
      await addLog({action: `action-${i}`});
    }

    const logs = await listLogs();
    expect(logs).toHaveLength(500);
    expect(logs[0].action).toBe('action-509');
  });

  test('defaults are applied when action/message/user are omitted', async () => {
    const log = await addLog({});
    expect(log).toMatchObject({
      action: 'api_request',
      message: '',
      userRole: '',
      userRef: '',
    });
  });
});
