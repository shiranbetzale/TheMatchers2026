const express = require('express');
const request = require('supertest');
const {requestContext, errorHandler} = require('../../middleware/errorHandler');
const {resetFakeFirestore} = require('../../testUtils/mockFirebaseConfig');
const {getFirestore} = require('../../config/firebase');
const contactRouter = require('./index');

// The real error path: request id middleware and the central error handler.
const buildApp = () => {
  const app = express();
  app.use(requestContext);
  app.use(express.json());
  app.use('/api/contact', contactRouter);
  app.use(errorHandler);
  return app;
};

beforeEach(() => {
  resetFakeFirestore();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('a failed contact save returns the public code, a fixed message and a request id', async () => {
  // Only the contact save fails. The rate limiter reads its own collection first.
  const db = getFirestore();
  const realCollection = db.collection.bind(db);
  jest.spyOn(db, 'collection').mockImplementation(name => {
    if (name === 'contactRequests') {
      throw new Error('Firestore unavailable for 0501234567');
    }
    return realCollection(name);
  });

  const response = await request(buildApp())
    .post('/api/contact')
    .send({name: 'פונה', email: 'contact@example.com', phone: '0500000095', message: 'שלום'});

  expect(response.status).toBe(500);
  expect(response.body).toEqual({
    error: 'contact_save_failed',
    message: 'Failed to save contact request',
    requestId: expect.any(String),
  });
  expect(response.headers['x-request-id']).toBe(response.body.requestId);
  expect(JSON.stringify(response.body)).not.toMatch(/Firestore|0501234567/);
});
