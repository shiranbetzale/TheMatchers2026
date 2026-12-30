const express = require('express');
const request = require('supertest');
const {errorHandler, publicServerError, requestContext} = require('./errorHandler');

const buildApp = () => {
  const app = express();
  app.use(requestContext);
  app.use(express.json());
  app.get('/boom', () => {
    throw Object.assign(new Error('Firestore failed for 0501234567 token eyJhbGciOi.eyJzdWIi.sig'), {code: 'internal'});
  });
  app.get('/forbidden', (_req, res, next) => {
    next(Object.assign(new Error('Image is not in your uploads'), {status: 403, code: 'image_not_owned'}));
  });
  app.post('/echo', (_req, res) => res.json({ok: true}));
  app.get('/public-500', (_req, res, next) => {
    next(publicServerError('upload_failed', 'The images could not be saved. Please try again.'));
  });
  app.get('/internal-500', (_req, res, next) => {
    next(Object.assign(new Error('jsonwebtoken not installed'), {status: 500}));
  });
  app.use(errorHandler);
  return app;
};

describe('error sanitization', () => {
  let errorSpy;
  let warnSpy;

  beforeEach(() => {
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    warnSpy.mockRestore();
  });

  test('an unexpected error returns a generic message and a request id', async () => {
    const response = await request(buildApp()).get('/boom');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: 'server_error',
      message: expect.stringMatching(/unexpected server error/),
      requestId: expect.any(String),
    });
    expect(JSON.stringify(response.body)).not.toMatch(/Firestore|0501234567|eyJhbGci/);
    expect(response.headers['x-request-id']).toBe(response.body.requestId);
  });

  test('the server log keeps sanitized details under the same request id', async () => {
    const response = await request(buildApp()).get('/boom');
    const logged = errorSpy.mock.calls.map(call => JSON.stringify(call)).join(' ');

    expect(logged).toContain(response.body.requestId);
    expect(logged).toContain('Firestore failed for [PHONE]');
    expect(logged).not.toMatch(/0501234567|eyJhbGci/);
  });

  test('a client error keeps its safe code and message', async () => {
    const response = await request(buildApp()).get('/forbidden');

    expect(response.status).toBe(403);
    expect(response.body).toMatchObject({
      error: 'image_not_owned',
      message: 'Image is not in your uploads',
    });
    expect(warnSpy).toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
  });

  test('malformed JSON is refused without echoing the body', async () => {
    const response = await request(buildApp())
      .post('/echo')
      .set('Content-Type', 'application/json')
      .send('{"phone":"0501234567", broken');

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('invalid_json');
    expect(JSON.stringify(response.body)).not.toMatch(/0501234567|broken/);
  });
});

describe('centralized 500 responses', () => {
  let errorSpy;

  beforeEach(() => {
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('a public server error keeps its code and message, and gains a request id', async () => {
    const response = await request(buildApp()).get('/public-500');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: 'upload_failed',
      message: 'The images could not be saved. Please try again.',
      requestId: expect.any(String),
    });
    expect(response.headers['x-request-id']).toBe(response.body.requestId);
  });

  test('an internal 500 message is never returned, even when it has a status', async () => {
    const response = await request(buildApp()).get('/internal-500');

    expect(response.status).toBe(500);
    expect(response.body.error).toBe('server_error');
    expect(JSON.stringify(response.body)).not.toMatch(/jsonwebtoken/);
    expect(response.body.requestId).toEqual(expect.any(String));
    expect(errorSpy).toHaveBeenCalled();
  });

  test('a public error cannot carry an internal code: only the fixed code is returned', async () => {
    const app = express();
    app.use(requestContext);
    app.get('/leak', (_req, res, next) => {
      next(Object.assign(new Error('Firestore failed for 0501234567'), {status: 500, code: 'internal', publicCode: 'safe_code'}));
    });
    app.use(errorHandler);

    const response = await request(app).get('/leak');

    expect(response.body.error).toBe('safe_code');
    expect(response.body.message).not.toMatch(/Firestore|0501234567/);
  });
});
