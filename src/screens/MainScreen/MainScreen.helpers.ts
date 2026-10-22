import {MatchCardType} from '../../components/MatchCard/MatchCard.type';

export const isActiveCard = (card: MatchCardType) =>
  card.status !== 'archived' &&
  card.relationshipStatus !== 'engaged' &&
  card.relationshipStatus !== 'married';

export const getUniqueAppCoupleCount = (
  cards: MatchCardType[],
  relationshipStatus: 'engaged' | 'married',
) => {
  const coupleKeys = new Set<string>();

  cards.forEach(card => {
    if (
      card.relationshipStatus !== relationshipStatus ||
      card.partnerOutsideApp
    ) {
      return;
    }

    const profileId = String(card.profileId || '').trim();
    const partnerProfileId = String(card.partnerProfileId || '').trim();

    if (profileId && partnerProfileId) {
      coupleKeys.add([profileId, partnerProfileId].sort().join(':'));
      return;
    }

    const names = [card.name, card.partnerName]
      .map(name =>
        String(name || '')
          .trim()
          .toLowerCase(),
      )
      .filter(Boolean)
      .sort();

    if (names.length) {
      coupleKeys.add(names.join(':'));
    }
  });

  return coupleKeys.size;
};
