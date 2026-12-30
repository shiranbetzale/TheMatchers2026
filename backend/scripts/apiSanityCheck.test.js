const {
  PROD_BASE_URL,
  QA_BASE_URL,
  resolveBaseUrl,
} = require('./apiSanityCheck');

describe('apiSanityCheck resolveBaseUrl', () => {
  test('defaults to the QA API when API_BASE_URL is not set', () => {
    expect(resolveBaseUrl({})).toBe(QA_BASE_URL);
    expect(QA_BASE_URL).toBe('https://thematchers-backend-qa.onrender.com');
  });

  test('defaults to QA when API_BASE_URL is blank', () => {
    expect(resolveBaseUrl({API_BASE_URL: ''})).toBe(QA_BASE_URL);
    expect(resolveBaseUrl({API_BASE_URL: '   '})).toBe(QA_BASE_URL);
  });

  test('uses production only when API_BASE_URL explicitly points to it', () => {
    expect(resolveBaseUrl({API_BASE_URL: PROD_BASE_URL})).toBe(PROD_BASE_URL);
    expect(PROD_BASE_URL).toBe('https://thematchers-backend.onrender.com');
  });

  test('uses an explicit custom URL and strips a trailing slash', () => {
    expect(resolveBaseUrl({API_BASE_URL: 'http://localhost:4000/'})).toBe(
      'http://localhost:4000',
    );
  });
});
