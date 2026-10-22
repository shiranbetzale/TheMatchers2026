import {useCallback, useState} from 'react';
import {useFocusEffect} from '@react-navigation/native';

import {UserRole, getSessionRole} from '../../services/session';

export const useDrawerRole = () => {
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [roleResolved, setRoleResolved] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;

      getSessionRole()
        .then(role => {
          if (mounted) {
            setUserRole(role);
          }
        })
        .catch(() => {
          if (mounted) {
            setUserRole(null);
          }
        })
        .finally(() => {
          if (mounted) {
            setRoleResolved(true);
          }
        });

      return () => {
        mounted = false;
      };
    }, []),
  );

  const canUseDrawer =
    roleResolved && (userRole === 'admin' || userRole === 'matchmaker');

  return {userRole, roleResolved, canUseDrawer};
};
