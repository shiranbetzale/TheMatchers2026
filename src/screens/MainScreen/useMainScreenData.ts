import {useCallback, useEffect, useMemo, useState} from 'react';
import {useFocusEffect} from '@react-navigation/native';

import {MatchCardType} from '../../components/MatchCard/MatchCard.type';
import {UserRole, getSessionRole, getSessionUser} from '../../services/session';
import api from '../../services/api';
import {BackendProfile, mapProfileToCard} from '../../utils/generalFunction';
import {getUniqueAppCoupleCount, isActiveCard} from './MainScreen.helpers';

export const useMainScreenData = () => {
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [cards, setCards] = useState<MatchCardType[]>([]);
  const [matcherName, setMatcherName] = useState('');
  const [hasLoadedProfiles, setHasLoadedProfiles] = useState(false);

  const shouldShowMyCards = userRole !== 'user';

  useEffect(() => {
    getSessionRole().then(setUserRole);

    getSessionUser().then(sessionUser => {
      if (sessionUser?.name) {
        setMatcherName(sessionUser.name);
      }
    });
  }, []);

  const fetchProfiles = useCallback(async () => {
    setHasLoadedProfiles(false);

    try {
      const response = await api.get<{profiles: BackendProfile[]}>(
        '/api/profiles',
        {
          params: {status: 'all'},
        },
      );

      const profiles = Array.isArray(response.data?.profiles)
        ? response.data.profiles
        : [];

      setCards(profiles.map(mapProfileToCard));
    } catch (error) {
      console.warn('Failed to fetch main profiles', error);
      setCards([]);
    } finally {
      setHasLoadedProfiles(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchProfiles();
    }, [fetchProfiles]),
  );

  const activeCards = useMemo(() => cards.filter(isActiveCard), [cards]);

  const lastCardsArray = useMemo(
    () =>
      [...activeCards]
        .sort((a, b) => {
          const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;

          return bTime - aTime;
        })
        .slice(0, 3)
        .map(card => ({
          ...card,
          isShowInfoButtons: false,
          isShowMeetingInfo: false,
        })),
    [activeCards],
  );

  const engagedThroughAppCount = useMemo(
    () => getUniqueAppCoupleCount(cards, 'engaged'),
    [cards],
  );

  const marriedThroughAppCount = useMemo(
    () => getUniqueAppCoupleCount(cards, 'married'),
    [cards],
  );

  const addedThisWeekCount = useMemo(() => {
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

    return activeCards.filter(card => {
      if (!card.createdAt) {
        return false;
      }

      const createdAtTime = new Date(card.createdAt).getTime();

      return Number.isFinite(createdAtTime) && createdAtTime >= weekAgo;
    }).length;
  }, [activeCards]);

  return {
    matcherName,
    hasLoadedProfiles,
    shouldShowMyCards,
    activeCards,
    lastCardsArray,
    engagedThroughAppCount,
    marriedThroughAppCount,
    addedThisWeekCount,
  };
};
