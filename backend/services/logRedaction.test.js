const {REDACTED, pseudonymizeUserId, redactForLog, scrubString} = require('./logRedaction');

describe('redactForLog', () => {
  test('replaces values of sensitive keys, at any depth', () => {
    const result = redactForLog({
      password: 'hunter2',
      passwordHash: 'abc',
      authorization: 'Bearer x',
      nested: {otp: '123456', fullName: 'דנה כהן', hobbies: 'שחייה'},
      list: [{phone: '0501234567', city: 'ירושלים'}],
      images: ['https://firebasestorage.googleapis.com/v0/b/x/o/y?alt=media&token=t'],
      keep: 'visible',
    });

    expect(result.password).toBe(REDACTED);
    expect(result.passwordHash).toBe(REDACTED);
    expect(result.authorization).toBe(REDACTED);
    expect(result.nested.otp).toBe(REDACTED);
    expect(result.nested.fullName).toBe(REDACTED);
    expect(result.list[0].phone).toBe(REDACTED);
    expect(result.list[0].city).toBe('ירושלים');
    expect(result.images).toBe(REDACTED);
    expect(result.keep).toBe('visible');
  });

  test('scrubs tokens, phone numbers, e-mail addresses and signed URLs inside strings', () => {
    const text = [
      'jwt eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2ln',
      'Authorization: Bearer abc.def',
      'call 0501234567 or +972 50-123-4567',
      'mail dana@example.test',
      'https://x.example/f?alt=media&token=zzz',
      'query ?code=998877',
    ].join(' | ');

    const scrubbed = scrubString(text);

    expect(scrubbed).not.toMatch(/eyJhbGci/);
    expect(scrubbed).not.toMatch(/abc\.def/);
    expect(scrubbed).not.toMatch(/0501234567|50-123-4567/);
    expect(scrubbed).not.toMatch(/dana@example/);
    expect(scrubbed).not.toMatch(/zzz/);
    expect(scrubbed).not.toMatch(/998877/);
    expect(scrubbed).toContain('[JWT]');
    expect(scrubbed).toContain('[PHONE]');
    expect(scrubbed).toContain('[EMAIL]');
    expect(scrubbed).toContain('[URL]');
  });

  test('turns an Error into its name, status and scrubbed message, without a stack', () => {
    const error = Object.assign(new Error('failed for 0501234567'), {status: 502, code: 'upstream'});

    const result = redactForLog(error);

    expect(result).toEqual({name: 'Error', code: 'upstream', status: 502, message: 'failed for [PHONE]'});
    expect(result.stack).toBeUndefined();
  });

  test('stops at a bounded depth, so cyclic objects cannot recurse forever', () => {
    const cyclic = {name: 'loop'};
    cyclic.self = cyclic;

    expect(() => redactForLog(cyclic)).not.toThrow();
    expect(JSON.stringify(redactForLog(cyclic))).toContain('[TRUNCATED]');
  });

  test('leaves numbers, booleans and null unchanged', () => {
    expect(redactForLog({count: 3, ok: true, none: null})).toEqual({count: 3, ok: true, none: null});
  });
});

describe('pseudonymizeUserId', () => {
  test('is stable for one user and never contains the phone digits', () => {
    const first = pseudonymizeUserId('candidate-0501234567');

    expect(first).toMatch(/^[0-9a-f]{16}$/);
    expect(first).toBe(pseudonymizeUserId('candidate-0501234567'));
    expect(first).not.toContain('0501234567');
    expect(pseudonymizeUserId('candidate-0501234568')).not.toBe(first);
  });

  test('returns an empty value for a missing id', () => {
    expect(pseudonymizeUserId(undefined)).toBe('');
  });
});
