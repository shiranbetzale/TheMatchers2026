const {randomBytes} = require('crypto');
const {assertSecureEnvironment, findEnvironmentProblems} = require('./environment');

const strong = () => randomBytes(48).toString('base64');
const validEnv = () => ({JWT_SECRET: strong(), IMAGE_PATH_SECRET: strong()});

test('accepts random secrets', () => {
  expect(findEnvironmentProblems(validEnv())).toEqual([]);
  expect(
    findEnvironmentProblems({...validEnv(), JWT_SECRET: randomBytes(32).toString('hex')}),
  ).toEqual([]);
});

test.each([
  ['missing', undefined],
  ['short', 'Ab3$Ab3$Ab3$'],
  ['a placeholder', 'change-me-to-a-long-random-value-0123456789'],
  ['a named placeholder', 'my-jwt-secret-for-the-production-server-123'],
  ['repetitive', 'ab'.repeat(32)],
  ['padded with whitespace', `${strong()}\n`],
])('refuses a JWT_SECRET that is %s', (_label, value) => {
  const problems = findEnvironmentProblems({...validEnv(), JWT_SECRET: value});

  expect(problems).toHaveLength(1);
  expect(problems[0]).toMatch(/^JWT_SECRET /);
});

test('requires IMAGE_PATH_SECRET, separate from JWT_SECRET', () => {
  const secret = strong();

  expect(findEnvironmentProblems({JWT_SECRET: secret})).toEqual([
    'IMAGE_PATH_SECRET is required',
  ]);
  expect(findEnvironmentProblems({JWT_SECRET: secret, IMAGE_PATH_SECRET: secret})).toEqual([
    'IMAGE_PATH_SECRET must differ from JWT_SECRET',
  ]);
});

test('checks optional secrets only when set', () => {
  expect(findEnvironmentProblems({...validEnv(), ADMIN_BOOTSTRAP_TOKEN: 'admin'})).toEqual([
    'ADMIN_BOOTSTRAP_TOKEN must be at least 32 characters',
  ]);
  expect(findEnvironmentProblems({...validEnv(), LOG_PSEUDONYM_SECRET: 'x'})).toHaveLength(1);
});

test('refuses emulator hosts and unknown consent modes', () => {
  expect(
    findEnvironmentProblems({
      ...validEnv(),
      FIREBASE_AUTH_EMULATOR_HOST: 'localhost:9099',
      CANDIDATE_CONSENT_MODE: 'records',
    }),
  ).toHaveLength(2);
});

test('the error names the variable and never contains its value', () => {
  const value = 'placeholder-value-that-must-not-leak';
  let message = '';

  try {
    assertSecureEnvironment({...validEnv(), JWT_SECRET: value});
  } catch (error) {
    message = error.message;
  }

  expect(message).toContain('JWT_SECRET');
  expect(message).not.toContain(value);
});
