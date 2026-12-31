import {REDACTED, redactForLog, scrubString} from './logRedaction';

describe('redactForLog', () => {
  test('replaces sensitive keys at any depth and keeps other values', () => {
    const result = redactForLog({
      password: 'hunter2',
      token: 'abc',
      authorization: 'Bearer x',
      nested: {otp: '123456', fullName: 'דנה כהן', hobbies: 'שחייה'},
      list: [{phone: '0501234567', city: 'ירושלים'}],
      images: ['https://firebasestorage.googleapis.com/v0/b/x/o/y?alt=media&token=t'],
      count: 2,
    }) as Record<string, any>;

    expect(result.password).toBe(REDACTED);
    expect(result.token).toBe(REDACTED);
    expect(result.authorization).toBe(REDACTED);
    expect(result.nested.otp).toBe(REDACTED);
    expect(result.nested.fullName).toBe(REDACTED);
    expect(result.nested.hobbies).toBe('שחייה');
    expect(result.list[0].phone).toBe(REDACTED);
    expect(result.list[0].city).toBe('ירושלים');
    expect(result.images).toBe(REDACTED);
    expect(result.count).toBe(2);
  });

  test('scrubs JWTs, bearer credentials, phones, e-mails and signed URLs in text', () => {
    const scrubbed = scrubString(
      [
        'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2ln',
        'Authorization: Bearer abc.def',
        'call 0501234567 or +972 50-123-4567',
        'dana@example.test',
        'https://x.example/f?alt=media&token=zzz',
      ].join(' | '),
    );

    expect(scrubbed).not.toMatch(/eyJhbGci|abc\.def|0501234567|50-123-4567|dana@example|zzz/);
    expect(scrubbed).toContain('[JWT]');
    expect(scrubbed).toContain('[PHONE]');
    expect(scrubbed).toContain('[EMAIL]');
    expect(scrubbed).toContain('[URL]');
  });

  test('reduces an Error to name, status, code and a scrubbed message', () => {
    const error = Object.assign(new Error('upload failed for 0501234567'), {
      code: 'storage/unknown',
      response: {status: 500, data: {secret: 'server-body'}, headers: {authorization: 'Bearer x'}},
      config: {headers: {Authorization: 'Bearer leaked'}, data: '{"password":"p"}'},
    });

    const result = redactForLog(error) as Record<string, unknown>;

    expect(result).toEqual({
      name: 'Error',
      code: 'storage/unknown',
      status: 500,
      message: 'upload failed for [PHONE]',
    });
    expect(JSON.stringify(result)).not.toMatch(/leaked|server-body|password/);
  });

  test('stops at a bounded depth for cyclic values', () => {
    const cyclic: Record<string, unknown> = {name: 'loop'};
    cyclic.self = cyclic;

    expect(JSON.stringify(redactForLog(cyclic))).toContain('[TRUNCATED]');
  });

  test('keeps numbers, booleans and null', () => {
    expect(redactForLog({count: 3, ok: true, none: null})).toEqual({count: 3, ok: true, none: null});
  });
});
