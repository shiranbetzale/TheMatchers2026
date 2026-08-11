const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {addLog, listLogs} = require('./logStore');

beforeEach(() => {
  resetFakeFirestore();
});

describe('logStore', () => {
  test('addLog records action, message and requesting user details', async () => {
    await addLog({
      action: 'POST /api/profiles',
      message: 'Status 201',
      user: {fullName: 'שדכנית', phone: '0500000001'},
      metadata: {statusCode: 201},
    });

    const [log] = await listLogs();
    expect(log).toMatchObject({
      action: 'POST /api/profiles',
      message: 'Status 201',
      userName: 'שדכנית',
      userPhone: '0500000001',
      metadata: {statusCode: 201},
    });
    expect(log.id).toBeTruthy();
    expect(log.createdAt).toBeTruthy();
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
      // eslint-disable-next-line no-await-in-loop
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
      userName: '',
      userPhone: '',
    });
  });
});
