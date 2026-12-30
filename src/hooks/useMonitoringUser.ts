import {useCallback} from 'react';
import {getSessionRole} from '../services/session';
import {setMonitoringUser} from '../services/monitoring';

// Reports only the role. The account id and phone are never sent.
export const useMonitoringUser = () =>
  useCallback(async () => {
    const role = await getSessionRole();

    await setMonitoringUser({role: role || undefined});
  }, []);
