const request = require('supertest');
const {resetFakeFirestore} = require('../../testUtils/mockFirebaseConfig');
const {createTestApp} = require('../../testUtils/testApp');
const contactRouter = require('./index');

const app = createTestApp('/api/contact', contactRouter);

const valid = {name: 'שם', email: 'person@example.com', message: 'הודעה'};

beforeEach(() => {
  resetFakeFirestore();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('public contact form limits', () => {
  test('a valid submission is saved', async () => {
    const response = await request(app).post('/api/contact').send(valid);
    expect(response.status).toBe(200);
  });

  test('an address is limited after a few submissions per hour', async () => {
    const statuses = [];
    for (let attempt = 0; attempt < 6; attempt += 1) {
      statuses.push((await request(app).post('/api/contact').send(valid)).status);
    }

    expect(statuses.slice(0, 5)).toEqual([200, 200, 200, 200, 200]);
    expect(statuses[5]).toBe(429);
  });

  test('a field longer than its limit is refused', async () => {
    const response = await request(app)
      .post('/api/contact')
      .send({...valid, message: 'א'.repeat(4001)});

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('field_too_long');
    expect(response.body.field).toBe('message');
  });
});
