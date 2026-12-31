import {
  isProfileWrite,
  notifyProfilesChanged,
  onProfilesChanged,
} from './profileChanges';

describe('card writes', () => {
  it.each([
    ['post', '/api/profiles'],
    ['put', '/api/profiles/p1'],
    ['post', '/api/profiles/p1/archive'],
    ['patch', '/api/profiles/p1/unarchive'],
    ['delete', '/api/profiles/p1'],
  ])('%s %s changes the cards', (method, url) => {
    expect(isProfileWrite(method, url)).toBe(true);
  });

  it.each([
    ['get', '/api/profiles'],
    ['put', '/api/matches/tracking'],
    ['post', '/api/profiles-other'],
    [undefined, undefined],
  ])('%s %s does not', (method, url) => {
    expect(isProfileWrite(method, url)).toBe(false);
  });

  it('tells every listener until it leaves, even if one fails', () => {
    const listener = jest.fn();
    const stopFailing = onProfilesChanged(() => {
      throw new Error('failed');
    });
    const stop = onProfilesChanged(listener);

    notifyProfilesChanged();
    stop();
    stopFailing();
    notifyProfilesChanged();

    expect(listener).toHaveBeenCalledTimes(1);
  });
});
