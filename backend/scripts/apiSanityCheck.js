const {checks} = require('./apiSanityCheck.checks');

// QA is the default target. Production is only used when API_BASE_URL is set
// explicitly to PROD_BASE_URL.
const QA_BASE_URL = 'https://thematchers-backend-qa.onrender.com';
const PROD_BASE_URL = 'https://thematchers-backend.onrender.com';

function resolveBaseUrl(env = process.env) {
  const configured = String(env.API_BASE_URL || '').trim();

  return (configured || QA_BASE_URL).replace(/\/$/, '');
}

const baseUrl = resolveBaseUrl();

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

if (require.main === module) {
  main();
}

module.exports = {
  PROD_BASE_URL,
  QA_BASE_URL,
  resolveBaseUrl,
};
