const shouldSendContactTest = process.argv.includes('--send-contact');

const checks = [
  {
    name: 'health',
    method: 'GET',
    path: '/health',
    expectedStatuses: [200],
  },
  {
    name: 'contact config',
    method: 'GET',
    path: '/api/contact/status',
    expectedStatuses: [200],
  },
  {
    name: 'contact validation',
    method: 'POST',
    path: '/api/contact',
    body: {},
    expectedStatuses: [400],
  },
  ...(shouldSendContactTest
    ? [
        {
          name: 'contact send',
          method: 'POST',
          path: '/api/contact',
          body: {
            name: 'API sanity check',
            email: 'sanity@example.com',
            phone: '0500000000',
            message: `API sanity check from ${new Date().toISOString()}`,
          },
          expectedStatuses: [200],
        },
      ]
    : []),
  {
    name: 'login validation',
    method: 'POST',
    path: '/auth/login',
    body: {},
    expectedStatuses: [400],
  },
  {
    name: 'candidate code validation',
    method: 'POST',
    path: '/auth/candidate/send-code',
    body: {},
    expectedStatuses: [400],
  },
  {
    name: 'profiles auth guard',
    method: 'GET',
    path: '/api/profiles',
    expectedStatuses: [401],
  },
  {
    name: 'users auth guard',
    method: 'GET',
    path: '/api/users/all',
    expectedStatuses: [401],
  },
  {
    name: 'matchmakers auth guard',
    method: 'GET',
    path: '/api/users/matchmakers',
    expectedStatuses: [401],
  },
  {
    name: 'matches auth guard',
    method: 'GET',
    path: '/api/matches',
    expectedStatuses: [401],
  },
  {
    name: 'notifications auth guard',
    method: 'POST',
    path: '/api/notifications/test',
    body: {},
    expectedStatuses: [401],
  },
  {
    name: 'uploads auth guard',
    method: 'POST',
    path: '/api/uploads/profile-images',
    expectedStatuses: [401],
  },
  {
    name: 'invitations claim validation',
    method: 'POST',
    path: '/api/invitations/claim',
    body: {},
    expectedStatuses: [400],
  },
];

module.exports = {checks};
