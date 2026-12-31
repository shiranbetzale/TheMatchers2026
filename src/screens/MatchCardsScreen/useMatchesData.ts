import React, {useState} from 'react';
import {useFocusEffect} from '@react-navigation/native';
import {MatchCardType} from '../../components/MatchCard/MatchCard.type';
import api from '../../services/api';
import {isArchivedCard} from '../../utils/archiveCards';
import {Option} from '../../utils/FormFields.type';
import {
  buildAiSortedMatches,
  MIN_VISIBLE_MATCH_SCORE,
} from '../../utils/matchScoring';
import {SelectOptionWithValue} from './MatchCardsScreen.type';
import {
  buildMatchmakerEmailMap,
  buildMatchmakerOptions,
  getCardId,
  getMatchProfileId,
  normalizeGender,
  normalizePhone,
} from './MatchCardsScreen.helpers';

// Age and city tell two candidates with the same name apart.
const partnerLabel = (profile: any, all: any[]) => {
  const name = String(profile.fullName || '—');
  const details = [profile.age, profile.city].filter(Boolean).join(', ');
  const hasNamesake = all.filter(item => item.fullName === profile.fullName);

  return hasNamesake.length > 1 && details ? `${name} (${details})` : name;
};

type UseMatchesDataArgs = {
  currentCard: MatchCardType;
  setCurrentCard: React.Dispatch<React.SetStateAction<MatchCardType>>;
};

export const useMatchesData = ({
  currentCard,
  setCurrentCard,
}: UseMatchesDataArgs) => {
  const [matchArray, setMatchArray] = useState<MatchCardType[]>([]);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [allProfiles, setAllProfiles] = useState<any[]>([]);
  const [matchmakerOptions, setMatchmakerOptions] = useState<
    SelectOptionWithValue[]
  >([]);
  const [partnerOptions, setPartnerOptions] = useState<Option[]>([]);
  const [partnerByName, setPartnerByName] = useState<Record<string, string>>(
    {},
  );
  const [partnerMatchmakerById, setPartnerMatchmakerById] = useState<
    Record<string, string>
  >({});
  const [matchmakerEmailById, setMatchmakerEmailById] = useState<
    Record<string, string>
  >({});

  const markPairAsOffered = React.useCallback(
    async (matchWithId: string) => {
      const candidateId = getCardId(
        currentCard as MatchCardType & Record<string, unknown>,
      );

      if (!candidateId || !matchWithId) {
        return;
      }

      await api.put('/api/matches/tracking', {
        candidateId,
        matchWithId,
        offered: true,
      });

      setMatchArray(matches =>
        matches.map(match =>
          getCardId(match) === matchWithId ? {...match, offered: true} : match,
        ),
      );
    },
    [currentCard],
  );

  const buildPartnerOptions = React.useCallback(
    (profiles: any[], selectedMatchmakerId?: string) => {
      const filteredPartners = profiles.filter((profile: any) => {
        const profileId = String(profile._id || profile.id || '');
        const relationshipStatus = String(profile.relationshipStatus || '');
        const assignedMatchmaker = String(profile.assignedMatchmaker || '');

        const linkedId = String(profile.partnerProfileId || '');

        return (
          profileId !== currentCard.profileId &&
          (!linkedId || linkedId === currentCard.profileId) &&
          relationshipStatus !== 'engaged' &&
          relationshipStatus !== 'married' &&
          (!selectedMatchmakerId || assignedMatchmaker === selectedMatchmakerId)
        );
      });

      setPartnerOptions(
        filteredPartners.map((profile: any, index: number) => ({
          id: index + 1,
          name: 'partner',
          label: partnerLabel(profile, filteredPartners),
          value: String(profile._id || profile.id || ''),
        })),
      );

      setPartnerByName(
        filteredPartners.reduce((acc: Record<string, string>, profile: any) => {
          const label = String(profile.fullName || '—');
          acc[label] = String(profile._id || profile.id || '');
          return acc;
        }, {}),
      );

      setPartnerMatchmakerById(
        filteredPartners.reduce((acc: Record<string, string>, profile: any) => {
          const profileId = String(profile._id || profile.id || '');
          const assignedMatchmaker = String(
            profile.assignedMatchmaker || '',
          ).trim();

          if (profileId && assignedMatchmaker) {
            acc[profileId] = assignedMatchmaker;
          }

          return acc;
        }, {}),
      );
    },
    [currentCard.profileId],
  );

  const fetchMatches = React.useCallback(async (isCurrent: () => boolean) => {
    setLoadState('loading');
    setMatchArray([]);

    try {
      const [profilesResponse, matchmakersResponse, trackingResponse] =
        await Promise.all([
          api.get('/api/profiles'),
          api.get('/api/users/matchmakers'),
          api.get('/api/matches'),
        ]);
      if (!isCurrent()) {
        return;
      }
      const profiles = profilesResponse.data?.profiles;
      if (!Array.isArray(profiles)) {
        throw new Error('Invalid profile list');
      }
      const matchmakers = Array.isArray(matchmakersResponse.data?.users)
        ? matchmakersResponse.data.users
        : [];
      const trackedMatches = Array.isArray(trackingResponse.data?.matches)
        ? trackingResponse.data.matches
        : [];
      const currentProfileId = getCardId(currentCard);
      const matchmakerEmailMap = buildMatchmakerEmailMap(matchmakers);
      setAllProfiles(profiles);
      setMatchmakerEmailById(matchmakerEmailMap);

      buildPartnerOptions(profiles, currentCard.collaborationMatchmaker);
      setMatchmakerOptions(buildMatchmakerOptions(profiles, matchmakers));

      const eligibleMatches: MatchCardType[] = buildAiSortedMatches(
        currentCard,
        profiles,
        {minScore: 0},
      )
        .filter((card: MatchCardType) => !isArchivedCard(card))
        .filter((card: MatchCardType) => {
          const currentId = getCardId(currentCard);
          const cardId = getCardId(card);
          const currentPhone = normalizePhone(currentCard.phone);
          const cardPhone = normalizePhone(card.phone);

          return (
            (!currentId || cardId !== currentId) &&
            (!currentPhone || cardPhone !== currentPhone)
          );
        })
        .filter((card: MatchCardType) => {
          const relationshipStatus = String(card.relationshipStatus || '');

          if (
            relationshipStatus === 'engaged' ||
            relationshipStatus === 'married'
          ) {
            return false;
          }

          const currentGender = normalizeGender(currentCard.gender);
          const cardGender = normalizeGender(card.gender);

          if (!currentGender) {
            return true;
          }

          return cardGender !== currentGender;
        });
      const visibleMatches = eligibleMatches.filter(
        card => (card.aiMatchScore || 0) >= MIN_VISIBLE_MATCH_SCORE,
      );
      const mapped = visibleMatches.length
        ? visibleMatches
        : eligibleMatches.slice(0, 1);

      setMatchArray(
        mapped.map(card => ({
          ...card,
          ...(() => {
            const cardId = getCardId(card);
            const tracking = trackedMatches.find(
              (match: any) =>
                getMatchProfileId(match.candidate) === currentProfileId &&
                getMatchProfileId(match.matchWith) === cardId,
            );

            return {
              offered: Boolean(tracking?.offered),
              met: Boolean(tracking?.met),
            };
          })(),
          matcherMail:
            card.matcherMail ||
            matchmakerEmailMap[String(card.assignedMatchmaker || '')] ||
            '',
        })),
      );
      setLoadState('ready');
    } catch (error) {
      if (isCurrent()) {
        console.warn('Failed to fetch matches', error);
        setLoadState('error');
      }
    }
  }, [
    buildPartnerOptions,
    currentCard.collaborationMatchmaker,
    currentCard.gender,
    currentCard.phone,
    currentCard.profileId,
  ]);

  useFocusEffect(
    React.useCallback(() => {
      let active = true;
      fetchMatches(() => active);
      return () => {
        active = false;
      };
    }, [fetchMatches]),
  );

  React.useEffect(() => {
    if (
      currentCard.collaborationMatchmaker ||
      (!currentCard.partnerProfileId && !currentCard.partnerName) ||
      allProfiles.length === 0
    ) {
      return;
    }

    const partnerProfile = allProfiles.find((profile: any) => {
      const profileId = String(profile._id || profile.id || '');
      const profileName = String(profile.fullName || '').trim();

      return currentCard.partnerProfileId
        ? profileId === currentCard.partnerProfileId
        : profileName === String(currentCard.partnerName || '').trim();
    });

    const assignedMatchmaker = String(
      partnerProfile?.assignedMatchmaker || '',
    ).trim();

    if (assignedMatchmaker) {
      setCurrentCard(card => ({
        ...card,
        collaborationMatchmaker: assignedMatchmaker,
        partnerProfileId:
          card.partnerProfileId ||
          String(partnerProfile?._id || partnerProfile?.id || '') ||
          undefined,
      }));
      buildPartnerOptions(allProfiles, assignedMatchmaker);
    }
  }, [
    allProfiles,
    buildPartnerOptions,
    currentCard.collaborationMatchmaker,
    currentCard.partnerName,
    currentCard.partnerProfileId,
    setCurrentCard,
  ]);

  return {
    matchArray,
    loadState,
    allProfiles,
    matchmakerOptions,
    partnerOptions,
    partnerByName,
    partnerMatchmakerById,
    matchmakerEmailById,
    buildPartnerOptions,
    markPairAsOffered,
  };
};
