import {MatchCardType} from '../../components/MatchCard/MatchCard.type';
import {mapProfileToCard} from '../generalFunction';
import {ScoreResult, addScore} from './scoreHelpers';
import {scoreOneWay} from './scoreOneWay';
import {
  sameCity,
  normalizeGender,
  normalizePhone,
  getProfileId,
  getProfilePhone,
} from './normalize';
import {isBasicMatchCompatible} from './basicCompatibility';

export const MIN_VISIBLE_MATCH_SCORE = 70;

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

  if (sameCity(currentProfile.city, targetProfile.city)) {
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
  const currentCardId = getProfileId(currentCard);
  const phone = normalizePhone(currentCard.phone);
  // Only legacy cards without an ID can fall back to a unique phone match.
  const candidates = profiles.filter(profile =>
    currentCardId
      ? getProfileId(profile) === currentCardId
      : phone && getProfilePhone(profile) === phone,
  );
  const currentProfile = candidates.length === 1 ? candidates[0] : currentCard;
  const currentProfileId = getProfileId(currentProfile);
  const currentPhone = getProfilePhone(currentProfile) || phone;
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
