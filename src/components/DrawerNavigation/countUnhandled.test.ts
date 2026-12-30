import {countUnhandledContactRequests} from './DrawerNavigation.helpers';

describe('countUnhandledContactRequests', () => {
  it('counts new and read requests but not handled ones', () => {
    expect(
      countUnhandledContactRequests([
        {status: 'new'},
        {status: 'read'},
        {status: 'handled'},
      ]),
    ).toBe(2);
  });

  it('returns 0 when there are no requests', () => {
    expect(countUnhandledContactRequests([])).toBe(0);
    expect(countUnhandledContactRequests(undefined)).toBe(0);
  });
});
