import {MatchCardType} from '../../MatchCard/MatchCard.type';

export const getProfileId = (
  profile?: Record<string, unknown> | MatchCardType,
) =>
  String(
    (profile as any)?.profileId ||
      (profile as any)?._id ||
      (profile as any)?.id ||
      '',
  ).trim();
