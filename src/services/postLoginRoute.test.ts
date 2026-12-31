import {getHomeRouteName, resetToHomeRoute} from './postLoginRoute';

describe('post-login routing', () => {
  it('sends a candidate account to My Candidates and staff to the main screen', () => {
    expect(getHomeRouteName('user')).toBe('ChildrenScreen');
    expect(getHomeRouteName('matchmaker')).toBe('MainScreen');
    expect(getHomeRouteName('admin')).toBe('MainScreen');
    expect(getHomeRouteName(null)).toBe('MainScreen');
  });

  it('resets the whole stack to the home screen of the role', () => {
    const dispatch = jest.fn();

    resetToHomeRoute({dispatch}, 'user');

    expect(dispatch).toHaveBeenCalledWith({
      type: 'RESET',
      payload: {index: 0, routes: [{name: 'ChildrenScreen'}]},
    });
  });
});
