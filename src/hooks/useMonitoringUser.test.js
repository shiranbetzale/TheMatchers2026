jest.mock('../services/session', () => ({
  getSessionRole: jest.fn(),
}));
jest.mock('../services/monitoring', () => ({
  setMonitoringUser: jest.fn(async () => undefined),
}));

import {renderHook} from '@testing-library/react-native';
import {getSessionRole} from '../services/session';
import {setMonitoringUser} from '../services/monitoring';
import {useMonitoringUser} from './useMonitoringUser';

beforeEach(async () => {
  jest.clearAllMocks();
});

describe('useMonitoringUser', () => {
  test('forwards only the session role to setMonitoringUser', async () => {
    getSessionRole.mockResolvedValue('admin');

    const {result} = await renderHook(() => useMonitoringUser());
    await result.current();

    expect(setMonitoringUser).toHaveBeenCalledWith({role: 'admin'});
  });

  test('passes role as undefined when there is no active session', async () => {
    getSessionRole.mockResolvedValue(null);

    const {result} = await renderHook(() => useMonitoringUser());
    await result.current();

    expect(setMonitoringUser).toHaveBeenCalledWith({role: undefined});
  });
});
