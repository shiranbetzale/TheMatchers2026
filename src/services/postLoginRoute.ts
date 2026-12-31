import {CommonActions} from '@react-navigation/native';
import {UserRole} from './session';

// A candidate account (role "user") lands on "My Candidates". Staff land on the
// main screen. Every entry point (OTP login, password login, a restored session
// and the app start) uses this one rule.
export type HomeRouteName = 'ChildrenScreen' | 'MainScreen';

export const getHomeRouteName = (role: UserRole | null): HomeRouteName =>
  role === 'user' ? 'ChildrenScreen' : 'MainScreen';

type RouteDispatcher = {
  dispatch: (action: ReturnType<typeof CommonActions.reset>) => void;
};

// Replaces the whole stack with the home screen for the given role, so the
// Wizard or the login screen is never left underneath it.
export const resetToHomeRoute = (
  navigation: RouteDispatcher,
  role: UserRole | null,
) => {
  navigation.dispatch(
    CommonActions.reset({
      index: 0,
      routes: [{name: getHomeRouteName(role)}],
    }),
  );
};
