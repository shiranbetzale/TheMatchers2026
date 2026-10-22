jest.mock('../services/session', () => ({
  getSessionRole: jest.fn(),
  getSessionUser: jest.fn(),
}));
jest.mock('../services/monitoring', () => ({
  setMonitoringUser: jest.fn(async () => undefined),
}));

import {renderHook} from '@testing-library/react-native';
import {getSessionRole, getSessionUser} from '../services/session';
import {setMonitoringUser} from '../services/monitoring';
import {useMonitoringUser} from './useMonitoringUser';

beforeEach(async () => {
  jest.clearAllMocks();
});

describe('useMonitoringUser', () => {
  test('forwards the session role and user id/phone to setMonitoringUser', async () => {
    getSessionRole.mockResolvedValue('admin');
    getSessionUser.mockResolvedValue({id: 'user-1', phone: '0500000001'});

    const {result} = await renderHook(() => useMonitoringUser());
    await result.current();

    expect(setMonitoringUser).toHaveBeenCalledWith({
      id: 'user-1',
      phone: '0500000001',
      role: 'admin',
    });
  });

  test('passes role as undefined when there is no active session', async () => {
    getSessionRole.mockResolvedValue(null);
    getSessionUser.mockResolvedValue(null);

    const {result} = await renderHook(() => useMonitoringUser());
    await result.current();

    expect(setMonitoringUser).toHaveBeenCalledWith({
      id: undefined,
      phone: undefined,
      role: undefined,
    });
  });
});
