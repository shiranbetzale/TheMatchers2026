process.env.JWT_SECRET = 'test-jwt-secret';

const request = require('supertest');
const xlsx = require('xlsx');

jest.mock('../config/firebase', () => require('../testUtils/mockFirebaseConfig'));

const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {createTestApp, createAuthedUser} = require('../testUtils/testApp');
const User = require('../models/User');

const app = createTestApp('/api/users', require('./users'));
let admin;

const upload = buffer =>
  request(app)
    .post('/api/users/import')
    .set('Authorization', `Bearer ${admin.token}`)
    .attach('file', buffer, 'users.xlsx');
const sheet = rows => {
  const book = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(book, xlsx.utils.aoa_to_sheet(rows), 'users');
  return xlsx.write(book, {type: 'buffer', bookType: 'xlsx'});
};
const csv = text => Buffer.from(text);
const accounts = async () =>
  (await User.find({})).map(user => `${user.phone}:${user.role}`).sort();

beforeEach(async () => {
  resetFakeFirestore();
  admin = await createAuthedUser(User, {
    role: 'admin',
    phone: '0501110002',
    email: 'import-admin@example.test',
  });
});

test.each([
  ['a CSV with no role column', csv('fullName,phone\nAdmin,0501110002\n')],
  ['an empty role cell', csv('fullName,phone,role\nAdmin,0501110002,\n')],
  ['a text cell', sheet([['fullName', 'phone'], ['Admin', '0501110002']])],
  ['a numeric cell that lost its zero', sheet([['fullName', 'phone'], ['Admin', 501110002]])],
  ['an international number', sheet([['fullName', 'phone'], ['Admin', '+972501110002']])],
])('%s keeps the existing account and its role', async (_name, file) => {
  const response = await upload(file);

  expect(response.body.summary).toMatchObject({updated: 1, created: 0});
  expect(await User.find({})).toHaveLength(1);
  expect((await User.findById(admin.user.id)).role).toBe('admin');
});

test('a role written in the file is applied', async () => {
  await upload(csv('fullName,phone,role\nAdmin,0501110002,matchmaker\n'));

  expect((await User.findById(admin.user.id)).role).toBe('matchmaker');
});

test.each([
  ['CSV', csv('fullName,phone\nחדש,0521234567\n')],
  ['numeric cell', sheet([['fullName', 'phone'], ['New', 521234567]])],
])('a new account from a %s keeps the leading zero', async (_name, file) => {
  await upload(file);

  expect(await accounts()).toEqual(['0501110002:admin', '0521234567:matchmaker']);
});
