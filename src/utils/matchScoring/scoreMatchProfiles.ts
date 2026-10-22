import {MatchCardType} from '../../components/MatchCard/MatchCard.type';
import {mapProfileToCard} from '../generalFunction';
import {ScoreResult, addScore} from './scoreHelpers';
import {scoreOneWay} from './scoreOneWay';
import {
  normalizeCity,
  normalizeGender,
  normalizePhone,
  getProfileId,
  getProfilePhone,
} from './normalize';
import {isBasicMatchCompatible} from './basicCompatibility';

const MIN_VISIBLE_MATCH_SCORE = 70;

export const scoreMatchProfiles = (
  currentProfile: any,
  targetProfile: any,
): ScoreResult => {
  const result: ScoreResult = {score: 0, reasons: []};

  const currentToTarget = scoreOneWay(currentProfile, targetProfile);
  const targetToCurrent = scoreOneWay(targetProfile, currentProfile);

  result.score += Math.round(
    ((currentToTarget.score + targetToCurrent.score) / 2) * 1.45,
  );
  result.reasons.push(...currentToTarget.reasons, ...targetToCurrent.reasons);

  if (normalizeCity(currentProfile.city) === normalizeCity(targetProfile.city)) {
    addScore(result, 5, 'matchReasonCity');
  }

  const score = Math.max(1, Math.min(99, Math.round(result.score)));

  return {
    score,
    reasons: Array.from(new Set(result.reasons.filter(Boolean))).slice(0, 3),
  };
};

export const buildAiSortedMatches = (
  currentCard: MatchCardType,
  profiles: any[],
  options: {minScore?: number} = {},
) => {
  const minScore = options.minScore ?? MIN_VISIBLE_MATCH_SCORE;
  const currentProfile =
    profiles.find(profile => getProfileId(profile) === currentCard.profileId) ||
    profiles.find(
      profile =>
        getProfilePhone(profile) === normalizePhone(currentCard.phone),
    ) ||
    currentCard;
  const currentProfileId = getProfileId(currentProfile);
  const currentCardId = getProfileId(currentCard);
  const currentPhone = getProfilePhone(currentProfile) || normalizePhone(currentCard.phone);
  const currentGender =
    normalizeGender(currentProfile.gender) || normalizeGender(currentCard.gender);

  return profiles
    .filter(profile => {
      const profileId = getProfileId(profile);
      const profilePhone = getProfilePhone(profile);
      const profileGender = normalizeGender(profile.gender);

      return (
        (!currentProfileId || profileId !== currentProfileId) &&
        (!currentCardId || profileId !== currentCardId) &&
        (!currentPhone || profilePhone !== currentPhone) &&
        Boolean(currentGender) &&
        Boolean(profileGender) &&
        profileGender !== currentGender &&
        isBasicMatchCompatible(currentProfile, profile)
      );
    })
    .map(profile => {
      const score = scoreMatchProfiles(currentProfile, profile);

      return {
        ...mapProfileToCard(profile),
        aiMatchScore: score.score,
        aiMatchReasons: score.reasons,
      };
    })
    .filter(match => (match.aiMatchScore || 0) >= minScore)
    .sort((a, b) => (b.aiMatchScore || 0) - (a.aiMatchScore || 0));
};
