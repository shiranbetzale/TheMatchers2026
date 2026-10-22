const {checks} = require('./apiSanityCheck.checks');

const DEFAULT_BASE_URL = 'https://thematchers-backend.onrender.com';

const baseUrl = String(process.env.API_BASE_URL || DEFAULT_BASE_URL).replace(
  /\/$/,
  '',
);

async function runCheck(check) {
  const headers = {};
  const request = {
    method: check.method,
    headers,
  };

  if (check.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    request.body = JSON.stringify(check.body);
  }

  const response = await fetch(`${baseUrl}${check.path}`, request);
  const text = await response.text();
  let body;

  try {
    body = text ? JSON.parse(text) : null;
  } catch (_error) {
    body = text;
  }

  const passed = check.expectedStatuses.includes(response.status);

  return {
    ...check,
    passed,
    status: response.status,
    body,
  };
}

async function main() {
  console.log(`API sanity check: ${baseUrl}`);

  const results = [];

  for (const check of checks) {
    try {
      results.push(await runCheck(check));
    } catch (error) {
      results.push({
        ...check,
        passed: false,
        status: 'request_failed',
        body: error?.message || String(error),
      });
    }
  }

  results.forEach(result => {
    const icon = result.passed ? 'OK' : 'FAIL';
    const expected = result.expectedStatuses.join('/');

    console.log(
      `${icon} ${result.name} ${result.method} ${result.path} -> ${result.status} expected ${expected}`,
    );

    if (!result.passed) {
      console.log(JSON.stringify(result.body, null, 2));
    }
  });

  const failed = results.filter(result => !result.passed);

  if (failed.length) {
    process.exitCode = 1;
  }
}

main();
