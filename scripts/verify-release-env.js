// Verifies that one release target is consistent end to end, before a build:
// APP_ENV, the Android flavor and Firebase config, the iOS plist, the API URL
// the app uses, and the Firebase project the backend accepts for that
// environment. Reads files only. Usage:
//   APP_ENV=qa node scripts/verify-release-env.js qa
//   APP_ENV=prod node scripts/verify-release-env.js prod
// Exits 1 on any mismatch, so a release build stops before it starts.

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

const TARGETS = {
  qa: {
    firebaseProject: 'thematchers-qa',
    apiUrl: 'https://thematchers-backend-qa.onrender.com',
    androidGoogleServices: 'android/app/src/qa/google-services.json',
    iosPlist: 'ios/Firebase/QA/GoogleService-Info.plist',
    androidFlavor: 'qa',
  },
  prod: {
    firebaseProject: 'thematchers-39ff5',
    apiUrl: 'https://thematchers-backend.onrender.com',
    androidGoogleServices: 'android/app/src/prod/google-services.json',
    iosPlist: 'ios/TheMatchers/GoogleService-Info.plist',
    androidFlavor: 'prod',
  },
};

const read = relative => fs.readFileSync(path.join(ROOT, relative), 'utf8');

const plistProject = text => {
  const match = text.match(/<key>PROJECT_ID<\/key>\s*<string>([^<]+)<\/string>/);
  return match ? match[1] : null;
};

const jsonProject = text => {
  try {
    return JSON.parse(text).project_info?.project_id || null;
  } catch {
    return null;
  }
};

// The API URL constants in the app's environment module.
const appApiUrl = (envTs, env) => {
  const name = env === 'prod' ? 'PROD_API_URL' : 'QA_API_URL';
  const match = envTs.match(new RegExp(`const ${name} = '([^']+)'`));
  return match ? match[1] : null;
};

// The Firebase project the backend accepts for each APP_ENV.
const backendProject = (configText, env) => {
  const match = configText.match(
    new RegExp(`${env}:\\s*'([^']+)'`),
  );
  return match ? match[1] : null;
};

function runChecks(target, appEnv) {
  const expected = TARGETS[target];
  const results = [];
  const check = (name, actual, wanted) =>
    results.push({name, ok: actual === wanted, actual, wanted});

  check('APP_ENV is set to the target', appEnv, target);

  const gradle = read('android/app/build.gradle');
  const flavorPattern = new RegExp(`\\b${expected.androidFlavor}\\s*\\{`);
  results.push({
    name: `Android flavor "${expected.androidFlavor}" exists`,
    ok: flavorPattern.test(gradle),
    actual: flavorPattern.test(gradle) ? 'present' : 'missing',
    wanted: 'present',
  });
  if (target === 'qa') {
    results.push({
      name: 'Android QA flavor installs next to PROD (.qa suffix)',
      ok: /applicationIdSuffix\s+"\.qa"/.test(gradle),
      actual: /applicationIdSuffix\s+"\.qa"/.test(gradle) ? 'present' : 'missing',
      wanted: 'present',
    });
  }

  check(
    'Android google-services project',
    jsonProject(read(expected.androidGoogleServices)),
    expected.firebaseProject,
  );
  check(
    'iOS GoogleService plist project',
    plistProject(read(expected.iosPlist)),
    expected.firebaseProject,
  );

  const envTs = read('src/config/environment.ts');
  check('App API URL', appApiUrl(envTs, target), expected.apiUrl);

  const backendConfig = read('backend/config/firebase.js');
  check(
    'Backend accepts this Firebase project',
    backendProject(backendConfig, target),
    expected.firebaseProject,
  );

  return results;
}

function main() {
  const target = process.argv[2];
  const appEnv = process.env.APP_ENV;

  if (!Object.prototype.hasOwnProperty.call(TARGETS, target)) {
    console.error('Usage: APP_ENV=<qa|prod> node scripts/verify-release-env.js <qa|prod>');
    process.exit(2);
  }

  if (!appEnv) {
    console.error('❌ APP_ENV is not set. Refusing to build without naming the environment.');
    process.exit(1);
  }

  const results = runChecks(target, appEnv);
  let failed = 0;

  for (const result of results) {
    if (!result.ok) {
      failed += 1;
    }
    const mark = result.ok ? 'ok  ' : 'FAIL';
    const detail = result.ok ? '' : ` (found "${result.actual}", expected "${result.wanted}")`;
    console.log(`${mark} ${result.name}${detail}`);
  }

  if (failed) {
    console.error(`\n❌ ${failed} check(s) failed for "${target}". Fix them before building.`);
    process.exit(1);
  }

  console.log(`\n✅ "${target}" is consistent across the app, Android, iOS, Firebase, and the backend.`);
}

if (require.main === module) {
  main();
}

module.exports = {TARGETS, plistProject, jsonProject, appApiUrl, backendProject, runChecks};
