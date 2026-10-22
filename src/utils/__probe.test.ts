import * as gf from './generalFunction';

test('probe', () => {
  expect(typeof gf.normalizeGender).toBe('function');
  console.log('DEFAULT MALE IMAGE', gf.getDefaultProfileImage('male'));
});
