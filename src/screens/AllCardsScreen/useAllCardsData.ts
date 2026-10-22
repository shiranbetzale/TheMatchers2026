import {useCallback, useEffect, useState} from 'react';
import {useFocusEffect} from '@react-navigation/native';

import {MatchCardType} from '../../components/MatchCard/MatchCard.type';
import {getSessionRole, getSessionUser, UserRole} from '../../services/session';
import api from '../../services/api';
import {BackendProfile, mapProfileToCard} from '../../utils/generalFunction';
import {useMessage} from '../../utils/MessageProvider';
import {useLanguage} from '../../utils/LanguageProvider';

export const useAllCardsData = (onlyMine: boolean) => {
  const {showMessage} = useMessage();
  const {t} = useLanguage();

  const [sessionUserId, setSessionUserId] = useState('');
  const [sessionRole, setSessionRole] = useState<UserRole>('user');
  const [cards, setCards] = useState<MatchCardType[]>([]);
  const [hasLoadedCards, setHasLoadedCards] = useState(false);

  useEffect(() => {
    const loadSession = async () => {
      const [sessionUser, role] = await Promise.all([
        getSessionUser(),
        getSessionRole(),
      ]);
      setSessionUserId(sessionUser?.id ?? '');
      setSessionRole(role ?? 'user');
    };

    loadSession();
  }, []);

  const fetchProfiles = useCallback(async () => {
    setHasLoadedCards(false);

    try {
      const response = await api.get<{profiles: BackendProfile[]}>(
        '/api/profiles',
        {
          params: onlyMine ? {scope: 'mine'} : undefined,
        },
      );

      const profiles = Array.isArray(response.data?.profiles)
        ? response.data.profiles
        : [];

      setCards(profiles.map(mapProfileToCard));
    } catch (error) {
      console.error('Failed to load profiles', error);
      setCards([]);
    } finally {
      setHasLoadedCards(true);
    }
  }, [onlyMine]);

  useFocusEffect(
    useCallback(() => {
      fetchProfiles();
    }, [fetchProfiles]),
  );

  const deleteCandidate = (card: MatchCardType) => {
    const profileId = String(card.profileId || '').trim();

    if (!profileId || sessionRole !== 'admin') {
      return;
    }

    showMessage({
      type: 'error',
      title: t('deleteCandidateTitle'),
      message: t('deleteCandidateConfirm').replace('{{name}}', card.name),
      cancelText: t('cancel'),
      confirmText: t('delete'),
      onConfirm: async () => {
        try {
          await api.delete(`/api/profiles/${profileId}`);
          setCards(current =>
            current.filter(item => item.profileId !== profileId),
          );
          showMessage({type: 'success', message: t('candidateDeleted')});
        } catch (error) {
          console.error('Failed to delete profile', error);
          showMessage({type: 'error', message: t('candidateDeleteError')});
        }
      },
    });
  };

  return {sessionUserId, sessionRole, cards, hasLoadedCards, deleteCandidate};
};
