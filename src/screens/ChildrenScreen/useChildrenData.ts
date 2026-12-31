import {useCallback, useState} from 'react';

import api from '../../services/api';
import {BackendProfile, mapProfileToCard} from '../../utils/generalFunction';
import {ChildItem, hasChildId} from './ChildrenScreen.helpers';

const readProfiles = (data: {profiles?: BackendProfile[]} | undefined) =>
  Array.isArray(data?.profiles) ? data.profiles : [];

// Loads the children the signed-in account holder owns, active and archived. The
// server already limits an account holder to its own profiles.
export const useChildrenData = () => {
  const [children, setChildren] = useState<ChildItem[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  const fetchChildren = useCallback(async () => {
    setHasLoaded(false);
    setHasError(false);

    try {
      const [activeResponse, archivedResponse] = await Promise.all([
        api.get<{profiles: BackendProfile[]}>('/api/profiles'),
        api.get<{profiles: BackendProfile[]}>('/api/profiles', {
          params: {status: 'archived'},
        }),
      ]);
      const items: ChildItem[] = [
        ...readProfiles(activeResponse.data).map(profile => ({
          card: mapProfileToCard(profile),
          isArchived: false,
        })),
        ...readProfiles(archivedResponse.data).map(profile => ({
          card: mapProfileToCard(profile),
          isArchived: true,
        })),
      ];

      setChildren(items.filter(hasChildId));
    } catch (error) {
      console.warn('Failed to load children', error);
      setChildren([]);
      setHasError(true);
    } finally {
      setHasLoaded(true);
    }
  }, []);

  return {children, hasLoaded, hasError, fetchChildren};
};
