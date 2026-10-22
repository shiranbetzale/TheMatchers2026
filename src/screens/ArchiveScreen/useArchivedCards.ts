import {useCallback, useEffect, useState} from 'react';
import {useNavigation} from '@react-navigation/native';
import {StackNavigationProp} from '@react-navigation/stack';

import {MatchCardType} from '../../components/MatchCard/MatchCard.type';
import api from '../../services/api';
import {useLanguage} from '../../utils/LanguageProvider';
import {BackendProfile, mapProfileToCard} from '../../utils/generalFunction';
import {RootStackParamList} from '../../components/MainStackNavigation/MainStackNavigation.type';
import {getSessionRole, getSessionUser, UserRole} from '../../services/session';
import {useMessage} from '../../utils/MessageProvider';

export const useArchivedCards = () => {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const {t} = useLanguage();
  const {showMessage} = useMessage();

  const [archivedCards, setArchivedCards] = useState<MatchCardType[]>([]);
  const [hasLoadedArchive, setHasLoadedArchive] = useState(false);
  const [sessionRole, setSessionRole] = useState<UserRole>('user');
  const [sessionUserId, setSessionUserId] = useState('');

  useEffect(() => {
    getSessionRole().then(role => setSessionRole(role ?? 'user'));
    getSessionUser().then(user => setSessionUserId(user?.id || ''));
  }, []);

  const fetchArchivedProfiles = useCallback(async () => {
    setHasLoadedArchive(false);
    setArchivedCards([]);

    try {
      const response = await api.get<{profiles: BackendProfile[]}>(
        '/api/profiles',
        {
          params: {status: 'archived'},
        },
      );

      const profiles = Array.isArray(response.data?.profiles)
        ? response.data.profiles
        : [];

      setArchivedCards(profiles.map(mapProfileToCard));
    } catch (error) {
      console.error('Failed to load archived profiles', error);
      setArchivedCards([]);
    } finally {
      setHasLoadedArchive(true);
    }
  }, []);

  const restoreProfile = (card: MatchCardType) => {
    const profileId = String(card.profileId || '').trim();

    if (!profileId) {
      return;
    }

    navigation.navigate('Wizard', {
      mode: 'edit',
      profileId,
      card,
      restoreToAvailable: true,
    });
  };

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
          setArchivedCards(current =>
            current.filter(item => item.profileId !== profileId),
          );
          showMessage({type: 'success', message: t('candidateDeleted')});
        } catch (error) {
          console.error('Failed to delete archived profile', error);
          showMessage({type: 'error', message: t('candidateDeleteError')});
        }
      },
    });
  };

  return {
    archivedCards,
    hasLoadedArchive,
    sessionRole,
    sessionUserId,
    fetchArchivedProfiles,
    restoreProfile,
    deleteCandidate,
  };
};
