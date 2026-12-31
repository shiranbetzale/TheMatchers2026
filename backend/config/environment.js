// Startup checks for server secrets and settings, run before the server
// connects or listens. Messages name variables only, never their values.

const MIN_SECRET_LENGTH = 32;
const MIN_DISTINCT_CHARACTERS = 12;
const PLACEHOLDER =
  /change[-_ ]?(me|this|in)|replace|placeholder|example|secret|password|default|insecure|your[-_ ]/i;
const EMULATOR_VARIABLES = [
  'FIREBASE_AUTH_EMULATOR_HOST',
  'FIRESTORE_EMULATOR_HOST',
  'FIREBASE_STORAGE_EMULATOR_HOST',
];

function secretProblem(value) {
  if (!value) {
    return 'is required';
  }
  if (value !== value.trim()) {
    return 'has leading or trailing whitespace';
  }
  if (value.length < MIN_SECRET_LENGTH) {
    return `must be at least ${MIN_SECRET_LENGTH} characters`;
  }
  if (PLACEHOLDER.test(value)) {
    return 'looks like a placeholder';
  }
  if (new Set(value).size < MIN_DISTINCT_CHARACTERS) {
    return 'is too repetitive to be random';
  }
  return '';
}

function findEnvironmentProblems(env) {
  const problems = [];
  const check = (name, {required}) => {
    if (!required && !env[name]) {
      return;
    }
    const problem = secretProblem(env[name]);
    if (problem) {
      problems.push(`${name} ${problem}`);
    }
  };

  check('JWT_SECRET', {required: true});
  check('IMAGE_PATH_SECRET', {required: true});
  check('LOG_PSEUDONYM_SECRET', {required: false});
  check('ADMIN_BOOTSTRAP_TOKEN', {required: false});

  if (env.IMAGE_PATH_SECRET && env.IMAGE_PATH_SECRET === env.JWT_SECRET) {
    problems.push('IMAGE_PATH_SECRET must differ from JWT_SECRET');
  }

  const consent = env.CANDIDATE_CONSENT_MODE;
  if (consent && consent !== 'record' && consent !== 'enforce') {
    problems.push('CANDIDATE_CONSENT_MODE must be "record", "enforce" or unset');
  }

  // With an emulator host set, the Admin SDK accepts unsigned tokens or reads
  // from another database. A deployed server must never have one.
  EMULATOR_VARIABLES.filter(name => env[name]).forEach(name => {
    problems.push(`${name} must not be set`);
  });

  return problems;
}

function assertSecureEnvironment(env = process.env) {
  const problems = findEnvironmentProblems(env);

  if (problems.length) {
    const error = new Error(`Unsafe server configuration: ${problems.join('; ')}.`);
    error.code = 'unsafe_environment';
    throw error;
  }
}

module.exports = {assertSecureEnvironment, findEnvironmentProblems};
